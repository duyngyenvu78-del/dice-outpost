// Sảnh chính: TopBar tài nguyên · biển chặng · diorama Trạm Gác · OutpostDock · XUẤT TRẬN · Bottom Nav.
import { useEffect, useRef, useState } from 'react';
import { formatCountdown } from '../meta/progress.ts';
import { createPlatformAdapter, watchAd } from '../adapters/index.ts';
import { AvatarFrame } from '../art/AvatarFrame.tsx';
import { PipHead } from '../art/Pip.tsx';
import { BigDie } from '../art/BigDie.tsx';
import { Scene } from '../art/Scene.tsx';
import { GameIcon } from '../components/Icon.tsx';
import {
  anyCardUpgradable, canClaimLogin, claimLogin, claimMilestone, claimQuest, hasQuestReward, openKey, upgradeCard,
  type ChestTier, type LoginClaim, type PayWith, type QuestScope, type RewardBundle,
} from '../game/meta.ts';
import { anyFundClaimable, claimFund } from '../game/fund.ts';
import { claimPiggyWeekly, piggyFull, spinWheel } from '../game/outpost.ts';
import { eventFor } from '../game/events.ts';
import { mulberry32 } from '../game/rng.ts';
import { WAVE_COUNT } from '../game/waves.ts';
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
      <header className={`resbar frame-${perks.level >= 6 || perks.charter ? 3 : collectorFrame(save)}${perks.noAds || perks.charter ? ' vip' : ''}`}>
        <button className="avatar" onClick={() => setWardrobe('mascot')} aria-label={t('wardrobe.title')}>
          <AvatarFrame id={loadout.frame} size={44}><PipHead size={34} skin={loadout.mascot} animate={!reduced} /></AvatarFrame>
          {perks.level > 0 && <i className={`medal-lv lv${perks.level}`}>{perks.level}</i>}
        </button>
        <div className="res" title={t('res.coins')}><GameIcon name="coin" size={28} /><b aria-label={t('res.coins')}>{save.coins}</b></div>
        <div className="res" title={t('res.stones')}><GameIcon name="stone" size={28} /><b aria-label={t('res.stones')}>{save.gems}</b></div>
        <div className="res" title={t('res.record')}><GameIcon name="trophy" size={24} /><b aria-label={t('res.record')}>W{save.bestWave}/{WAVE_COUNT}</b></div>
        <button className="gear" onClick={onSettings} aria-label={t('lobby.settings')}><GameIcon name="gear" size={28} /></button>
      </header>

      {tab === 'home' && (
        <div className="home-page">
          <button className="stage-sign" onClick={() => setMap(stage)}>
            <GameIcon name="compass" size={34} />
            <FitText text={`${t('lobby.stage', { n: stage })} · ${t(`stage.${stage}` as MessageKey)}`} />
            <span className="chev" aria-hidden>›</span>
            <span className="dots" aria-hidden>
              {Array.from({ length: STAGE_COUNT }, (_, i) => <i key={i} className={stageStatus(i + 1, save.bestWave, save.totalClears)} />)}
            </span>
          </button>

          <div className="diorama">
            <div className="side">
              <button className="float" onClick={() => setPopup('days')}>
                <GameIcon name="calendar" size={34} /><FitText text={t('lobby.days')} />{canClaimLogin(save.loginStreak, today) && <i className="dot" />}
              </button>
              <button className="float" onClick={() => setPopup('quests')}>
                <GameIcon name="scroll" size={34} /><FitText text={t('lobby.quests')} />{hasQuestReward(save, today) && <i className="dot" />}
              </button>
              <button className="float fund-entry" onClick={() => setPopup('fund')}>
                <GameIcon name="trophy" size={34} /><FitText text={t('lobby.fund')} />{anyFundClaimable(save) && <i className="dot" />}
              </button>
            </div>
            <div className="stage-art">
              <Scene align="xMidYMid" mascotLabel={t('lobby.mascot')} dice={loadout.dice} pip={loadout.mascot} onPick={setWardrobe} />
            </div>
            <div className="side">
              <button className="float boss event-entry" onClick={() => setPopup('event')}>
                <GameIcon name={eventFor(today) === 'boss_rush' ? 'skull' : eventFor(today) === 'golden_fair' ? 'coin' : 'die'} size={34} /><FitText text={t('lobby.event')} />
              </button>
              <button className="float round wardrobe-entry" onClick={() => setWardrobe('combo')} aria-label={t('wardrobe.title')}>
                <GameIcon name="wardrobe" size={32} /><FitText text={t('wardrobe.title')} />
              </button>
            </div>
          </div>

          {flash && (
            <button className="flash-chip" onClick={() => { setSection('deals'); setTab('shop'); }}>
              <GameIcon name="gift" size={22} /><span>{t('flash.title')}</span><b>{formatCountdown(save.flash.until - now)}</b>
            </button>
          )}

          <OutpostDock save={save} onWheel={() => setPopup('wheel')}
            onPiggy={() => { setVaultFocus('piggy'); setPopup('vault'); }} onVault={() => { setVaultFocus('keys'); setPopup('vault'); }} />

          <button className="btn sortie" onClick={() => onSortie()}>
            <BigDie size={34} skin={loadout.dice} />
            <span><FitText text={t('lobby.sortie')} /><small>{t('lobby.best', { n: save.bestWave })}</small></span>
            <BigDie size={34} skin={loadout.dice} />
          </button>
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
