// Phần thưởng dùng chung: mọi +Xu / +Đá / +Mảnh / +Rương đều đi kèm icon 3 lớp.
import { useEffect, useRef, useState } from 'react';
import { KeyIcon, RelicIcon, SpinIcon } from '../art/MetaIcons.tsx';
import { getRelic } from '../game/relics.ts';
import { GameIcon, UnitIcon } from '../components/Icon.tsx';
import { KEY_TIERS, type RewardBundle } from '../game/meta.ts';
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

export const relicName = (id: string): string => t(`relic.${id}.name` as MessageKey);

/** Dải chip quà nhỏ (thẻ nhiệm vụ, mốc, bậc hội viên). */
export function RewardChips({ coins = 0, gems = 0, shards = 0, spins = 0, keys, relics, size = 18 }: {
  coins?: number; gems?: number; shards?: number; spins?: number; keys?: RewardBundle['keys']; relics?: RewardBundle['relics']; size?: number;
}) {
  return (
    <span className="chips">
      {coins > 0 && <span><GameIcon name="coin" size={size} />+{coins}</span>}
      {gems > 0 && <span><GameIcon name="stone" size={size} />+{gems}</span>}
      {shards > 0 && <span><GameIcon name="shard" size={size} />+{shards}</span>}
      {spins > 0 && <span title={t('res.spins')}><SpinIcon size={size} />+{spins}</span>}
      {KEY_TIERS.map((tier) => (keys?.[tier] ? <span key={tier} title={t(`key.${tier}`)}><KeyIcon tier={tier} size={size} />+{keys[tier]}</span> : null))}
      {Object.entries(relics ?? {}).map(([id, n]) => <span key={id} title={relicName(id)}><RelicIcon id={id} rarity={getRelic(id)!.rarity} size={size + 4} />+{n}</span>)}
    </span>
  );
}

/** Các ô quà lớn trên khay nỉ, dùng sau khi đã nhận. */
export function BundleCells({ bundle }: { bundle: RewardBundle }) {
  return (
    <div className="cells">
      {bundle.coins > 0 && <span className="cell"><GameIcon name="coin" size={40} /><b>+{bundle.coins}</b></span>}
      {bundle.gems > 0 && <span className="cell"><GameIcon name="stone" size={40} /><b>+{bundle.gems}</b></span>}
      {Object.entries(bundle.shards).map(([id, n]) => <span key={id} className="cell"><ShardIcon id={id} /><b>+{n}</b></span>)}
      {Boolean(bundle.spins) && <span className="cell"><SpinIcon size={40} /><b>+{bundle.spins}</b></span>}
      {KEY_TIERS.map((tier) => (bundle.keys?.[tier] ? <span key={tier} className="cell"><KeyIcon tier={tier} size={40} /><b>+{bundle.keys[tier]}</b></span> : null))}
      {Object.entries(bundle.relics ?? {}).map(([id, n]) => <span key={id} className="cell" title={relicName(id)}><RelicIcon id={id} rarity={getRelic(id)!.rarity} size={42} /><b>+{n}</b></span>)}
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
