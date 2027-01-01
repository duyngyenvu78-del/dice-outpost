// Ngăn kéo và các modal tạm dừng / thắng / thua.
import type { ReactNode } from 'react';
import type { SimState } from '../game/types.ts';
import { GameIcon } from './Icon.tsx';

export function Sheet({ title, onClose, tabs, children }: { title: string; onClose: () => void; tabs?: ReactNode; children: ReactNode }) {
  return (
    <div className="veil sheet-veil" onClick={onClose}>
      <section className="sheet frame" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          {tabs ?? <h2>{title}</h2>}
          <button className="close" onClick={onClose} aria-label="Đóng">✕</button>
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
}

export function PauseModal({ speed, onResume, onRestart, onSpeed }: PauseProps) {
  return (
    <div className="veil">
      <section className="modal frame" role="dialog" aria-label="Tạm dừng">
        <h2>TẠM DỪNG</h2>
        <div className="speeds">
          {([1, 2, 3] as const).map((v) => (
            <button key={v} className={`btn${speed === v ? ' on' : ''}`} onClick={() => onSpeed(v)}>×{v}</button>
          ))}
        </div>
        <button className="btn wide teal" onClick={onResume}><GameIcon name="play" />Tiếp tục</button>
        <button className="btn wide" onClick={onRestart}><GameIcon name="die" />Chơi lại</button>
        <p className="hint">Gom đủ 3 quân giống nhau để Hợp Nhất. Giữ nguyên liệu để rèn Thần Thoại, và đừng để quái chạm 100!</p>
      </section>
    </div>
  );
}

export function ResultModal({ state, canRevive, onRevive, onRestart }: { state: SimState; canRevive: boolean; onRevive: () => void; onRestart: () => void }) {
  const won = state.status === 'won';
  const me = state.sides.player;
  const rows = [
    { icon: 'trophy' as const, label: 'Wave đạt được', value: `${state.wave}/50` },
    { icon: 'anvil' as const, label: 'Thần Thoại đã rèn', value: me.stats.forged },
    { icon: 'up' as const, label: 'Số lần hợp nhất', value: me.stats.merges },
    { icon: 'coin' as const, label: 'Xu còn lại', value: me.coins },
    { icon: 'stone' as const, label: 'Đá Phép còn lại', value: me.stones },
  ];
  return (
    <div className="veil">
      <section className={`modal frame ${won ? 'win' : 'lose'}`} role="dialog" aria-label={won ? 'Chiến thắng' : 'Thất thủ'}>
        <div className="crest"><GameIcon name={won ? 'trophy' : 'broken'} size={76} /></div>
        <h2>{won ? 'CHIẾN THẮNG' : 'THẤT THỦ'}</h2>
        <p>{won ? 'Tiền đồn đứng vững qua 50 đợt quái!' : state.loseReason === 'overrun' ? 'Quái tràn quá 100, đường bị vỡ.' : 'Hết giờ, Boss vẫn còn đứng.'}</p>
        <div className="tray">
          {rows.map((row) => (
            <div key={row.label}><GameIcon name={row.icon} size={28} /><span>{row.label}</span><b>{row.value}</b></div>
          ))}
        </div>
        {!won && canRevive && (
          <button className="btn wide gold" onClick={onRevive}><GameIcon name="stone" />ĐẨY LÙI &amp; ĐÓNG BĂNG<small>Xem quảng cáo thử</small></button>
        )}
        <button className="btn wide teal" onClick={onRestart}><GameIcon name="die" />Chơi lại</button>
      </section>
    </div>
  );
}
