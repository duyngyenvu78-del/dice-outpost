// Bìa Key-Art: chỉ hiện ở lần mở đầu tiên (hoặc link ?entry=1). Không có đường quay lại.
import { useRef, useState } from 'react';
import { BigDie } from '../art/BigDie.tsx';
import { EntryGateArt } from '../art/EntryGateArt.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { LOCALE_INFO, t, type Locale } from '../i18n/index.ts';
import { CtaButton } from '../ui/CtaButton.tsx';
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

export const Crown = () => (
  <svg className="crown-mark" viewBox="0 0 80 40" aria-hidden>
    <path d="M10 34L5 9l18 11L40 3l17 17 18-11-5 25z" fill="#f4c753" stroke="#5a3d0c" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M12 34h56v5H12z" fill="#fff0bd" stroke="#5a3d0c" strokeWidth="2" />
    <path d="M40 17l7 9-7 9-7-9z" fill="#22d3ee" stroke="#5a3d0c" strokeWidth="2" />
    <circle cx="5" cy="8" r="3.5" fill="#e84a5f" /><circle cx="75" cy="8" r="3.5" fill="#e84a5f" /><circle cx="40" cy="3.5" r="3" fill="#fff0bd" />
  </svg>
);

export function EntryGate({ locale, override, soundOn, onSound, onLanguage, onPlay }: Props) {
  const [picking, setPicking] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const title = t('app.title');
  return (
    <div className="entry">
      <EntryGateArt stage={stage} label={t('lobby.mascot')} />
      <div className="badges">
        <button className="oct-btn" onClick={onSound} aria-label={t('common.sound')} aria-pressed={soundOn}><GameIcon name={soundOn ? 'sound' : 'mute'} size={24} /></button>
        <button className="oct-btn" onClick={() => setPicking(true)} aria-label={t('common.language')}>{LOCALE_INFO[locale].badge}</button>
      </div>
      <header className="logo">
        <div className="crest-top"><BigDie size={26} className="tilt-l" /><Crown /><BigDie size={26} className="tilt-r" /></div>
        <h1 className="crest-plate"><FitText text={title} /></h1>
        {t('app.subtitle') !== title && <p className="crest-band">{t('app.subtitle')}</p>}
      </header>
      <div className="eg-stage" ref={stage} />
      <footer className="eg-foot">
        <p className="tagline">{t('entry.tagline')}</p>
        <ul className="pills">
          {(['entry.pill1', 'entry.pill2', 'entry.pill3'] as const).map((key) => <li key={key}><FitText text={t(key)} /></li>)}
        </ul>
        <div className="cta-wrap"><CtaButton className="play" onClick={onPlay}><FitText text={t('entry.play')} /></CtaButton></div>
      </footer>
      {picking && (
        <Dialog title={t('common.language')} onClose={() => setPicking(false)}>
          <div className="felt"><LanguageGrid locale={locale} override={override} onPick={(next) => { onLanguage(next); setPicking(false); }} /></div>
        </Dialog>
      )}
    </div>
  );
}
