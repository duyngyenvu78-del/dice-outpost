// Phần thưởng dùng chung: mọi +Xu / +Đá / +Mảnh / +Rương đều đi kèm icon 3 lớp.
import { useEffect, useRef, useState } from 'react';
import { Chest } from '../art/Chest.tsx';
import { GameIcon, UnitIcon } from '../components/Icon.tsx';
import type { ChestTier, RewardBundle } from '../game/meta.ts';
import { getUnit } from '../game/units.ts';
import { t, type MessageKey } from '../i18n/index.ts';

export const unitName = (id: string): string => t(`unit.${id}.name` as MessageKey);

/** Mảnh thẻ: sprite đơn vị trong khung bậc hiếm, góc gắn mảnh vỡ. */
export function ShardIcon({ id, size = 40 }: { id: string; size?: number }) {
  return (
    <span className={`shard-icon r-${getUnit(id).rarity}`} style={{ width: size, height: size }} title={unitName(id)}>
      <UnitIcon id={id} size={Math.round(size * 0.88)} />
      <GameIcon name="shard" size={Math.round(size * 0.44)} />
    </span>
  );
}

/** Dải chip quà nhỏ (thẻ nhiệm vụ, mốc năng động). */
export function RewardChips({ coins = 0, gems = 0, shards = 0, size = 18 }: { coins?: number; gems?: number; shards?: number; size?: number }) {
  return (
    <span className="chips">
      {coins > 0 && <span><GameIcon name="coin" size={size} />+{coins}</span>}
      {gems > 0 && <span><GameIcon name="stone" size={size} />+{gems}</span>}
      {shards > 0 && <span><GameIcon name="shard" size={size} />+{shards}</span>}
    </span>
  );
}

/** Các ô quà lớn trên khay nỉ, dùng sau khi đã nhận. */
export function BundleCells({ bundle, chest }: { bundle: RewardBundle; chest?: ChestTier | null }) {
  return (
    <div className="cells">
      {bundle.coins > 0 && <span className="cell"><GameIcon name="coin" size={40} /><b>+{bundle.coins}</b></span>}
      {bundle.gems > 0 && <span className="cell"><GameIcon name="stone" size={40} /><b>+{bundle.gems}</b></span>}
      {Object.entries(bundle.shards).map(([id, n]) => <span key={id} className="cell"><ShardIcon id={id} /><b>+{n}</b></span>)}
      {chest && <span className="cell"><Chest tier={chest} size={44} /><b>+1</b></span>}
    </div>
  );
}

/** Số chạy dần tới `target`; giảm chuyển động thì nhảy thẳng. */
export function useCountUp(target: number, reduced: boolean, duration = 800): number {
  const [value, setValue] = useState(reduced ? target : 0);
  const from = useRef(value);
  useEffect(() => {
    if (reduced) { from.current = target; setValue(target); return; }
    const start = from.current;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - began) / duration);
      from.current = Math.round(start + (target - start) * (1 - (1 - k) ** 3));
      setValue(from.current);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced, duration]);
  return value;
}
