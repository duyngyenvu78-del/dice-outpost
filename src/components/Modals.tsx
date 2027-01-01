// Ngăn kéo và các modal tạm dừng / thắng / thua.
import type { ReactNode } from 'react';
import type { SimState } from '../game/types.ts';
import { t } from '../i18n/index.ts';
import { GameIcon } from './Icon.tsx';

export function Sheet({ title, onClose, tabs, children }: { title: string; onClose: () => void; tabs?: ReactNode; children: ReactNode }) {
  return (
    <div className="veil sheet-veil" onClick={onClose}>
      <section className="sheet frame" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          {tabs ?? <h2>{title}</h2>}
          <button className="close" onClick={onClose} aria-label={t('common.close')}>✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </section>
    </div>
  );
}

interface PauseProps {
  speed: 1 | 2 | 3;
  onResume: () => void;
  onRestart: () => void;
  onSpeed: (speed: 1 | 2 | 3) => void;
  onExit: () => void;
}

export function PauseModal({ speed, onResume, onRestart, onSpeed, onExit }: PauseProps) {
  return (
    <div className="veil">
      <section className="modal frame" role="dialog" aria-label={t('battle.pause')}>
        <h2>{t('battle.paused')}</h2>
        <div className="speeds">
          {([1, 2, 3] as const).map((v) => (
            <button key={v} className={`btn${speed === v ? ' on' : ''}`} onClick={() => onSpeed(v)}>×{v}</button>
          ))}
        </div>
        <button className="btn wide teal" onClick={onResume}><GameIcon name="play" />{t('battle.resume')}</button>
        <button className="btn wide" onClick={onRestart}><GameIcon name="die" />{t('battle.restart')}</button>
        <button className="btn wide" onClick={onExit}><GameIcon name="compass" />{t('battle.exit')}</button>
        <p className="hint">{t('battle.pauseHint')}</p>
      </section>
    </div>
  );
}

export function ResultModal({ state, canRevive, onRevive, onRestart, onExit }: { state: SimState; canRevive: boolean; onRevive: () => void; onRestart: () => void; onExit: () => void }) {
  const won = state.status === 'won';
  const me = state.sides.player;
  const rows = [
    { icon: 'trophy' as const, label: t('battle.statWave'), value: `${state.wave}/50` },
    { icon: 'anvil' as const, label: t('battle.statForged'), value: me.stats.forged },
    { icon: 'up' as const, label: t('battle.statMerges'), value: me.stats.merges },
    { icon: 'coin' as const, label: t('battle.statCoins'), value: me.coins },
    { icon: 'stone' as const, label: t('battle.statStones'), value: me.stones },
  ];
  return (
    <div className="veil">
      <section className={`modal frame ${won ? 'win' : 'lose'}`} role="dialog" aria-label={t(won ? 'battle.win' : 'battle.lose')}>
        <div className="crest"><GameIcon name={won ? 'trophy' : 'broken'} size={76} /></div>
        <h2>{t(won ? 'battle.win' : 'battle.lose')}</h2>
        <p>{t(won ? 'battle.winText' : state.loseReason === 'overrun' ? 'battle.overrun' : 'battle.timeout')}</p>
        <div className="tray">
          {rows.map((row) => (
            <div key={row.label}><GameIcon name={row.icon} size={28} /><span>{row.label}</span><b>{row.value}</b></div>
          ))}
        </div>
        {!won && canRevive && (
          <button className="btn wide gold" onClick={onRevive}><GameIcon name="stone" />{t('battle.revive')}<small>{t('battle.adTest')}</small></button>
        )}
        <button className="btn wide teal" onClick={onRestart}><GameIcon name="die" />{t('battle.restart')}</button>
        <button className="btn wide" onClick={onExit}><GameIcon name="compass" />{t('battle.exit')}</button>
      </section>
    </div>
  );
}
