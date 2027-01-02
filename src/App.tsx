// Điều hướng 1 chiều: Splash → (lần đầu: Bìa → Mở đầu) → Sảnh ⇄ Trận. Không có đường quay ra bìa.
import { adapter } from './adapters/platform.ts';
import { setBgm } from './audio/bgm.ts';
import { setAudioHold, setChannel } from './audio/engine.ts';
import { handleBack } from './ui/back.ts';
import { setSfxEnabled } from './audio/sfx.ts';
import { MuteButton } from './ui/MuteButton.tsx';
import { applyRestore } from './ui/purchase.ts';
import { boostedSpeeds } from './game/f2p.ts';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { detectLocale } from './i18n/detect.ts';
import { loadLocale, type Locale } from './i18n/index.ts';
import { bumpQuests, questDelta, settleMatch, tripleCoins, type MatchRewards, type Settlement } from './game/meta.ts';
import type { SimEvent } from './game/types.ts';
import { localDay } from './meta/progress.ts';
import {
  BUNDLES, SKINS, activeLoadout, addDays, boostRewards, claimEventGoals, endTrial, equipCombo, getProduct, insuranceLeft, perksOf, settleExtras,
  spendInsurance,
} from './game/shop.ts';
import { type EventId } from './game/events.ts';
import { bumpDaily, dailyDelta, themeFor } from './meta/daily.ts';
import { RELICS } from './game/relics.ts';
import type { MatchKit } from './screens/BattleScreen.tsx';
import { BattleScreen, EntryGate, IntroCutscene, LobbyScreen, SplashScreen } from './screens/index.ts';
import { browserStore, isReadOnlySession, loadSave, writeSave, type SaveData } from './storage.ts';
import { setMythicLook } from './render/unitArt.ts';
import { FX_DEMOS } from './ui/fxDemo.ts';
import { SettingsModal } from './ui/SettingsModal.tsx';
import { StarSky } from './art/StarSky.tsx';
import { RewardFxProvider } from './ui/RewardFxProvider.tsx';
import { SHOP_TABS, } from './screens/tabs/ShopTab.tsx';
import { WARDROBE_TABS, type WardrobeTab } from './ui/WardrobeModal.tsx';

const SEARCH = window.location.search;
const params = new URLSearchParams(SEARCH);
// Link cũ ?shopTab=deals / relics trỏ sang mục mới.
const SHOP_ALIAS: Record<string, string> = { deals: 'featured', relics: 'market' };
const SHOP_ASKED = params.get('shopTab') ?? '';
const SHOP_LINK = SHOP_TABS.find((s) => s === (SHOP_ALIAS[SHOP_ASKED] ?? SHOP_ASKED)) ?? (params.has('vipDemo') || params.has('passDemo') ? 'perks' : null);
const MAP_LINK = params.has('mapDemo') || params.has('mapTab');
const WARDROBE_LINK: WardrobeTab | null = params.has('wardrobe')
  ? WARDROBE_TABS.find((w) => w === params.get('tab')) ?? 'combo' : null;
const META_DEMOS = ['wheelDemo', 'vaultDemo', 'relicsDemo', 'fundDemo', 'eventDemo'];
// Link test được phát đồ / đặc quyền giả CHỈ ở bản preview; portal và android không mở được gì bằng URL.
const MOCK = adapter.capabilities.isMockIap;
const FX_DEMO = MOCK ? FX_DEMOS.find((d) => d === params.get('fxDemo')) : undefined;
const DEMO_POPUP = params.has('wheelDemo') ? 'wheel' : params.has('vaultDemo') ? 'vault' : params.has('fundDemo') ? 'fund' : params.has('eventDemo') ? 'event' : null;
const BATTLE_LINK = ['demoBoard', 'wave', 'debug', 'play', 'seed', 'winDemo', 'loseDemo', 'pauseDemo'].some((flag) => params.has(flag));

// Phòng trưng bày chỉ tải khi mở ?artGallery=1.
const ArtGallery = lazy(() => import('./screens/ArtGallery.tsx'));

type Screen = 'splash' | 'entry' | 'intro' | 'lobby' | 'battle';

/** Save đầu phiên, kèm dữ liệu giả cho link test (không bao giờ được ghi lại). */
function initialSave(): SaveData {
  const save = loadSave(browserStore());
  if (!MOCK) return viewDemo(save);
  if (params.has('cardsDemo')) demoCards(save);
  if (params.has('loginDemo')) save.loginStreak = { day: 2, lastClaimDate: '2000-01-01', cycle: 0 };
  if (params.has('questsDemo')) demoQuests(save);
  const opening = params.get('chestOpenDemo');
  if (opening !== null) {
    save.keys = { stone: 1, jade: 1, royal: 1 };
    save.cardShards = { chronos_owl: 2, sun_dialer: 4, frost_prism: 6 };
  }
  demoShop(save);
  demoMeta(save);
  return viewDemo(save);
}

/** Chỉ đổi TIẾN ĐỘ để xem giao diện (mọi mode, không cấp tiền / đồ, không bao giờ ghi save). */
function viewDemo(save: SaveData): SaveData {
  if (MAP_LINK) Object.assign(save, { bestWave: 28, totalClears: 0, claimedStageMilestones: [1] });
  if (params.has('fundDemo')) Object.assign(save, { bestWave: 35, bestStreak: 4, totalClears: 3 });
  return save;
}

/** Dữ liệu giả cho 5 link test Meta (chỉ trong bộ nhớ). */
function demoMeta(save: SaveData): void {
  if (!META_DEMOS.some((flag) => params.has(flag))) return;
  Object.assign(save, { coins: 6400, gems: 420, bestWave: Math.max(save.bestWave, 23), notice: 0 });
  if (params.has('wheelDemo')) Object.assign(save, { spins: 5, luck: 8 });
  if (params.has('vaultDemo')) Object.assign(save, { piggy: { gems: 300, coins: 3000 }, keys: { stone: 4, jade: 2, royal: 1 }, piggyWeek: '' });
  if (params.has('relicsDemo')) {
    save.relicLevels = Object.fromEntries(RELICS.slice(0, 10).map((r, i) => [r.id, 1 + (i % 5)]));
    save.relicShards = Object.fromEntries(RELICS.slice(0, 10).map((r, i) => [r.id, (i * 3) % 11]));
    save.equippedRelics = ['relic_ally_gear', 'relic_forge_seal', 'relic_stone_bell'];
  }
  if (params.has('fundDemo')) Object.assign(save, { bestWave: 35, bestStreak: 4, totalClears: 3, fundClaimed: ['f:w5', 'p:w5', 'f:w10'], purchases: [...save.purchases, 'wave_fund'] });
  if (params.has('eventDemo')) {
    Object.assign(save, { eventWeek: '', eventClaimed: [], skinShards: 200 });
    save.eventDay = { day: localDay(new Date()), claimed: [], doubled: [], progress: { summons: 24, gambles: 3, merges: 11, forged: 1, bosses: 2, wave: 22, matches: 2, coins: 500, upgrades: 4, cardUps: 1, spins: 1 } };
  }
}

/** Dữ liệu giả cho link test Cửa Hàng / Tủ Đồ (chỉ trong bộ nhớ). */
function demoShop(save: SaveData): void {
  const today = localDay(new Date());
  if (params.has('vipDemo')) {
    Object.assign(save, { gems: 2000, coins: 5000, keys: { stone: 3, jade: 2, royal: 1 }, spins: 6, perkPoints: 1000, monthlyUntil: addDays(today, 22), weeklyUntil: addDays(today, 4) });
    save.purchases = [...new Set([...save.purchases, getProduct('no_ads_vip')!.sku])];
  }
  if (params.has('passDemo')) {
    Object.assign(save, { passXp: 2250, passClaimed: ['f1', 'g1', 'f2'] });
    save.purchases = [...new Set([...save.purchases, 'dice_pass'])];
  }
  if (params.get('wardrobe') === 'demo') Object.assign(save, { gems: 2000, skins: SKINS.map((s) => s.id), purchases: [...save.purchases, ...BUNDLES.map((b) => b.id)] });
  const loadout = params.get('loadout');
  if (loadout) {
    save.skins = SKINS.map((s) => s.id);
    equipCombo(save, loadout, today);
  }
}

function demoCards(save: SaveData): void {
  Object.assign(save, { coins: 4800, gems: 60 });
  save.cardLevels = { pebble_sling: 2, frost_prism: 5, chronos_owl: 3, myth_dice_sovereign: 2 };
  save.cardShards = { pebble_sling: 12, tin_halberd: 7, copper_digger: 3, frost_prism: 18, bolt_gear: 2, obsidian_hammer: 9, chronos_owl: 4, myth_dice_sovereign: 1 };
}

function demoQuests(save: SaveData): void {
  const today = localDay(new Date());
  const open = (value: number) => ({ value, claimed: false });
  bumpQuests(save, today, {});
  save.quests.daily = { d_play: { value: 1, claimed: true }, d_summon: open(25), d_merge: open(5), d_wave: open(14) };
  save.quests.weekly = { w_wave: open(40), w_forge: open(1), w_boss: open(3), w_chest: open(2) };
  save.quests.dailyPoints = 60;
}

function useSave() {
  const [save, setSave] = useState(initialSave);
  const ref = useRef(save);
  // false khi link test hoặc trình duyệt chặn lưu trữ: sửa tiếp trên bản trong bộ nhớ, không đọc lại.
  const persisted = useRef(!isReadOnlySession(SEARCH) && browserStore() !== null);
  const update = useCallback((change: (save: SaveData) => void) => {
    const next = persisted.current ? loadSave(browserStore()) : structuredClone(ref.current);
    change(next);
    persisted.current = writeSave(browserStore(), next, SEARCH);
    ref.current = next;
    setSave(next);
  }, []);
  return [save, update] as const;
}

export default function App() {
  const [save, update] = useSave();
  const [locale, setLocale] = useState<Locale | null>(null);
  const [screen, setScreen] = useState<Screen>('splash');
  const [battleEvent, setBattleEvent] = useState<EventId | undefined>(undefined);
  const [settings, setSettings] = useState(false);
  const [replay, setReplay] = useState(false);
  const [lobbyTab, setLobbyTab] = useState<'home' | 'cards' | 'shop'>(params.has('cardsDemo') || params.has('relicsDemo') ? 'cards' : SHOP_LINK ? 'shop' : 'home');

  const useLocale = useCallback(async (next: Locale) => {
    try {
      await loadLocale(next);
      setLocale(next);
    } catch {
      await loadLocale('en');
      setLocale('en');
    }
  }, []);

  useEffect(() => {
    void detectLocale(SEARCH, save.settings.languageOverride).then(useLocale);
    // Chỉ nhận diện một lần khi mở app; đổi tay đi qua chooseLanguage.
  }, []);

  async function chooseLanguage(next: Locale | null) {
    update((s) => { s.settings.languageOverride = next; });
    await useLocale(next ?? (await detectLocale(SEARCH, null)));
  }

  const leaveSplash = useCallback(() => {
    setScreen(params.has('intro') ? 'intro' : params.has('entry') ? 'entry'
      : ['mapDemo', 'mapTab', 'chestDemo', 'cardsDemo', 'loginDemo', 'questsDemo', 'chestOpenDemo', 'shopTab', 'vipDemo', 'passDemo', 'wardrobe', 'fxDemo', ...META_DEMOS].some((flag) => params.has(flag)) || save.seenIntro ? 'lobby' : 'entry');
  }, [save.seenIntro]);

  // App Android: Back cứng và vào nền / quay lại (web đã có visibilitychange trong audio/engine.ts).
  useEffect(() => {
    const off = [
      adapter.onBackButton(handleBack),
      adapter.onAppPause(() => setAudioHold('app', true)),
      adapter.onAppResume(() => setAudioHold('app', false)),
    ];
    return () => off.forEach((stop) => stop());
  }, []);

  // Link test trận vào thẳng sân, chỉ chờ nạp xong ngôn ngữ.
  useEffect(() => {
    if (locale && screen === 'splash' && BATTLE_LINK) setScreen('battle');
  }, [locale, screen]);

  // Một nơi duy nhất đẩy cài đặt âm thanh và cảnh hiện tại xuống tầng audio.
  const { sound, music, muted } = save.settings;
  const silent = muted || (!sound && !music);
  useEffect(() => {
    setSfxEnabled(sound && !muted);
    setChannel('bgm', music && !muted);
    setBgm(screen === 'battle' ? 'battle' : 'lobby', music && !muted);
  }, [screen, sound, music, muted]);

  const toggle = (key: 'sound' | 'music' | 'reducedMotion') => update((s) => {
    s.settings[key] = !s.settings[key];
    // Bật lại một kênh trong Cài đặt thì nút loa cũng hết tắt, kẻo bật mà vẫn câm.
    if (key !== 'reducedMotion' && s.settings[key]) s.settings.muted = false;
  });
  const toggleMute = () => update((s) => {
    const off = s.settings.muted || (!s.settings.sound && !s.settings.music);
    if (off && !s.settings.sound && !s.settings.music) s.settings.sound = s.settings.music = true;
    s.settings.muted = !off;
  });
  const finishIntro = () => {
    update((s) => { s.seenIntro = true; });
    setScreen('lobby');
  };

  // Các callback trận chỉ dựa vào `update` (ổn định) vì vòng lặp game giữ closure từ lần render đầu.
  const recordEvents = (events: SimEvent[], countMatch: boolean) => {
    const delta = questDelta(events, countMatch);
    const forged = !save.mythicForged && events.some((e) => e.type === 'forge_mythic' && e.side === 'player');
    const daily = dailyDelta(events, countMatch);
    if (Object.keys(delta).length || Object.keys(daily).length || forged) {
      update((s) => {
        bumpQuests(s, localDay(new Date()), delta);
        bumpDaily(s, localDay(new Date()), daily);
        if (forged) s.mythicForged = true;
      });
    }
  };
  const settle = (wave: number, won: boolean, rewards: MatchRewards, previous: Settlement | null) => {
    let next!: Settlement;
    update((s) => {
      s.bestWave = Math.max(s.bestWave, wave);
      if (won) s.totalClears += 1;
      const boosted = boostRewards(rewards, perksOf(s, localDay(new Date())).coinBonus);
      // Sau hồi sinh chỉ cộng phần chênh thêm (Ống Tiết Kiệm, Chuỗi Thắng, Vé Mùa).
      settleExtras(s, { wave, won }, previous ? s.lastMatchSummary : null);
      endTrial(s);
      next = settleMatch(s, boosted, previous);
      // Hồi sinh rồi kết toán lại thì chỉ cộng phần Xu chênh thêm.
      bumpDaily(s, localDay(new Date()), { coins: boosted.baseCoins + boosted.bonusCoins - (previous ? s.lastMatchSummary?.coins ?? 0 : 0) });
      s.lastMatchSummary = { wave, won, coins: boosted.baseCoins + boosted.bonusCoins, stars: boosted.stars };
    });
    return next;
  };
  const triple = (held: Settlement) => {
    const next = { ...held };
    update((s) => { tripleCoins(s, next); });
    return next;
  };

  /** Đặc quyền của trận, cộng tốc độ đang mượn từ Tăng Tốc Phiên. */
  const withBoost = (s: SaveData, today: string) => {
    const perks = perksOf(s, today);
    return { ...perks, speeds: boostedSpeeds(s, perks.speeds, Date.now()) };
  };
  /** null = chưa nối cửa hàng. */
  const restore = async () => {
    if (!adapter.isBillingAvailable()) return null;
    const skus = await adapter.restorePurchases();
    let restored = 0;
    update((s) => { restored = applyRestore(adapter, s, skus); });
    return restored;
  };

  const kit = (fresh: boolean) => {
    const today = localDay(new Date());
    let next!: MatchKit;
    const read = (s: SaveData) => {
      if (fresh) endTrial(s);
      next = {
        loadout: activeLoadout(s, today), perks: withBoost(s, today), insurance: insuranceLeft(s, today),
        relics: [...s.equippedRelics], relicLevels: { ...s.relicLevels },
      };
    };
    // Lần đầu chỉ đọc (đang trong lúc dựng màn trận); trận mới thì ghi save.
    if (fresh) update(read);
    else read(save);
    return next;
  };

  setMythicLook(activeLoadout(save, localDay(new Date())).mythic);
  if (params.has('artGallery') && locale) return <Suspense><ArtGallery /></Suspense>;

  const shellClass = `shell${save.settings.reducedMotion ? ' reduced' : ''}`;
  // Một Provider duy nhất ở cùng vị trí cây cho mọi màn.
  const withFx = (content: React.ReactNode) => (
    <RewardFxProvider reducedMotion={save.settings.reducedMotion}>{content}</RewardFxProvider>
  );
  if (screen === 'splash' || !locale) {
    return withFx(<div className={shellClass}><div className="stage wide"><SplashScreen dice={activeLoadout(save, localDay(new Date())).dice} hold={params.has('splash')} ready={locale !== null} reducedMotion={save.settings.reducedMotion} onDone={leaveSplash} /></div></div>);
  }

  if (screen === 'battle') {
    return withFx(
      <div className={save.settings.reducedMotion ? 'reduced' : 'battle-root'}>
        <BattleScreen settings={save.settings} cardLevels={save.cardLevels}
          onSpeed={(speed) => update((s) => { s.settings.speed = speed; })} onToggle={toggle} silent={silent} onMute={toggleMute}
          onEvents={recordEvents} onSettle={settle} event={battleEvent}
          onEventGoals={(event, wave) => {
            let got = null as ReturnType<typeof claimEventGoals>;
            update((s) => { got = claimEventGoals(s, localDay(new Date()), event, wave); });
            return got;
          }} onTriple={triple} onKit={kit} aiProfile={save.selectedAiProfile} seenCoopTip={save.seenCoopTip}
          onCoopTipSeen={() => update((s) => { s.seenCoopTip = true; })} onInsurance={() => update((s) => spendInsurance(s, localDay(new Date())))}
          onExit={(wave, tab) => {
            update((s) => { s.bestWave = Math.max(s.bestWave, wave); endTrial(s); });
            setLobbyTab(tab ?? 'home');
            setScreen('lobby');
          }} />
      </div>
    );
  }

  return withFx(
    <div className={shellClass}>
      <StarSky />
      <div className={`stage${screen === 'entry' ? ' wide' : ''}${screen === 'lobby' ? ' desk-lobby' : ''}`}>
        {screen === 'entry' && (
          <EntryGate locale={locale} override={save.settings.languageOverride} soundOn={!silent} onSound={toggleMute}
            onLanguage={chooseLanguage} onPlay={() => setScreen(save.seenIntro ? 'lobby' : 'intro')} />
        )}
        {screen === 'intro' && <IntroCutscene onDone={finishIntro} />}
        {screen === 'lobby' && (
          <>
            <LobbyScreen save={save} update={update} mapOpen={MAP_LINK} mapView={params.get('mapTab') === 'bosses' ? 'bosses' : 'orbit'} initialTab={lobbyTab}
              initialPopup={params.has('loginDemo') ? 'days' : params.has('questsDemo') ? 'quests' : DEMO_POPUP}
              initialOpening={params.has('chestOpenDemo') ? 'royal' : undefined} initialRelics={params.has('relicsDemo')}
              fxDemo={FX_DEMO} initialSection={SHOP_LINK ?? 'featured'} initialPass={params.has('passDemo')} initialWardrobe={WARDROBE_LINK}
              muteButton={<MuteButton className="mute oct-btn" silent={silent} onToggle={toggleMute} />}
              onSettings={() => setSettings(true)} onSortie={(withEvent) => { setBattleEvent(withEvent ? themeFor(localDay(new Date())).battle : undefined); setScreen('battle'); }} />
            {settings && (
              <SettingsModal settings={save.settings} locale={locale} onToggle={toggle} onLanguage={chooseLanguage}
                onReplay={() => { setSettings(false); setReplay(true); }} onClose={() => setSettings(false)}
                onRestore={adapter.capabilities.iap ? restore : undefined} />
            )}
            {replay && <div className="overlay"><IntroCutscene onDone={() => setReplay(false)} /></div>}
          </>
        )}
      </div>
    </div>
  );
}
