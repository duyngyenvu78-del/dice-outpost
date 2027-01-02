// Sảnh chính: dải tài nguyên · Đảo Nổi (thẻ Chặng + Quick-Action) · XUẤT TRẬN · 3 thẻ trạm · Bottom Nav.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { formatCountdown } from '../meta/progress.ts';
import { adapter } from '../adapters/platform.ts';
import type { AdPlacement, PurchaseResult } from '../adapters/types.ts';
import { adNotice, adPaid, applyPaid, watchAd } from '../ui/purchase.ts';
import { TRIAL_GEMS, boostSpeed, breakPiggyByAd, buyBundleWithGems, buyPack, buySpin, supplyWait, unlockWithGems, type GemUnlock } from '../game/f2p.ts';
import { buyRecipeChest, RECIPE_CHEST } from '../game/bazaar.ts';
import { BOSS_DOSSIER, anyStageClaimable, claimStage } from '../game/stages.ts';
import { RECIPES } from '../game/recipes.ts';
import { Dialog } from '../ui/Dialog.tsx';
import { AvatarFrame } from '../art/AvatarFrame.tsx';
import { PipHead } from '../art/Pip.tsx';
import { IsleScene } from '../art/IsleScene.tsx';
import { BigDie } from '../art/BigDie.tsx';
import { AllyPill } from '../ui/AllyPicker.tsx';
import type { AiProfileId } from '../game/types.ts';
import { GameIcon } from '../components/Icon.tsx';
import {
  anyCardUpgradable, canClaimLogin, claimLogin, claimMilestone, claimQuest, hasQuestReward, openKey, upgradeCard,
  keyCount, type ChestTier, type LoginClaim, type PayWith, type QuestScope, type RewardBundle,
} from '../game/meta.ts';
import { anyFundClaimable, claimFund } from '../game/fund.ts';
import { claimPiggyWeekly, piggyFull, spinWheel } from '../game/outpost.ts';
import { mulberry32 } from '../game/rng.ts';
import { MYTHIC_UNITS } from '../game/units.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { STAGE_COUNT, currentStage, localDay, stageStatus } from '../meta/progress.ts';
import {
  GACHA, activeLoadout, anyPassClaimable, anyPatronClaimable, anyPerkClaimable, buyGacha, buySkin, claimPass, collectorFrame, equip,
  equipCombo, flashActive, freeTrial, getBundle, canUse, hasNoAds, onLoginClaimed, onQuestClaimed, perksOf, randomizeEquipped, refreshFlash, resetDefaultSkins, startTrial, wear,
  type GachaId,
} from '../game/shop.ts';
import type { SaveData } from '../storage.ts';
import { BottomNav, type Tab } from '../ui/BottomNav.tsx';
import { CardDetailModal } from '../ui/CardDetailModal.tsx';
import { ChestOpenModal } from '../ui/ChestOpenModal.tsx';
import { EventModal, THEME_ICON } from '../ui/EventModal.tsx';
import { bumpDaily, buyEventSkin, claimMissions, claimableCount, doubleMission, eventPrice, themeFor } from '../meta/daily.ts';
import { untilMidnight } from './tabs/ShopCards.tsx';
import { FitText } from '../ui/FitText.tsx';
import { WaveFundModal } from '../ui/WaveFundModal.tsx';
import { LoginRewardModal } from '../ui/LoginRewardModal.tsx';
import { OutpostDock } from '../ui/OutpostDock.tsx';
import { QuestsModal } from '../ui/QuestsModal.tsx';
import { StageMapModal, foeUrl, type AtlasView } from '../ui/StageMapModal.tsx';
import { useCompact, useWide } from '../ui/useWide.ts';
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
import { useHudValue, useRewardFx } from '../ui/RewardFxProvider.tsx';
import { runFxDemo, type FxDemo } from '../ui/fxDemo.ts';
import { crackTaps, packTier, skinLoot, skinPackTier, withLoot, type LootItem } from '../ui/loot.ts';
import { productName } from '../ui/PurchaseModal.tsx';
import { skinName } from '../ui/SkinCards.tsx';
import { perkLines } from '../ui/perkLines.ts';

interface Props {
  save: SaveData;
  update: (change: (save: SaveData) => void) => void;
  mapOpen?: boolean;
  mapView?: AtlasView;
  initialTab?: Tab;
  initialPopup?: Popup;
  /** Mở thẳng màn nổ ấn (link test). */
  initialOpening?: ChestTier;
  initialRelics?: boolean;
  initialSection?: ShopSection;
  initialPass?: boolean;
  initialWardrobe?: WardrobeTab | null;
  /** Link test hiệu ứng ăn mừng. */
  fxDemo?: FxDemo;
  onSettings: () => void;
  muteButton: ReactNode;
  onSortie: (event?: boolean) => void;
}

export type Popup = 'days' | 'quests' | 'wheel' | 'vault' | 'fund' | 'event' | null;

const newRng = () => mulberry32(Date.now() >>> 0);

/** Thứ tự mặc định khi chưa nâng thẻ nào: Vua Băng bên trái, Giả Kim bên phải. */
const ALLY_ORDER = ['myth_glacier_king', 'myth_solar_alchemist', 'myth_dice_sovereign', 'myth_tempest_rook'];

export function LobbyScreen({ save, update, mapOpen = false, mapView, initialTab = 'home', initialPopup = null, initialOpening, initialRelics = false, initialSection = 'featured', initialPass = false, initialWardrobe = null, fxDemo, muteButton, onSettings, onSortie }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [map, setMap] = useState(mapOpen);
  /** Tab của Bản Đồ khi mở từ nút Hồ Sơ Boss (PC). */
  const [atlas, setAtlas] = useState<AtlasView | undefined>(mapView);
  const wide = useWide();
  const compact = useCompact();
  /** Ngăn "Thêm" trên điện thoại dọc. */
  const [more, setMore] = useState(false);
  const openMap = (view: AtlasView = 'orbit') => { setAtlas(view); setMap(true); };
  /** Công thức chọn cho Rương Định Hướng. */
  const [recipe, setRecipe] = useState(RECIPES[0]!.id);
  const [recipeChest, setRecipeChest] = useState(false);
  const [popup, setPopup] = useState<Popup>(initialPopup);
  const [card, setCard] = useState<string | null>(null);
  /** Ấn đang nổ (đã dùng Chìa khi chạm mở). */
  const [opening, setOpening] = useState<ChestTier | null>(initialOpening ?? null);
  const [vaultFocus, setVaultFocus] = useState<'piggy' | 'keys'>('piggy');
  const [cardView, setCardView] = useState<'cards' | 'relics'>(initialRelics ? 'relics' : 'cards');
  const iap = adapter.capabilities.iap;
  const [section, setSection] = useState<ShopSection>(initialSection);
  /** Skin đang chờ dùng thử bằng Đá vì không có quảng cáo. */
  const [trialOffer, setTrialOffer] = useState<string | null>(null);
  const watching = useRef(false);
  const [pass, setPass] = useState(initialPass);
  const [wardrobe, setWardrobe] = useState<WardrobeTab | null>(initialWardrobe);
  const [buying, setBuying] = useState<string | null>(null);
  /** Rương mua ở Shop đang chờ đập. */
  const [gacha, setGacha] = useState<GachaId | null>(null);
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(Date.now);
  const toastTimer = useRef(0);
  const stage = currentStage(save.bestWave, save.totalClears);
  const flash = iap ? flashActive(save, now) : '';
  const ticking = Boolean(flash) || boostSpeed(save, now) > 0 || supplyWait(save, now) > 0;
  const fx = useRewardFx();
  const paying = useRef(false);
  const demoRan = useRef(false);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // Đồng hồ chỉ chạy khi có thứ đang đếm ngược.
  useEffect(() => {
    if (!ticking) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [ticking]);

  function say(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2200);
  }

  const today = localDay(new Date(now));

  // Qua 0 giờ khi đang mở Sảnh: đổi sự kiện, ưu đãi và chấm đỏ ngay.
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), untilMidnight() + 500);
    return () => window.clearTimeout(timer);
  }, [today]);

  const perks = perksOf(save, today);
  const loadout = activeLoadout(save, today);
  const reduced = save.settings.reducedMotion;

  // Flash Deal bật đúng lúc chạm cột mốc.
  const flashDue = iap && !flash && refreshFlash(structuredClone(save), today, now);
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

  /** Thao tác có quà: chạy trên save (đúng 1 lần) rồi nổ hiệu ứng tại nút vừa bấm. */
  function earn<T>(source: Element, change: (save: SaveData) => T): T | undefined {
    if (!fx.once(source)) return undefined;
    const rect = source.getBoundingClientRect();
    const { result, items } = withLoot(run, change);
    const skins = items.filter((i) => i.kind === 'skin').map((i) => i.id!);
    // Skin hiếm từ mốc quà xứng đáng một màn riêng.
    if (skins.length) celebrate(skinName(skins[0]!), items, { skins });
    else fx.burstQuickReward(items, rect);
    return result;
  }

  function celebrate(title: string, items: LootItem[], extra: { skins?: string[]; bundleId?: string; sku?: string } = {}) {
    const { skins = [], bundleId, sku } = extra;
    let preview;
    if (skins.length) {
      const look = run((s) => activeLoadout(s, today));
      for (const id of skins) wear(look, id);
      preview = {
        loadout: look, focus: skins, combo: Boolean(bundleId),
        onEquip: () => run((s) => { if (bundleId) equipCombo(s, bundleId, today); else for (const id of skins) equip(s, id, today); }),
      };
    }
    fx.celebratePurchase({
      title, items, preview,
      tier: sku ? packTier(sku) : skinPackTier(skins),
      taps: sku ? crackTaps(sku) : 0,
      perks: sku ? perkLines(sku) : [],
    });
  }

  /** Giao hàng một gói đã thanh toán và ăn mừng. */
  function deliver(payment: PurchaseResult, choice?: string): boolean {
    const { sku } = payment;
    const { result, items } = withLoot(run, (s: SaveData) => applyPaid(adapter, payment, s, today, { now: Date.now(), rng: newRng(), choice }));
    if (!result) return false;
    const bundle = getBundle(sku);
    // Combo mua lẻ phần còn thiếu vẫn trưng cả bộ.
    const skins = bundle ? bundle.skins : items.filter((i) => i.kind === 'skin').map((i) => i.id!);
    const shown = bundle ? [...bundle.skins.map(skinLoot), ...items.filter((i) => i.kind !== 'skin')] : items;
    celebrate(productName(sku), shown, { skins, bundleId: bundle?.id, sku });
    return true;
  }

  useEffect(() => {
    if (!fxDemo || demoRan.current) return;
    demoRan.current = true;
    runFxDemo(fxDemo, { run, deliver: (sku) => deliver({ ok: true, sku, simulated: true }), fx, today });
  }, []);

  // Đồng hành trên đảo: 2 Thần Thoại cấp thẻ cao nhất, mặc đúng skin đang chọn.
  const allies = MYTHIC_UNITS.map((u) => u.id)
    .sort((a, b) => (save.cardLevels[b] ?? 0) - (save.cardLevels[a] ?? 0) || ALLY_ORDER.indexOf(a) - ALLY_ORDER.indexOf(b))
    .slice(0, 2).map((id) => loadout.mythic[id] ?? id);
  const openShop = (next: ShopSection) => { setSection(next); setTab('shop'); setToast(''); };

  /** Xem một quảng cáo thưởng. Không có quảng cáo thì báo nhẹ và không cấp gì. */
  async function rewarded(placement: AdPlacement, skip = false): Promise<boolean> {
    if (watching.current) return false;
    watching.current = true;
    try {
      const ad = await watchAd(adapter, placement, skip || Boolean(adapter.capabilities.freeRewards));
      if (ad.reason === 'ad_unavailable') say(t(adNotice(adapter)));
      return adPaid(ad);
    } finally {
      watching.current = false;
    }
  }

  function startSkinTrial(id: string) {
    if (run((s) => startTrial(s, id, today))) say(t('skin.trialToast'));
  }

  /** Bộ Đồ bằng Đá ở nơi không bán bằng tiền thật. */
  function buyCombo(id: string) {
    if (iap) { setBuying(id); return; }
    const { result, items } = withLoot(run, (s: SaveData) => buyBundleWithGems(s, id, today));
    if (result) celebrate(productName(id), [...getBundle(id)!.skins.map(skinLoot), ...items.filter((i) => i.kind !== 'skin')], { skins: getBundle(id)!.skins, bundleId: id });
    else say(t('shop.notEnough'));
  }

  function unlock(id: GemUnlock) {
    say(t(run((s) => unlockWithGems(s, id)) ? 'f2p.unlocked' : 'shop.notEnough'));
  }

  const skinActions = {
    onEquip: (id: string) => { run((s) => equip(s, id, today)); say(t('skin.equippedToast')); },
    onBuy: (id: string) => {
      // Mặc hay không để người chơi chọn ngay trên màn ăn mừng.
      const { result, items } = withLoot(run, (s: SaveData) => (eventPrice(id) ? buyEventSkin(s, id) : buySkin(s, id, today)));
      if (result) celebrate(skinName(id), items, { skins: [id] });
      else say(t(eventPrice(id) ? 'ev.noShards' : 'shop.notEnough'));
    },
    onTrial: async (id: string) => {
      const skip = hasNoAds(save) || freeTrial(save, id, today);
      // Nơi không chạy quảng cáo: dùng thử bằng ít Đá, không phát miễn phí vô hạn.
      if (!skip && adapter.capabilities.freeRewards) setTrialOffer(id);
      else if (await rewarded('skin_trial', skip)) startSkinTrial(id);
      // Không có SDK quảng cáo thì mời thử bằng ít Đá.
      if (!skip && !adapter.capabilities.freeRewards && !adapter.capabilities.rewardedAds) setTrialOffer(id);
    },
    onCombo: (id: string) => { run((s) => equipCombo(s, id, today)); say(t('skin.equippedToast')); },
    onBuyCombo: buyCombo,
  };

  async function confirmPurchase(sku: string, choice?: string) {
    setBuying(null);
    // Khóa tới khi cổng thanh toán trả lời: bấm đúp chỉ mua 1 lần.
    if (paying.current) return;
    paying.current = true;
    if (!iap) {
      // Không bán bằng tiền thật: đổi bằng Đá / Xu ngay trên save (fail-closed, không gọi cổng thanh toán).
      const { result, items } = withLoot(run, (s: SaveData) => buyPack(s, sku, today, { choice, rng: newRng() }));
      if (result) {
        const skins = items.filter((i) => i.kind === 'skin').map((i) => i.id!);
        celebrate(productName(sku), items, { skins, sku });
      } else say(t('shop.notEnough'));
      // Giữ khóa một nhịp để cú chạm đúp không mở rồi mua lần nữa.
      window.setTimeout(() => { paying.current = false; }, 450);
      return;
    }
    try {
      const result = await adapter.purchase(sku);
      if (result.reason === 'store_unavailable') say(t('store.pending'));
      deliver(result, choice);
    } finally {
      paying.current = false;
    }
  }

  const vipDot = anyPerkClaimable(save, today) || anyPatronClaimable(save);
  const shopDots: ShopSection[] = [
    ...(flash ? ['featured' as const] : []),
    ...(iap && piggyFull(save) ? ['packs' as const] : []),
    ...(vipDot || anyPassClaimable(save) ? ['perks' as const] : []),
  ];
  const gachaDef = GACHA.find((g) => g.id === gacha);
  const shownCoins = useHudValue('coins', save.coins);
  const shownGems = useHudValue('gems', save.gems);
  const shownKeys = useHudValue('keys', keyCount(save));

  const nextBoss = BOSS_DOSSIER.find((b) => b.wave > save.bestWave) ?? BOSS_DOSSIER[BOSS_DOSSIER.length - 1]!;

  const dockActions = {
    onWheel: () => setPopup('wheel'),
    onPiggy: () => { setVaultFocus('piggy'); setPopup('vault'); },
    onVault: () => { setVaultFocus('keys'); setPopup('vault'); },
  };

  const pickAlly = (id: AiProfileId) => update((s) => { s.selectedAiProfile = id; });
  const nav = (
    <BottomNav tab={tab} dots={[...(anyCardUpgradable(save) ? ['cards' as const] : []), ...(shopDots.length ? ['shop' as const] : [])]}
      onTab={(next) => { setTab(next); setToast(''); if (next === 'shop' && (flash || vipDot)) setSection(flash ? 'featured' : 'perks'); }} />
  );
  const bot = <div className="bot-slot"><AllyPill value={save.selectedAiProfile} onPick={pickAlly} /></div>;

  return (
    <div className="lobby">
      <header className={`topstrip frame-${perks.level >= 6 || perks.charter ? 3 : collectorFrame(save)}${perks.noAds || perks.charter ? ' vip' : ''}`}>
        <button className="hexava" data-hud-target="avatar" onClick={() => setWardrobe('mascot')} aria-label={t('wardrobe.title')}>
          <span className="hexin"><AvatarFrame id={loadout.frame} size={38}><PipHead size={30} skin={loadout.mascot} animate={!reduced} /></AvatarFrame></span>
          {perks.level > 0 && <i className={`medal-lv lv${perks.level}`}>{perks.level}</i>}
          {!compact && <small title={t('res.record')}>W{save.bestWave}</small>}
        </button>
        {wide && <div className="who">{t('lobby.best', { n: save.bestWave })}</div>}
        {wide && <div className="brand"><FitText text={t('app.title')} /></div>}
        <div className="vaults">
          {([
            ['coin', 'coins', 'res.coins', shownCoins, () => openShop('currency')],
            ['stone', 'gems', 'res.stones', shownGems, () => openShop(iap ? 'currency' : 'packs')],
            ['key', 'keys', 'dock.vault', shownKeys, () => { setVaultFocus('keys'); setPopup('vault'); }],
          ] as const).map(([icon, target, label, value, add]) => (
            <div className={`vault-slot v-${icon}`} key={icon} title={t(label)} data-hud-target={target}>
              <GameIcon name={icon} size={22} />
              <b aria-label={t(label)}>{value}</b>
              <button onClick={add} aria-label={`+ ${t(label)}`}>+</button>
            </div>
          ))}
        </div>
        {muteButton}
        <button className="gear oct-btn" onClick={onSettings} aria-label={t('lobby.settings')}><GameIcon name="gear" size={24} /></button>
      </header>

      {tab === 'home' && (
        <div className="home-page">
          <div className="isle">
            <IsleScene pip={loadout.mascot} dice={loadout.dice} allies={allies} bare={wide} compact={compact} mascotLabel={t('lobby.mascot')} diceLabel={t('wardrobe.title')} allyLabels={allies.map((id) => t(`skin.${id}` as MessageKey))} onPick={setWardrobe} />
            <button className="stage-tag" onClick={() => openMap()}>
              {anyStageClaimable(save) && <i className="dot" />}
              <GameIcon name="compass" size={30} />
              <span className="txt">
                <FitText text={`${t('lobby.stage', { n: stage })} · ${t(`stage.${stage}` as MessageKey)}`} />
                <span className="gems" aria-hidden>
                  {Array.from({ length: STAGE_COUNT }, (_, i) => <i key={i} className={stageStatus(i + 1, save.bestWave, save.totalClears)} />)}
                </span>
              </span>
              <span className="chev" aria-hidden>›</span>
              {wide && (
                <span className="nextboss">
                  <img src={foeUrl(nextBoss.id, nextBoss.kind)} alt="" />
                  <span><small>{t('lobby.nextBoss')} · {t('map.wave', { n: nextBoss.wave })}</small><b>{t(`enemy.${nextBoss.id}` as MessageKey)}</b></span>
                </span>
              )}
            </button>
            <nav className="rail">
              <button onClick={() => setPopup('days')}>
                <GameIcon name="calendar" size={28} /><FitText text={t('lobby.days')} />{canClaimLogin(save.loginStreak, today) && <i className="dot" />}
              </button>
              <button onClick={() => setPopup('quests')}>
                <GameIcon name="scroll" size={28} /><FitText text={t('lobby.quests')} />{hasQuestReward(save, today) && <i className="dot" />}
              </button>
              <button className="event-entry" onClick={() => setPopup('event')}>
                <GameIcon name={THEME_ICON[themeFor(today).id]} size={28} /><FitText text={t('lobby.event')} />{claimableCount(save, today) > 0 && <i className="dot" />}
              </button>
              {compact ? (
                <button className="more-entry" aria-haspopup="dialog" onClick={() => setMore(true)}>
                  <GameIcon name="gift" size={28} /><FitText text={t('lobby.more')} />{anyFundClaimable(save) && <i className="dot" />}
                </button>
              ) : (
                <>
                  <button className="wardrobe-entry" onClick={() => setWardrobe('combo')}>
                    <GameIcon name="wardrobe" size={28} /><FitText text={t('wardrobe.title')} />
                  </button>
                  <button className="fund-entry" onClick={() => setPopup('fund')}>
                    <GameIcon name="trophy" size={28} /><FitText text={t('lobby.fund')} />{anyFundClaimable(save) && <i className="dot" />}
                  </button>
                </>
              )}
              {wide && (
                <button className="dossier-entry" onClick={() => openMap('bosses')}>
                  <GameIcon name="skull" size={28} /><FitText text={t('map.bosses')} />
                </button>
              )}
            </nav>
            {compact && <OutpostDock compact save={save} {...dockActions} />}
            {!wide && !compact && bot}
            {flash && (
              <button className="flash-chip" onClick={() => openShop('featured')}>
                <GameIcon name="gift" size={20} /><span>{t('flash.title')}</span><b>{formatCountdown(save.flash.until - now)}</b>
              </button>
            )}
          </div>

          <div className="launch">
            {(wide || compact) && bot}
            <div className="cta-wrap">
              <CtaButton className="sortie" onClick={() => onSortie()}>
                <span className="die-glow"><BigDie size={40} skin={loadout.dice} /></span>
                <span className="txt"><FitText text={t('lobby.sortie')} />{!wide && <small><FitText text={t('lobby.best', { n: save.bestWave })} /></small>}</span>
              </CtaButton>
            </div>
            {!compact && (
              <button className="side-card" onClick={() => (wide ? setWardrobe('combo') : openMap())}>
                <span><GameIcon name={wide ? 'wardrobe' : 'compass'} size={30} /><FitText text={t(wide ? 'wardrobe.title' : 'map.title')} /></span>
              </button>
            )}
          </div>

          {!compact && <OutpostDock save={save} {...dockActions} />}
        </div>
      )}
      {tab === 'shop' && (
        <ShopTab section={section} onSection={setSection} dots={shopDots} save={save} today={today} reduced={reduced} run={run} say={say}
          onBuySku={setBuying} onWardrobe={() => setWardrobe('combo')} onPass={() => setPass(true)} actions={skinActions}
          onGacha={setGacha} onFund={() => setPopup('fund')} now={now} earn={earn} rewarded={rewarded} onUnlock={unlock}
          recipe={recipe} onRecipe={setRecipe} onRecipeChest={() => setRecipeChest(true)}
          onSpotlight={(id) => celebrate(productName(id), getBundle(id)!.skins.map(skinLoot), { skins: getBundle(id)!.skins, bundleId: id })} />
      )}
      {tab === 'cards' && <CardsTab save={save} onPick={setCard} view={cardView} onView={setCardView} run={run} say={say} />}
      {tab === 'forge' && <ForgeTab save={save} onPick={setCard} />}
      {tab === 'codex' && <CodexTab save={save} onPick={setCard} />}

      {more && compact && (
        <Dialog title={t('lobby.more')} onClose={() => setMore(false)} className="more-drawer">
          <div className="more-grid">
            <button className="wardrobe-entry" onClick={() => { setMore(false); setWardrobe('combo'); }}>
              <GameIcon name="wardrobe" size={36} /><span>{t('wardrobe.title')}</span>
            </button>
            <button className="fund-entry" onClick={() => { setMore(false); setPopup('fund'); }}>
              <GameIcon name="trophy" size={36} /><span>{t('lobby.fund')}</span>{anyFundClaimable(save) && <i className="dot" />}
            </button>
            <button className="dossier-entry" onClick={() => { setMore(false); openMap('bosses'); }}>
              <GameIcon name="skull" size={36} /><span>{t('map.bosses')}</span>
            </button>
          </div>
        </Dialog>
      )}

      {toast && <div className="lobby-toast" role="status">{toast}</div>}
      {nav}

      {map && <StageMapModal save={save} mascot={loadout.mascot} initialView={atlas} onSortie={() => onSortie()} onClose={() => setMap(false)} onAiProfile={pickAlly}
        onClaim={(source, n) => { earn(source, (s) => claimStage(s, n)); }} />}
      {recipeChest && (
        <ChestOpenModal tier="jade" title={t('gacha.recipe')} save={save} onClose={() => setRecipeChest(false)}
          onOpen={() => withLoot(run, (s: SaveData) => (s.gems >= RECIPE_CHEST.price ? buyRecipeChest(s, recipe, today, newRng()) : null))} />
      )}
      {popup === 'days' && (
        <LoginRewardModal save={save} today={today} onClaim={(source) => earn<LoginClaim | null>(source, (s) => {
          const claim = claimLogin(s, today, newRng());
          if (claim) onLoginClaimed(s);
          return claim;
        }) ?? null} onClose={() => setPopup(null)} />
      )}
      {popup === 'quests' && (
        <QuestsModal save={save} today={today} onClose={() => setPopup(null)}
          onClaim={(scope: QuestScope, id, source) => earn<RewardBundle | null>(source, (s) => {
            const got = claimQuest(s, scope, id, today, newRng());
            if (got) onQuestClaimed(s, scope);
            return got;
          }) ?? null}
          onMilestone={(points, source) => earn<RewardBundle | null>(source, (s) => claimMilestone(s, points, today, newRng())) ?? null}
          onGo={(next) => { setPopup(null); setTab(next); }} />
      )}
      {card && <CardDetailModal key={card} save={save} unitId={card} onUpgrade={(pay: PayWith) => run((s) => {
        const level = s.cardLevels[card] ?? 0;
        const result = upgradeCard(s, card, today, pay);
        if ((s.cardLevels[card] ?? 0) > level) bumpDaily(s, today, { cardUps: 1 });
        return result;
      })} onClose={() => setCard(null)} />}
      {popup === 'wheel' && (
        <WheelModal save={save} reduced={reduced} onClose={() => setPopup(null)} onSpin={() => {
          const { result, items } = withLoot(run, (s: SaveData) => {
            const spin = spinWheel(s, newRng());
            if (spin) bumpDaily(s, today, { spins: 1 });
            return spin;
          });
          // Giữ số trên TopBar tới khi bánh dừng.
          return result && { ...result, hold: fx.hold(items) };
        }}
          onBuy={() => {
            if (iap) { setPopup(null); openShop('packs'); } else run(buySpin);
          }} />
      )}
      {popup === 'vault' && (
        <VaultModal save={save} today={today} focus={vaultFocus} onClose={() => setPopup(null)} onBreak={setBuying}
          onAdBreak={(source) => { void rewarded('break_piggy').then((ok) => { if (ok) earn(source, (s) => breakPiggyByAd(s, newRng())); }); }}
          onWeekly={(source) => { earn(source, (s) => claimPiggyWeekly(s, today)); }} onOpen={setOpening} />
      )}
      {popup === 'fund' && (
        <WaveFundModal save={save} onClose={() => setPopup(null)} onBuy={() => setBuying('wave_fund')} onUnlock={unlock}
          onClaim={(source, only) => { earn(source, (s) => claimFund(s, only)); }} />
      )}
      {popup === 'event' && (
        <EventModal save={save} today={today} onClose={() => setPopup(null)} onPlay={() => onSortie(true)}
          onExchange={() => { setPopup(null); openShop('skins'); }}
          onClaim={(source, index) => {
            const before = save.skinShards;
            if (earn(source, (s) => claimMissions(s, today, index))) say(`+${run((s) => s.skinShards) - before} ${t('res.skinShards')}`);
          }}
          onDouble={(index) => {
            void rewarded('event_double').then((ok) => { if (ok && run((s) => doubleMission(s, today, index))) say(t('ev.doubled')); });
          }} />
      )}
      {opening && (
        <ChestOpenModal tier={opening} title={t(`chest.${opening}`)} save={save} onClose={() => setOpening(null)}
          onOpen={() => withLoot(run, (s: SaveData) => openKey(s, opening, today, newRng()))} />
      )}
      {gachaDef && (
        <ChestOpenModal tier={gachaDef.id} title={t(`gacha.${gachaDef.id}`)} save={save} onClose={() => setGacha(null)}
          onOpen={() => withLoot(run, (s: SaveData) => buyGacha(s, gachaDef.id, today, newRng()))} />
      )}
      {wardrobe && (
        <WardrobeModal save={save} today={today} initialTab={wardrobe} reduced={reduced} onClose={() => setWardrobe(null)} {...skinActions}
          onReset={() => run(resetDefaultSkins)} onRandom={() => run((s) => randomizeEquipped(s, newRng(), today))} />
      )}
      {pass && (
        <PassModal save={save} onClose={() => setPass(false)} onBuy={setBuying} onUnlock={unlock}
          onClaim={(source, only) => { earn(source, (s) => claimPass(s, newRng(), only)); }} />
      )}
      {trialOffer && !canUse(save, trialOffer, today) && (
        <Dialog title={t('trial.gemTitle')} onClose={() => setTrialOffer(null)} className="trial-offer">
          <p className="note">{skinName(trialOffer)}</p>
          <button className="btn gold wide" disabled={save.gems < TRIAL_GEMS} onClick={() => {
            const id = trialOffer;
            setTrialOffer(null);
            if (run((s) => {
              if (s.gems < TRIAL_GEMS || !startTrial(s, id, today)) return false;
              s.gems -= TRIAL_GEMS;
              return true;
            })) say(t('skin.trialToast'));
          }}>
            {t('trial.gemConfirm')}<span className="price"><GameIcon name="stone" size={18} />{TRIAL_GEMS}</span>
          </button>
        </Dialog>
      )}
      {buying && <PurchaseModal save={save} today={today} sku={buying} onClose={() => setBuying(null)} onConfirm={(choice) => void confirmPurchase(buying, choice)} />}
    </div>
  );
}
