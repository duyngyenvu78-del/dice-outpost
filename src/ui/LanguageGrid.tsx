import { LOCALES, LOCALE_INFO, t, type Locale } from '../i18n/index.ts';

export function LanguageGrid({ locale, override, onPick }: { locale: Locale; override: string | null; onPick: (next: Locale | null) => void }) {
  return (
    <div className="lang-grid" role="group" aria-label={t('common.language')}>
      <button className={`btn auto${override ? '' : ' on'}`} onClick={() => onPick(null)}>{t('settings.auto')}</button>
      {LOCALES.map((l) => (
        <button key={l} lang={l} className={`btn${l === locale ? ' on' : ''}`} onClick={() => onPick(l)}>{LOCALE_INFO[l].label}</button>
      ))}
    </div>
  );
}
