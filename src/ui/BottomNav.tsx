// Thanh men sapphire phẳng 5 tab; tab đang chọn đội huy hiệu khiên vát góc nhô nhẹ.
import { GameIcon } from '../components/Icon.tsx';
import { t } from '../i18n/index.ts';
import type { IconName } from '../render/icons.ts';
import { FitText } from './FitText.tsx';

export type Tab = 'shop' | 'cards' | 'home' | 'forge' | 'codex';
const Tower = () => (
  <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
    <g fill="#f8f4eb" stroke="#0b152a" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M8 29V13h16v16z" /><path d="M5 14V6h5v3h3.500V6h5v3H22V6h5v8z" />
    </g>
    <path d="M13 29v-7a3 3 0 016 0v7z" fill="#17c48d" stroke="#0b152a" strokeWidth="1.6" />
    <path d="M16 1l3 3-3 3-3-3z" fill="#f4c753" />
  </svg>
);

const TABS: [Tab, IconName | null][] = [['shop', 'shop'], ['cards', 'cards'], ['home', null], ['forge', 'anvil'], ['codex', 'book']];

/** `top`: PC đặt dải tab giữa Top Header thay cho thanh đáy. */
export function BottomNav({ tab, dots = [], top = false, onTab }: { tab: Tab; dots?: Tab[]; top?: boolean; onTab: (tab: Tab) => void }) {
  return (
    <nav className={top ? 'topnav' : 'bottomnav'}>
      {TABS.map(([id, icon]) => (
        <button key={id} className={`tab${id === 'home' ? ' home' : ''}${id === tab ? ' on' : ''}`} aria-current={id === tab ? 'page' : undefined} onClick={() => onTab(id)}>
          <span className="emblem">{icon ? <GameIcon name={icon} size={28} /> : <Tower />}</span>
          <FitText text={t(`nav.${id}`)} />
          {dots.includes(id) && <i className="dot" />}
        </button>
      ))}
    </nav>
  );
}
