// Bìa Key-Art: chỉ hiện ở lần mở đầu tiên (hoặc link ?entry=1). Không có đường quay lại.
import { useState } from 'react';
import { Scene } from '../art/Scene.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { LOCALE_INFO, t, type Locale } from '../i18n/index.ts';
import { Dialog } from '../ui/Dialog.tsx';
import { FitText } from '../ui/FitText.tsx';
import { LanguageGrid } from '../ui/LanguageGrid.tsx';

interface Props {
  locale: Locale;
  override: string | null;
  soundOn: boolean;
  onSound: () => void;
  onLanguage: (next: Locale | null) => void;
  onPlay: () => void;
}

export function EntryGate({ locale, override, soundOn, onSound, onLanguage, onPlay }: Props) {
  const [picking, setPicking] = useState(false);
  const title = t('app.title');
  return (
    <div className="entry">
      <div className="badges">
        <button className="badge-btn" onClick={onSound} aria-label={t('common.sound')} aria-pressed={soundOn}><GameIcon name={soundOn ? 'sound' : 'mute'} size={26} /></button>
        <button className="badge-btn" onClick={() => setPicking(true)} aria-label={t('common.language')}>{LOCALE_INFO[locale].badge}</button>
      </div>
      <header className="logo">
        <h1 className="ribbon"><FitText text={title} /></h1>
        {t('app.subtitle') !== title && <p className="plate">{t('app.subtitle')}</p>}
      </header>
      <div className="keyart"><Scene poster mascotLabel={t('lobby.mascot')} /></div>
      <footer className="scrim">
        <p className="tagline"><FitText text={t('entry.tagline')} /></p>
        <ul className="pills">
          {(['entry.pill1', 'entry.pill2', 'entry.pill3'] as const).map((key) => <li key={key}><FitText text={t(key)} /></li>)}
        </ul>
        <button className="btn play" onClick={onPlay}><FitText text={t('entry.play')} /></button>
      </footer>
      {picking && (
        <Dialog title={t('common.language')} onClose={() => setPicking(false)}>
          <div className="felt"><LanguageGrid locale={locale} override={override} onPick={(next) => { onLanguage(next); setPicking(false); }} /></div>
        </Dialog>
      )}
    </div>
  );
}
