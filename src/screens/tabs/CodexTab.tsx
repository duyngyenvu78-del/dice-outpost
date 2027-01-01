import { useState } from 'react';
import { UnitIcon } from '../../components/Icon.tsx';
import { RECIPES } from '../../game/recipes.ts';
import type { UnitRarity } from '../../game/types.ts';
import { BASE_UNITS, MYTHIC_UNITS, UNITS, getUnit } from '../../game/units.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { UNIT_ROLE } from '../../meta/progress.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { ForgeList } from './ForgeTab.tsx';

const RARITIES: UnitRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

export function CodexTab() {
  const [filter, setFilter] = useState<UnitRarity | 'all' | 'recipes'>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const unit = picked ? getUnit(picked) : null;
  return (
    <div className="page">
      <h1>{t('nav.codex')}</h1>
      <p className="note">
        {t('codex.units', { n: BASE_UNITS.length })} · {t('codex.mythics', { n: MYTHIC_UNITS.length })} · {t('codex.recipes', { n: RECIPES.length })}
      </p>
      <div className="filters">
        <button className={`btn${filter === 'all' ? ' on' : ''}`} onClick={() => setFilter('all')}>{t('codex.all')}</button>
        {RARITIES.map((r) => <button key={r} className={`btn r-${r}${filter === r ? ' on' : ''}`} onClick={() => setFilter(r)}>{t(`rarity.${r}`)}</button>)}
        <button className={`btn${filter === 'recipes' ? ' on' : ''}`} onClick={() => setFilter('recipes')}>{t('battle.recipesTab')}</button>
      </div>
      {filter === 'recipes' ? <ForgeList /> : (
        <ul className="unit-grid">
          {UNITS.filter((u) => filter === 'all' || u.rarity === filter).map((u) => (
            <li key={u.id}>
              <button className={`unit-card r-${u.rarity}`} onClick={() => setPicked(u.id)}>
                <UnitIcon id={u.id} size={62} />
                <b>{t(`unit.${u.id}.name` as MessageKey)}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
      {unit && (
        <Dialog title={t(`unit.${unit.id}.name` as MessageKey)} onClose={() => setPicked(null)}>
          <div className={`detail r-${unit.rarity}`}>
            <span className="medal"><UnitIcon id={unit.id} size={56} /></span>
            <p><b>{t(`rarity.${unit.rarity}`)} · {t(`role.${UNIT_ROLE[unit.id]!}`)}</b>{t(`unit.${unit.id}.desc` as MessageKey)}</p>
          </div>
          <dl className="felt stats">
            <div><dt>{t('codex.damage')}</dt><dd>{unit.attack.damage}</dd></div>
            <div><dt>{t('codex.rate')}</dt><dd>{unit.attack.rate}</dd></div>
            <div><dt>{t('codex.range')}</dt><dd>{unit.attack.range}</dd></div>
          </dl>
        </Dialog>
      )}
    </div>
  );
}
