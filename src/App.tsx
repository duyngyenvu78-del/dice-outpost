// Điều hướng 1 chiều: Splash → (lần đầu: Bìa → Mở đầu) → Sảnh ⇄ Trận. Không có đường quay ra bìa.
import { useCallback, useEffect, useRef, useState } from 'react';
import { detectLocale } from './i18n/detect.ts';
import { loadLocale, type Locale } from './i18n/index.ts';
import { awardChest } from './meta/chests.ts';
import { BattleScreen, EntryGate, IntroCutscene, LobbyScreen, SplashScreen } from './screens/index.ts';
import { browserStore, isReadOnlySession, loadSave, writeSave, type SaveData } from './storage.ts';
import { SettingsModal } from './ui/SettingsModal.tsx';

const SEARCH = window.location.search;
const params = new URLSearchParams(SEARCH);
const BATTLE_LINK = ['demoBoard', 'wave', 'debug', 'play', 'seed'].some((flag) => params.has(flag));

type Screen = 'splash' | 'entry' | 'intro' | 'lobby' | 'battle';

/** Save đầu phiên, kèm dữ liệu giả cho link test (không bao giờ được ghi lại). */
function initialSave(): SaveData {
  const save = loadSave(browserStore());
  const now = Date.now();
  if (params.has('mapDemo')) save.bestWave = Math.max(save.bestWave, 23);
  if (params.has('chestDemo')) {
    save.chests = [{ tier: 'stone', state: 'ready', unlockAt: 0 }, { tier: 'jade', state: 'unlocking', unlockAt: now + (42 * 60 + 18) * 1000 }, null];
  }
  return save;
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
      : params.has('mapDemo') || params.has('chestDemo') || save.seenIntro ? 'lobby' : 'entry');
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

  const shellClass = `shell${save.settings.reducedMotion ? ' reduced' : ''}`;
  if (screen === 'splash' || !locale) {
    return <div className={shellClass}><div className="stage"><SplashScreen ready={locale !== null} reducedMotion={save.settings.reducedMotion} onDone={leaveSplash} /></div></div>;
  }

  if (screen === 'battle') {
    return (
      <div className={save.settings.reducedMotion ? 'reduced' : 'battle-root'}>
        <BattleScreen speed={save.settings.speed} reducedMotion={save.settings.reducedMotion}
          onSpeed={(speed) => update((s) => { s.settings.speed = speed; })}
          onMatchEnd={(wave, won, first) => update((s) => {
            s.bestWave = Math.max(s.bestWave, wave);
            if (won) s.totalClears += 1;
            if (first) awardChest(s, wave, won);
          })}
          onExit={(wave) => { update((s) => { s.bestWave = Math.max(s.bestWave, wave); }); setScreen('lobby'); }} />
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
            <LobbyScreen save={save} update={update} mapOpen={params.has('mapDemo')} onSettings={() => setSettings(true)} onSortie={() => setScreen('battle')} />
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
