import { t, type Locale } from '../i18n/index.ts';
import { APP_VERSION, type Settings } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { LanguageGrid } from './LanguageGrid.tsx';

interface Props {
  settings: Settings;
  locale: Locale;
  onToggle: (key: 'sound' | 'music' | 'reducedMotion') => void;
  onLanguage: (next: Locale | null) => void;
  onReplay: () => void;
  onClose: () => void;
}

const SWITCHES = [['sound', 'settings.sound'], ['music', 'settings.music'], ['reducedMotion', 'settings.motion']] as const;

export function SettingsModal({ settings, locale, onToggle, onLanguage, onReplay, onClose }: Props) {
  return (
    <Dialog title={t('settings.title')} onClose={onClose} className="settings">
      <div className="felt switches">
        {SWITCHES.map(([key, label]) => (
          <button key={key} role="switch" aria-checked={settings[key]} className="switch" onClick={() => onToggle(key)}>
            <span>{t(label)}</span><i />
          </button>
        ))}
      </div>
      <h3>{t('common.language')}</h3>
      <div className="felt">
        <LanguageGrid locale={locale} override={settings.languageOverride} onPick={onLanguage} />
      </div>
      <button className="btn teal wide" onClick={onReplay}>{t('settings.replay')}</button>
      <footer className="version">v{APP_VERSION}</footer>
    </Dialog>
  );
}
