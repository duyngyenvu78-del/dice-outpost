// 5 tab; tab giữa Trạm Gác là huy hiệu nhô cao, luôn giữ màu cam–ngà.
import { BigDie } from '../art/BigDie.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { t } from '../i18n/index.ts';
import type { IconName } from '../render/icons.ts';
import { FitText } from './FitText.tsx';

export type Tab = 'shop' | 'cards' | 'home' | 'forge' | 'codex';
const TABS: [Tab, IconName | null][] = [['shop', 'shop'], ['cards', 'cards'], ['home', null], ['forge', 'anvil'], ['codex', 'book']];

export function BottomNav({ tab, dots = [], onTab }: { tab: Tab; dots?: Tab[]; onTab: (tab: Tab) => void }) {
  return (
    <nav className="bottomnav">
      {TABS.map(([id, icon]) => (
        <button key={id} className={`tab${id === 'home' ? ' home' : ''}${id === tab ? ' on' : ''}`} aria-current={id === tab ? 'page' : undefined} onClick={() => onTab(id)}>
          {icon ? <GameIcon name={icon} size={30} /> : <span className="crest"><BigDie size={42} /></span>}
          <FitText text={t(`nav.${id}`)} />
          {dots.includes(id) && <i className="dot" />}
        </button>
      ))}
    </nav>
  );
}
