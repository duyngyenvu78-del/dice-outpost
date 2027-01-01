// Sảnh chính: dải tài nguyên · Đảo Nổi (thẻ Chặng + Quick-Action) · XUẤT TRẬN · 3 thẻ trạm · Bottom Nav.
import { useEffect, useRef, useState } from 'react';
import { formatCountdown } from '../meta/progress.ts';
import { createPlatformAdapter, watchAd } from '../adapters/index.ts';
import { AvatarFrame } from '../art/AvatarFrame.tsx';
import { PipHead } from '../art/Pip.tsx';
import { IsleScene } from '../art/IsleScene.tsx';
import { BigDie } from '../art/BigDie.tsx';
import { GameIcon } from '../components/Icon.tsx';
import {
  anyCardUpgradable, canClaimLogin, claimLogin, claimMilestone, claimQuest, hasQuestReward, openKey, upgradeCard,
  keyCount, type ChestTier, type LoginClaim, type PayWith, type QuestScope, type RewardBundle,
} from '../game/meta.ts';
import { anyFundClaimable, claimFund } from '../game/fund.ts';
import { claimPiggyWeekly, piggyFull, spinWheel } from '../game/outpost.ts';
import { eventFor } from '../game/events.ts';
import { mulberry32 } from '../game/rng.ts';
import { MYTHIC_UNITS } from '../game/units.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { STAGE_COUNT, currentStage, localDay, stageStatus } from '../meta/progress.ts';
import {
  GACHA, activeLoadout, anyPassClaimable, anyPatronClaimable, anyPerkClaimable, applyPurchase, buyGacha, buySkin, claimPass, collectorFrame, equip,
  equipCombo, flashActive, freeTrial, hasNoAds, onLoginClaimed, onQuestClaimed, perksOf, randomizeEquipped, refreshFlash, resetDefaultSkins, startTrial,
  type GachaId,
} from '../game/shop.ts';
import type { SaveData } from '../storage.ts';
import { BottomNav, type Tab } from '../ui/BottomNav.tsx';
import { CardDetailModal } from '../ui/CardDetailModal.tsx';
import { ChestOpenModal } from '../ui/ChestOpenModal.tsx';
import { EventModal } from '../ui/EventModal.tsx';
import { FitText } from '../ui/FitText.tsx';
import { FundModal } from '../ui/FundModal.tsx';
import { LoginRewardModal } from '../ui/LoginRewardModal.tsx';
import { OutpostDock } from '../ui/OutpostDock.tsx';
import { QuestsModal } from '../ui/QuestsModal.tsx';
import { StageMapModal } from '../ui/StageMapModal.tsx';
import { VaultModal } from '../ui/VaultModal.tsx';
import { WheelModal } from '../ui/WheelModal.tsx';
import { CardsTab } from './tabs/CardsTab.tsx';
import { CodexTab } from './tabs/CodexTab.tsx';
import { ForgeTab } from './tabs/ForgeTab.tsx';
import { ShopTab, type ShopSection } from './tabs/ShopTab.tsx';
import { PassModal } from '../ui/PassModal.tsx';
import { PurchaseModal } from '../ui/PurchaseModal.tsx';
import { WardrobeModal, type WardrobeTab } from '../ui/WardrobeModal.tsx';
import { CtaButton } from '../ui/CtaButton.tsx';

interface Props {
  save: SaveData;
  update: (change: (save: SaveData) => void) => void;
  mapOpen?: boolean;
  initialTab?: Tab;
  initialPopup?: Popup;
  /** Mở thẳng màn nổ ấn (link test). */
  initialOpening?: ChestTier;
  initialRelics?: boolean;
  initialSection?: ShopSection;
  initialPass?: boolean;
  initialWardrobe?: WardrobeTab | null;
  onSettings: () => void;
  onSortie: (event?: boolean) => void;
}

export type Popup = 'days' | 'quests' | 'wheel' | 'vault' | 'fund' | 'event' | null;

const adapter = createPlatformAdapter();
const newRng = () => mulberry32(Date.now() >>> 0);

/** Thứ tự mặc định khi chưa nâng thẻ nào: Vua Băng bên trái, Giả Kim bên phải. */
const ALLY_ORDER = ['myth_glacier_king', 'myth_solar_alchemist', 'myth_dice_sovereign', 'myth_tempest_rook'];

export function LobbyScreen({ save, update, mapOpen = false, initialTab = 'home', initialPopup = null, initialOpening, initialRelics = false, initialSection = 'deals', initialPass = false, initialWardrobe = null, onSettings, onSortie }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [map, setMap] = useState<number | null>(() => (mapOpen ? currentStage(save.bestWave, save.totalClears) : null));
  const [popup, setPopup] = useState<Popup>(initialPopup);
  const [card, setCard] = useState<string | null>(null);
  /** Ấn đang nổ (đã dùng Chìa khi chạm mở). */
  const [opening, setOpening] = useState<ChestTier | null>(initialOpening ?? null);
  const [vaultFocus, setVaultFocus] = useState<'piggy' | 'keys'>('piggy');
  const [cardView, setCardView] = useState<'cards' | 'relics'>(initialRelics ? 'relics' : 'cards');
  const [section, setSection] = useState<ShopSection>(initialSection);
  const [pass, setPass] = useState(initialPass);
  const [wardrobe, setWardrobe] = useState<WardrobeTab | null>(initialWardrobe);
  const [buying, setBuying] = useState<string | null>(null);
  /** Rương mua ở Shop đang chờ đập. */
  const [gacha, setGacha] = useState<GachaId | null>(null);
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(Date.now);
  const toastTimer = useRef(0);
  const stage = currentStage(save.bestWave, save.totalClears);
  const flash = flashActive(save, now);

  // Đồng hồ chỉ chạy khi có ưu đãi đang đếm ngược.
  useEffect(() => {
    if (!flash) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [flash]);

  function say(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2200);
  }

  const today = localDay(new Date(now));

  const perks = perksOf(save, today);
  const loadout = activeLoadout(save, today);
  const reduced = save.settings.reducedMotion;

  // Flash Deal bật đúng lúc chạm cột mốc.
  const flashDue = !flash && refreshFlash(structuredClone(save), today, now);
  useEffect(() => {
    if (flashDue) run((s) => refreshFlash(s, today, Date.now()));
  }, [flashDue]);

  // Save cũ vừa đổi rương/chìa thành Chìa Ấn: báo đúng 1 lần.
  useEffect(() => {
    if (!save.notice) return;
    say(t('notice.keys', { n: save.notice }));
    run((s) => { s.notice = 0; });
  }, []);

  /** Chạy một thao tác meta trên save và trả kết quả của nó. */
  function run<T>(change: (save: SaveData) => T): T {
    let result!: T;
    update((s) => { result = change(s); });
    setNow(Date.now());
    return result;
  }

  // Đồng hành trên đảo: 2 Thần Thoại cấp thẻ cao nhất, mặc đúng skin đang chọn.
  const allies = MYTHIC_UNITS.map((u) => u.id)
    .sort((a, b) => (save.cardLevels[b] ?? 0) - (save.cardLevels[a] ?? 0) || ALLY_ORDER.indexOf(a) - ALLY_ORDER.indexOf(b))
    .slice(0, 2).map((id) => loadout.mythic[id] ?? id);
  const openShop = (next: ShopSection) => { setSection(next); setTab('shop'); setToast(''); };

  const skinActions = {
    onEquip: (id: string) => { run((s) => equip(s, id, today)); say(t('skin.equippedToast')); },
    onBuy: (id: string) => {
      if (run((s) => buySkin(s, id) && equip(s, id, today))) say(t('skin.equippedToast'));
      else say(t('shop.notEnough'));
    },
    onTrial: async (id: string) => {
      const ad = await watchAd(adapter, 'between_matches', hasNoAds(save) || freeTrial(save, id, today));
      if (ad.rewarded && run((s) => startTrial(s, id, today))) say(t('skin.trialToast'));
    },
    onCombo: (id: string) => { run((s) => equipCombo(s, id, today)); say(t('skin.equippedToast')); },
    onBuyCombo: setBuying,
  };

  async function confirmPurchase(sku: string, choice?: string) {
    setBuying(null);
    const result = await adapter.purchase(sku);
    if (result.ok && run((s) => applyPurchase(s, sku, today, { now: Date.now(), rng: newRng(), choice }))) say(t('shop.got'));
  }

  const vipDot = anyPerkClaimable(save, today) || anyPatronClaimable(save);
  const shopDots: ShopSection[] = [
    ...(flash ? ['deals' as const] : []),
    ...(piggyFull(save) ? ['packs' as const] : []),
    ...(vipDot || anyPassClaimable(save) ? ['perks' as const] : []),
  ];
  const gachaDef = GACHA.find((g) => g.id === gacha);

  return (
    <div className="lobby">
      <header className={`topstrip frame-${perks.level >= 6 || perks.charter ? 3 : collectorFrame(save)}${perks.noAds || perks.charter ? ' vip' : ''}`}>
        <button className="hexava" onClick={() => setWardrobe('mascot')} aria-label={t('wardrobe.title')}>
          <span className="hexin"><AvatarFrame id={loadout.frame} size={38}><PipHead size={30} skin={loadout.mascot} animate={!reduced} /></AvatarFrame></span>
          {perks.level > 0 && <i className={`medal-lv lv${perks.level}`}>{perks.level}</i>}
          <small title={t('res.record')}>W{save.bestWave}</small>
        </button>
        <div className="vaults">
          {([
            ['coin', 'res.coins', save.coins, () => openShop('currency')],
            ['stone', 'res.stones', save.gems, () => openShop('packs')],
            ['key', 'dock.vault', keyCount(save), () => { setVaultFocus('keys'); setPopup('vault'); }],
          ] as const).map(([icon, label, value, add]) => (
            <div className={`vault-slot v-${icon}`} key={icon} title={t(label)}>
              <GameIcon name={icon} size={22} />
              <b aria-label={t(label)}>{value}</b>
              <button onClick={add} aria-label={`+ ${t(label)}`}>+</button>
            </div>
          ))}
        </div>
        <button className="gear oct-btn" onClick={onSettings} aria-label={t('lobby.settings')}><GameIcon name="gear" size={24} /></button>
      </header>

      {tab === 'home' && (
        <div className="home-page">
          <div className="isle">
            <IsleScene pip={loadout.mascot} dice={loadout.dice} allies={allies} mascotLabel={t('lobby.mascot')} diceLabel={t('wardrobe.title')} onPick={setWardrobe} />
            <button className="stage-tag" onClick={() => setMap(stage)}>
              <GameIcon name="compass" size={30} />
              <span className="txt">
                <FitText text={`${t('lobby.stage', { n: stage })} · ${t(`stage.${stage}` as MessageKey)}`} />
                <span className="gems" aria-hidden>
                  {Array.from({ length: STAGE_COUNT }, (_, i) => <i key={i} className={stageStatus(i + 1, save.bestWave, save.totalClears)} />)}
                </span>
              </span>
              <span className="chev" aria-hidden>›</span>
            </button>
            <nav className="rail">
              <button onClick={() => setPopup('days')}>
                <GameIcon name="calendar" size={28} /><FitText text={t('lobby.days')} />{canClaimLogin(save.loginStreak, today) && <i className="dot" />}
              </button>
              <button onClick={() => setPopup('quests')}>
                <GameIcon name="scroll" size={28} /><FitText text={t('lobby.quests')} />{hasQuestReward(save, today) && <i className="dot" />}
              </button>
              <button className="event-entry" onClick={() => setPopup('event')}>
                <GameIcon name={eventFor(today) === 'boss_rush' ? 'skull' : eventFor(today) === 'golden_fair' ? 'coin' : 'die'} size={28} /><FitText text={t('lobby.event')} />
              </button>
              <button className="wardrobe-entry" onClick={() => setWardrobe('combo')}>
                <GameIcon name="wardrobe" size={28} /><FitText text={t('wardrobe.title')} />
              </button>
              <button className="fund-entry" onClick={() => setPopup('fund')}>
                <GameIcon name="trophy" size={28} /><FitText text={t('lobby.fund')} />{anyFundClaimable(save) && <i className="dot" />}
              </button>
            </nav>
            {flash && (
              <button className="flash-chip" onClick={() => openShop('deals')}>
                <GameIcon name="gift" size={20} /><span>{t('flash.title')}</span><b>{formatCountdown(save.flash.until - now)}</b>
              </button>
            )}
          </div>

          <div className="launch">
            <div className="cta-wrap">
              <CtaButton className="sortie" onClick={() => onSortie()}>
                <span className="die-glow"><BigDie size={40} skin={loadout.dice} /></span>
                <span className="txt"><FitText text={t('lobby.sortie')} /><small><FitText text={t('lobby.best', { n: save.bestWave })} /></small></span>
              </CtaButton>
            </div>
            <button className="side-card" onClick={() => setMap(stage)}>
              <span><GameIcon name="compass" size={30} /><FitText text={t('map.title')} /></span>
            </button>
          </div>

          <OutpostDock save={save} onWheel={() => setPopup('wheel')}
            onPiggy={() => { setVaultFocus('piggy'); setPopup('vault'); }} onVault={() => { setVaultFocus('keys'); setPopup('vault'); }} />
        </div>
      )}
      {tab === 'shop' && (
        <ShopTab section={section} onSection={setSection} dots={shopDots} save={save} today={today} reduced={reduced} run={run} say={say}
          onBuySku={setBuying} onWardrobe={() => setWardrobe('combo')} onPass={() => setPass(true)} actions={skinActions}
          onGacha={setGacha} onFund={() => setPopup('fund')} now={now} />
      )}
      {tab === 'cards' && <CardsTab save={save} onPick={setCard} view={cardView} onView={setCardView} run={run} say={say} />}
      {tab === 'forge' && <ForgeTab save={save} onPick={setCard} />}
      {tab === 'codex' && <CodexTab save={save} onPick={setCard} />}

      {toast && <div className="lobby-toast" role="status">{toast}</div>}
      <BottomNav tab={tab} dots={[...(anyCardUpgradable(save) ? ['cards' as const] : []), ...(shopDots.length ? ['shop' as const] : [])]} onTab={(next) => { setTab(next); setToast(''); if (next === 'shop' && (flash || vipDot)) setSection(flash ? 'deals' : 'perks'); }} />

      {map !== null && <StageMapModal bestWave={save.bestWave} totalClears={save.totalClears} focus={map} onSortie={() => onSortie()} onClose={() => setMap(null)} />}
      {popup === 'days' && (
        <LoginRewardModal save={save} today={today} onClaim={() => run<LoginClaim | null>((s) => {
          const claim = claimLogin(s, today, newRng());
          if (claim) onLoginClaimed(s);
          return claim;
        })} onClose={() => setPopup(null)} />
      )}
      {popup === 'quests' && (
        <QuestsModal save={save} today={today} onClose={() => setPopup(null)}
          onClaim={(scope: QuestScope, id) => run<RewardBundle | null>((s) => {
            const got = claimQuest(s, scope, id, today, newRng());
            if (got) onQuestClaimed(s, scope);
            return got;
          })}
          onMilestone={(points) => run<RewardBundle | null>((s) => claimMilestone(s, points, today, newRng()))}
          onGo={(next) => { setPopup(null); setTab(next); }} />
      )}
      {card && <CardDetailModal key={card} save={save} unitId={card} onUpgrade={(pay: PayWith) => run((s) => upgradeCard(s, card, today, pay))} onClose={() => setCard(null)} />}
      {popup === 'wheel' && (
        <WheelModal save={save} reduced={reduced} onClose={() => setPopup(null)} onSpin={() => run((s) => spinWheel(s, newRng()))}
          onBuy={() => { setPopup(null); setSection('packs'); setTab('shop'); }} />
      )}
      {popup === 'vault' && (
        <VaultModal save={save} today={today} focus={vaultFocus} onClose={() => setPopup(null)} onBreak={setBuying}
          onWeekly={() => { if (run((s) => claimPiggyWeekly(s, today))) say(t('shop.got')); }} onOpen={setOpening} />
      )}
      {popup === 'fund' && (
        <FundModal save={save} onClose={() => setPopup(null)} onBuy={() => setBuying('wave_fund')}
          onClaim={(only) => { if (run((s) => claimFund(s, only))) say(t('shop.got')); }} />
      )}
      {popup === 'event' && <EventModal save={save} today={today} onClose={() => setPopup(null)} onPlay={() => onSortie(true)} />}
      {opening && (
        <ChestOpenModal tier={opening} title={t(`chest.${opening}`)} save={save} onClose={() => setOpening(null)}
          onOpen={() => run<RewardBundle | null>((s) => openKey(s, opening, today, newRng()))} />
      )}
      {gachaDef && (
        <ChestOpenModal tier={gachaDef.id} title={t(`gacha.${gachaDef.id}`)} save={save} onClose={() => setGacha(null)}
          onOpen={() => run<RewardBundle | null>((s) => buyGacha(s, gachaDef.id, today, newRng()))} />
      )}
      {wardrobe && (
        <WardrobeModal save={save} today={today} initialTab={wardrobe} reduced={reduced} onClose={() => setWardrobe(null)} {...skinActions}
          onReset={() => run(resetDefaultSkins)} onRandom={() => run((s) => randomizeEquipped(s, newRng(), today))} />
      )}
      {pass && (
        <PassModal save={save} onClose={() => setPass(false)} onBuy={setBuying}
          onClaim={(only) => { if (run((s) => claimPass(s, newRng(), only))) say(t('shop.got')); }} />
      )}
      {buying && <PurchaseModal save={save} sku={buying} onClose={() => setBuying(null)} onConfirm={(choice) => void confirmPurchase(buying, choice)} />}
    </div>
  );
}
