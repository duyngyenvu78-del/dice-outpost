// Màn mở rương: rung lắc → bung nắp → lật lần lượt từng thẻ thưởng.
import { useEffect, useRef, useState } from 'react';
import { playSealCrack, playShake } from '../audio/sfx.ts';
import type { LootItem } from './loot.ts';
import { useRewardFx, type LootHold } from './RewardFxProvider.tsx';
import { Chest, type ChestArt } from '../art/Chest.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { cardLevel, upgradeCardCost, type RewardBundle } from '../game/meta.ts';
import { getUnit } from '../game/units.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { KeyIcon, RelicIcon, SpinIcon } from '../art/MetaIcons.tsx';
import { KEY_TIERS } from '../game/meta.ts';
import { getRelic } from '../game/relics.ts';
import { ShardIcon, relicName, unitName } from './Rewards.tsx';

interface Props {
  tier: ChestArt;
  title: string;
  save: SaveData;
  /** Mở rương và ghi thưởng ngay (đóng ngang cũng không mất quà). */
  onOpen: () => { result: RewardBundle | null; items: LootItem[] };
  onClose: () => void;
}

const FLIP_STEP = 0.18;

export function ChestOpenModal({ tier, title, save, onOpen, onClose }: Props) {
  const [bundle, setBundle] = useState<RewardBundle | null>(null);

  const fx = useRewardFx();
  const pending = useRef<LootHold | null>(null);
  useEffect(() => () => pending.current?.release(), []);
  // Ấn Hoàng Gia / Rương Thần Thoại: gõ 3 nhịp mới bung.
  const taps = (tier === 'royal' || tier === 'mythic') && !fx.reduced ? 3 : 1;
  const [cracks, setCracks] = useState(0);

  function burst() {
    if (cracks + 1 < taps) {
      setCracks(cracks + 1);
      playShake();
      return;
    }
    const { result, items } = onOpen();
    if (!result) { onClose(); return; }
    pending.current = fx.hold(items);
    playSealCrack();
    setBundle(result);
  }

  function take(source: Element) {
    pending.current?.collect(source);
    onClose();
  }

  const shards = bundle ? Object.entries(bundle.shards) : [];
  const delay = (i: number) => ({ animationDelay: `${0.25 + i * FLIP_STEP}s` });
  return (
    <div className={`veil chest-open${bundle ? ' opened' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="open-box">
        <h2>{title}</h2>
        <button key={cracks} className={`burst${cracks ? ` k${cracks}` : ''}`} onClick={bundle ? undefined : burst} aria-label={t('chest.tapOpen')} disabled={bundle !== null}>
          <i className="rays" />
          <Chest tier={tier} size={bundle ? 130 : 180} open={bundle !== null} />
        </button>
        {!bundle && <p className="tap-hint">{t(taps > 1 ? 'fx.tapToCrack' : 'chest.tapOpen')}{cracks > 0 && ` ${cracks}/${taps}`}</p>}
        {bundle && (
          <>
            <ul className="flips">
              <li className="flip" style={delay(0)}><GameIcon name="coin" size={46} /><b>+{bundle.coins}</b><small>{t('res.coins')}</small></li>
              {bundle.gems > 0 && <li className="flip" style={delay(1)}><GameIcon name="stone" size={46} /><b>+{bundle.gems}</b><small>{t('res.stones')}</small></li>}
              {shards.map(([id, n], i) => {
                // `save` đã cộng quà: thanh chạy từ số cũ lên số mới.
                const after = save.cardShards[id] ?? 0;
                const need = upgradeCardCost(id, cardLevel(save, id))?.shards ?? null;
                const pct = (v: number) => `${need ? Math.min(100, (v / need) * 100) : 100}%`;
                return (
                  <li key={id} className={`flip r-${getUnit(id).rarity}`} style={delay(i + 2)}>
                    <ShardIcon id={id} size={46} />
                    <b>+{n}</b>
                    <small>{unitName(id)}</small>
                    <span className="shardbar grow" style={{ ['--from' as string]: pct(after - n) }}>
                      <i style={{ width: pct(after), animationDelay: `${0.6 + (i + 2) * FLIP_STEP}s` }} />
                      <span>{need ? `${after}/${need}` : t('battle.max')}</span>
                    </span>
                    {need !== null && after >= need && <strong>{t('card.ready')}</strong>}
                  </li>
                );
              })}
              {Object.entries(bundle.relics ?? {}).map(([id, n], i) => (
                <li key={id} className="flip r-epic" style={delay(shards.length + i + 2)}>
                  <RelicIcon id={id} rarity={getRelic(id)!.rarity} size={46} /><b>+{n}</b><small>{relicName(id)}</small>
                </li>
              ))}
              {Boolean(bundle.spins) && <li className="flip" style={delay(shards.length + 3)}><SpinIcon size={46} /><b>+{bundle.spins}</b><small>{t('res.spins')}</small></li>}
              {KEY_TIERS.map((key) => (bundle.keys?.[key] ? <li key={key} className="flip" style={delay(shards.length + 4)}><KeyIcon tier={key} size={46} /><b>+{bundle.keys[key]}</b><small>{t(`key.${key}`)}</small></li> : null))}
            </ul>
            <button className="btn gold wide take" data-back onClick={(e) => take(e.currentTarget)}>{t('chest.takeAll')}</button>
          </>
        )}
      </div>
    </div>
  );
}
