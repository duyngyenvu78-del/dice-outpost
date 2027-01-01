// Chọn tốc độ ×1/×2/×3; mức chưa mở bấm vào thì gợi ý đúng gói mở khóa.
import { adapter } from '../adapters/platform.ts';
import { useState } from 'react';
import { t } from '../i18n/index.ts';
import { GameIcon } from './Icon.tsx';

interface Props {
  speed: 1 | 2 | 3;
  allowed: readonly (1 | 2 | 3)[];
  onSpeed: (speed: 1 | 2 | 3) => void;
}

export function SpeedPicker({ speed, allowed, onSpeed }: Props) {
  const [locked, setLocked] = useState<2 | 3 | null>(null);
  return (
    <div className="speeds" role="group" aria-label={t('battle.speed')}>
      {([1, 2, 3] as const).map((v) => {
        const open = allowed.includes(v);
        return (
          <button key={v} data-speed={v} className={`btn${speed === v ? ' on' : ''}${open ? '' : ' shut'}`} aria-pressed={speed === v}
            onClick={() => { if (open) { setLocked(null); onSpeed(v); } else setLocked(v as 2 | 3); }}>
            ×{v}{!open && <GameIcon name="lock" size={14} />}
          </button>
        );
      })}
      {locked && <p className="speed-hint" role="status">{t(!adapter.capabilities.iap ? 'speed.needBoost' : locked === 2 ? 'speed.need2' : 'speed.need3')}</p>}
    </div>
  );
}
