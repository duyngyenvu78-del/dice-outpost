// Điều hướng 1 chiều: Splash → (lần đầu: Bìa → Mở đầu) → Sảnh ⇄ Trận. Không có đường quay ra bìa.
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { detectLocale } from './i18n/detect.ts';
import { loadLocale, type Locale } from './i18n/index.ts';
import { bumpQuests, questDelta, settleMatch, tripleCoins, type MatchRewards, type Settlement } from './game/meta.ts';
import type { SimEvent } from './game/types.ts';
import { localDay } from './meta/progress.ts';
import {
  BUNDLES, SKINS, activeLoadout, addDays, addPassXp, boostRewards, endTrial, equipCombo, getProduct, insuranceLeft, matchPassXp, perksOf, spendInsurance,
} from './game/shop.ts';
import type { MatchKit } from './screens/BattleScreen.tsx';
import { BattleScreen, EntryGate, IntroCutscene, LobbyScreen, SplashScreen } from './screens/index.ts';
import { browserStore, isReadOnlySession, loadSave, writeSave, type SaveData } from './storage.ts';
import { setMythicLook } from './render/unitArt.ts';
import { SettingsModal } from './ui/SettingsModal.tsx';
import { SHOP_TABS, } from './screens/tabs/ShopTab.tsx';
import { WARDROBE_TABS, type WardrobeTab } from './ui/WardrobeModal.tsx';

const SEARCH = window.location.search;
const params = new URLSearchParams(SEARCH);
const SHOP_LINK = SHOP_TABS.find((s) => s === params.get('shopTab')) ?? (params.has('vipDemo') || params.has('passDemo') ? 'perks' : null);
const WARDROBE_LINK: WardrobeTab | null = params.has('wardrobe')
  ? WARDROBE_TABS.find((w) => w === params.get('tab')) ?? 'combo' : null;
const BATTLE_LINK = ['demoBoard', 'wave', 'debug', 'play', 'seed', 'winDemo', 'loseDemo', 'pauseDemo'].some((flag) => params.has(flag));

// Phòng trưng bày chỉ tải khi mở ?artGallery=1.
const ArtGallery = lazy(() => import('./screens/ArtGallery.tsx'));

type Screen = 'splash' | 'entry' | 'intro' | 'lobby' | 'battle';

/** Save đầu phiên, kèm dữ liệu giả cho link test (không bao giờ được ghi lại). */
function initialSave(): SaveData {
  const save = loadSave(browserStore());
  const now = Date.now();
  if (params.has('mapDemo')) save.bestWave = Math.max(save.bestWave, 23);
  if (params.has('chestDemo')) {
    save.chests = [{ tier: 'stone', state: 'ready', unlockAt: 0 }, { tier: 'jade', state: 'unlocking', unlockAt: now + (42 * 60 + 18) * 1000 }, null];
  }
  if (params.has('cardsDemo')) demoCards(save);
  if (params.has('loginDemo')) save.loginStreak = { day: 2, lastClaimDate: '2000-01-01', cycle: 0 };
  if (params.has('questsDemo')) demoQuests(save);
  const opening = params.get('chestOpenDemo');
  if (opening !== null) {
    const tier = opening === 'stone' || opening === 'jade' ? opening : 'royal';
    save.chests = [{ tier, state: 'ready', unlockAt: 0 }, null, null];
    save.cardShards = { chronos_owl: 2, sun_dialer: 4, frost_prism: 6 };
  }
  demoShop(save);
  // Kho đầy để xem nhãn "Kho đầy 3/3".
  if (params.get('winDemo') === 'full') save.chests = save.chests.map(() => ({ tier: 'stone', state: 'locked', unlockAt: 0 }));
  else if (params.has('winDemo') || params.has('loseDemo')) save.chests = [null, null, null];
  return save;
}

/** Dữ liệu giả cho link test Cửa Hàng / Tủ Đồ (chỉ trong bộ nhớ). */
function demoShop(save: SaveData): void {
  const today = localDay(new Date());
  if (params.has('vipDemo')) {
    Object.assign(save, { gems: 2000, coins: 5000, goldenKeys: 5, perkPoints: 1250, monthlyUntil: addDays(today, 22) });
    save.purchases = [...new Set([...save.purchases, getProduct('no_ads_vip')!.sku])];
  }
  if (params.has('passDemo')) {
    Object.assign(save, { passXp: 1250, passClaimed: ['f1', 'g1', 'f2'] });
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
  const [settings, setSettings] = useState(false);
  const [replay, setReplay] = useState(false);
  const [lobbyTab, setLobbyTab] = useState<'home' | 'cards' | 'shop'>(params.has('cardsDemo') ? 'cards' : SHOP_LINK ? 'shop' : 'home');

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
      : ['mapDemo', 'chestDemo', 'cardsDemo', 'loginDemo', 'questsDemo', 'chestOpenDemo', 'shopTab', 'vipDemo', 'passDemo', 'wardrobe'].some((flag) => params.has(flag)) || save.seenIntro ? 'lobby' : 'entry');
  }, [save.seenIntro]);

  // Link test trận vào thẳng sân, chỉ chờ nạp xong ngôn ngữ.
  useEffect(() => {
    if (locale && screen === 'splash' && BATTLE_LINK) setScreen('battle');
  }, [locale, screen]);

  const toggle = (key: 'sound' | 'music' | 'reducedMotion') => update((s) => { s.settings[key] = !s.settings[key]; });
  const finishIntro = () => {
    update((s) => { s.seenIntro = true; });
    setScreen('lobby');
  };

  // Các callback trận chỉ dựa vào `update` (ổn định) vì vòng lặp game giữ closure từ lần render đầu.
  const recordEvents = (events: SimEvent[], countMatch: boolean) => {
    const delta = questDelta(events, countMatch);
    if (Object.keys(delta).length) update((s) => bumpQuests(s, localDay(new Date()), delta));
  };
  const settle = (wave: number, won: boolean, rewards: MatchRewards, previous: Settlement | null) => {
    let next!: Settlement;
    update((s) => {
      s.bestWave = Math.max(s.bestWave, wave);
      if (won) s.totalClears += 1;
      const boosted = boostRewards(rewards, perksOf(s, localDay(new Date())).coinBonus);
      // Sau hồi sinh chỉ cộng phần điểm Vé Mùa chênh thêm.
      addPassXp(s, Math.max(0, matchPassXp(wave, won) - (previous ? matchPassXp(s.lastMatchSummary!.wave, s.lastMatchSummary!.won) : 0)));
      endTrial(s);
      next = settleMatch(s, boosted, previous);
      s.lastMatchSummary = { wave, won, coins: boosted.baseCoins + boosted.bonusCoins, stars: boosted.stars };
    });
    return next;
  };
  const triple = (held: Settlement) => {
    const next = { ...held };
    update((s) => { tripleCoins(s, next); });
    return next;
  };

  const kit = (fresh: boolean) => {
    const today = localDay(new Date());
    let next!: MatchKit;
    const read = (s: SaveData) => {
      if (fresh) endTrial(s);
      next = { loadout: activeLoadout(s, today), perks: perksOf(s, today), insurance: insuranceLeft(s, today) };
    };
    // Lần đầu chỉ đọc (đang trong lúc dựng màn trận); trận mới thì ghi save.
    if (fresh) update(read);
    else read(save);
    return next;
  };

  setMythicLook(activeLoadout(save, localDay(new Date())).mythic);
  if (params.has('artGallery') && locale) return <Suspense><ArtGallery /></Suspense>;

  const shellClass = `shell${save.settings.reducedMotion ? ' reduced' : ''}`;
  if (screen === 'splash' || !locale) {
    return <div className={shellClass}><div className="stage"><SplashScreen ready={locale !== null} reducedMotion={save.settings.reducedMotion} onDone={leaveSplash} /></div></div>;
  }

  if (screen === 'battle') {
    return (
      <div className={save.settings.reducedMotion ? 'reduced' : 'battle-root'}>
        <BattleScreen settings={save.settings} cardLevels={save.cardLevels}
          onSpeed={(speed) => update((s) => { s.settings.speed = speed; })} onToggle={toggle}
          onEvents={recordEvents} onSettle={settle} onTriple={triple} onKit={kit} onInsurance={() => update((s) => spendInsurance(s, localDay(new Date())))}
          onExit={(wave, tab) => {
            update((s) => { s.bestWave = Math.max(s.bestWave, wave); endTrial(s); });
            setLobbyTab(tab ?? 'home');
            setScreen('lobby');
          }} />
      </div>
    );
  }

  return (
    <div className={shellClass}>
      <div className="stage">
        {screen === 'entry' && (
          <EntryGate locale={locale} override={save.settings.languageOverride} soundOn={save.settings.sound}
            onSound={() => update((s) => { const on = !s.settings.sound; s.settings.sound = on; s.settings.music = on; })}
            onLanguage={chooseLanguage} onPlay={() => setScreen(save.seenIntro ? 'lobby' : 'intro')} />
        )}
        {screen === 'intro' && <IntroCutscene onDone={finishIntro} />}
        {screen === 'lobby' && (
          <>
            <LobbyScreen save={save} update={update} mapOpen={params.has('mapDemo')} initialTab={lobbyTab}
              initialPopup={params.has('loginDemo') ? 'days' : params.has('questsDemo') ? 'quests' : null}
              initialOpening={params.has('chestOpenDemo') ? 0 : undefined}
              initialSection={SHOP_LINK ?? 'deals'} initialPass={params.has('passDemo')} initialWardrobe={WARDROBE_LINK}
              onSettings={() => setSettings(true)} onSortie={() => setScreen('battle')} />
            {settings && (
              <SettingsModal settings={save.settings} locale={locale} onToggle={toggle} onLanguage={chooseLanguage}
                onReplay={() => { setSettings(false); setReplay(true); }} onClose={() => setSettings(false)} />
            )}
            {replay && <div className="overlay"><IntroCutscene onDone={() => setReplay(false)} /></div>}
          </>
        )}
      </div>
    </div>
  );
}
