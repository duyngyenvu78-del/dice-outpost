import { useState } from 'react';
import { GameIcon, UnitIcon } from '../../components/Icon.tsx';
import { canUpgrade, cardLevel, upgradeCardCost } from '../../game/meta.ts';
import type { UnitRarity } from '../../game/types.ts';
import { UNITS } from '../../game/units.ts';
import { t } from '../../i18n/index.ts';
import type { SaveData } from '../../storage.ts';
import { unitName } from '../../ui/Rewards.tsx';
import { canUpgradeRelic, RELICS } from '../../game/relics.ts';
import { RelicsView } from './RelicsView.tsx';

type Filter = 'all' | 'up' | UnitRarity;
const FILTERS: Filter[] = ['all', 'up', 'common', 'rare', 'epic', 'legendary', 'mythic'];

const label = (f: Filter) => (f === 'all' ? t('codex.all') : f === 'up' ? t('cards.upFilter') : t(`rarity.${f}`));

/** Thanh mảnh `có/cần` trên thẻ; đủ cả Xu thì sáng lên. */
export function ShardBar({ have, need, ready }: { have: number; need: number | null; ready: boolean }) {
  return (
    <span className={`shardbar${ready ? ' ready' : ''}`}>
      <i style={{ width: `${need ? Math.min(100, (have / need) * 100) : 100}%` }} />
      <span>{need ? `${have}/${need}` : t('battle.max')}</span>
      {ready && <em aria-hidden>▲</em>}
    </span>
  );
}

interface Props {
  save: SaveData;
  onPick: (unitId: string) => void;
  view: 'cards' | 'relics';
  onView: (view: 'cards' | 'relics') => void;
  run: <T>(change: (save: SaveData) => T) => T;
  say: (message: string) => void;
}

export function CardsTab({ save, onPick, view, onView, run, say }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const units = UNITS.filter((u) => filter === 'all' || (filter === 'up' ? canUpgrade(save, u.id) : u.rarity === filter));
  return (
    <div className="page">
      <div className="toggle view-toggle" role="tablist">
        <button role="tab" aria-selected={view === 'cards'} className={view === 'cards' ? 'on' : ''} onClick={() => onView('cards')}>{t('relics.cardsTab')}</button>
        <button role="tab" aria-selected={view === 'relics'} className={view === 'relics' ? 'on' : ''} onClick={() => onView('relics')}>
          {t('relics.tab')}{RELICS.some((r) => canUpgradeRelic(save, r.id)) && <i className="dot" />}
        </button>
      </div>
      {view === 'relics' ? <><h1>{t('relics.title')}</h1><RelicsView save={save} run={run} say={say} /></> : <>
      <h1>{t('cards.title')} <span className="count">{units.length}/{UNITS.length}</span></h1>
      <div className="chipline" role="group">
        {FILTERS.map((f) => (
          <button key={f} className={`btn${f !== 'all' && f !== 'up' ? ` r-${f}` : ''}${filter === f ? ' on' : ''}`}
            aria-pressed={filter === f} onClick={(e) => { setFilter(f); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }); }}>
            {f === 'up' && <GameIcon name="up" size={14} />}{label(f)}
          </button>
        ))}
      </div>
      {units.length === 0 && <p className="note">{t('cards.none')}</p>}
      <ul className="unit-grid cards">
        {units.map((unit) => {
          const level = cardLevel(save, unit.id);
          const cost = upgradeCardCost(unit.id, level);
          const ready = canUpgrade(save, unit.id);
          return (
            <li key={unit.id}>
              <button className={`unit-card r-${unit.rarity}${ready ? ' upgradable' : ''}${level >= 3 ? ' tiered' : ''}`} onClick={() => onPick(unit.id)}>
                <em>{t('cards.level', { n: level })}</em>
                <UnitIcon id={unit.id} size={58} />
                <b>{unitName(unit.id)}</b>
                <ShardBar have={save.cardShards[unit.id] ?? 0} need={cost?.shards ?? null} ready={ready} />
              </button>
            </li>
          );
        })}
      </ul>
      </>}
    </div>
  );
}
