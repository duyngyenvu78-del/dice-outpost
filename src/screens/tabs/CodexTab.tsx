import '../../ui/ally.css';
import { useState, type ReactNode } from 'react';
import { GameIcon, UnitIcon } from '../../components/Icon.tsx';
import { cardLevel } from '../../game/meta.ts';
import { RECIPES } from '../../game/recipes.ts';
import type { UnitRarity } from '../../game/types.ts';
import { BASE_UNITS, MYTHIC_UNITS, UNITS } from '../../game/units.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { enemySprite } from '../../render/unitArt.ts';
import type { SaveData } from '../../storage.ts';
import { unitName } from '../../ui/Rewards.tsx';
import { ForgeList } from './ForgeTab.tsx';

const RARITIES: UnitRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
type Section = 'units' | 'foes' | 'tips';

const FOES = [
  { key: 'normal', id: 'sand_crawler', kind: 'normal' },
  { key: 'fast', id: 'dune_hopper', kind: 'normal' },
  { key: 'armor', id: 'clay_brute', kind: 'normal' },
  { key: 'mini', id: 'mini_scarab', kind: 'miniboss' },
  { key: 'boss', id: 'boss_golem', kind: 'boss' },
] as const;

const foeUrls = new Map<string, string>();
function foeUrl(id: string, kind: string): string {
  let url = foeUrls.get(id);
  if (!url) foeUrls.set(id, (url = enemySprite(id, kind, 128).toDataURL()));
  return url;
}

function Tips() {
  const unit = (id: string) => <UnitIcon id={id} size={30} />;
  const tips: [string, ReactNode][] = [
    ['stack', <>{unit('pebble_sling')}{unit('pebble_sling')}{unit('pebble_sling')}<b aria-hidden>➜</b>{unit('frost_prism')}</>],
    ['pity', <><GameIcon name="stone" size={34} /><span className="bar pity demo"><i style={{ width: '80%' }} /></span><GameIcon name="star" size={34} /></>],
    ['cap', <><img src={foeUrl('sand_crawler', 'normal')} alt="" width="40" height="40" /><span className="bar demo cap-demo"><i style={{ width: '92%' }} /><span>92/100</span></span><GameIcon name="broken" size={32} /></>],
    ['ally', <>{unit('chronos_owl')}<GameIcon name="shield" size={34} />{unit('magma_anvil')}</>],
  ];
  return (
    <ul className="guide">
      {tips.map(([key, art]) => (
        <li key={key} className="frame tip">
          <div className="felt art">{art}</div>
          <h2>{t(`tip.${key}.title` as MessageKey)}</h2>
          <p>{t(`tip.${key}.desc` as MessageKey)}</p>
          {key === 'ally' && (
            <ul className="bot-list">
              {(['balanced', 'miner', 'support'] as const).map((id) => <li key={id}><b>{t(`ai.${id}`)}</b> · {t(`ally.${id}.desc`)}</li>)}
              {(['economy', 'push'] as const).map((id) => <li key={id}><b>{t(`ally.${id}`)}</b> · {t(`ally.${id}.desc`)}</li>)}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function CodexTab({ save, onPick }: { save: SaveData; onPick: (unitId: string) => void }) {
  const [section, setSection] = useState<Section>('units');
  const [filter, setFilter] = useState<UnitRarity | 'all' | 'recipes'>('all');
  const tabs: [Section, MessageKey][] = [['units', 'codex.tabUnits'], ['foes', 'codex.tabFoes'], ['tips', 'codex.tabTips']];
  return (
    <div className="page">
      <h1>{t('nav.codex')}</h1>
      <div className="qtabs">
        {tabs.map(([id, key]) => <button key={id} className={`btn${section === id ? ' on' : ''}`} onClick={() => setSection(id)}>{t(key)}</button>)}
      </div>
      {section === 'units' && (
        <>
          <p className="note">
            {t('codex.units', { n: BASE_UNITS.length })} · {t('codex.mythics', { n: MYTHIC_UNITS.length })} · {t('codex.recipes', { n: RECIPES.length })}
          </p>
          <div className="filters">
            <button className={`btn${filter === 'all' ? ' on' : ''}`} onClick={() => setFilter('all')}>{t('codex.all')}</button>
            {RARITIES.map((r) => <button key={r} className={`btn r-${r}${filter === r ? ' on' : ''}`} onClick={() => setFilter(r)}>{t(`rarity.${r}`)}</button>)}
            <button className={`btn${filter === 'recipes' ? ' on' : ''}`} onClick={() => setFilter('recipes')}>{t('battle.recipesTab')}</button>
          </div>
          {filter === 'recipes' ? <ForgeList save={save} onPick={onPick} /> : (
            <ul className="unit-grid">
              {UNITS.filter((u) => filter === 'all' || u.rarity === filter).map((u) => (
                <li key={u.id}>
                  <button className={`unit-card r-${u.rarity}`} onClick={() => onPick(u.id)}>
                    <em>{t('cards.level', { n: cardLevel(save, u.id) })}</em>
                    <UnitIcon id={u.id} size={58} />
                    <b>{unitName(u.id)}</b>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {section === 'foes' && (
        <ul className="guide">
          {FOES.map((foe) => (
            <li key={foe.key} className="frame foe">
              <div className="felt art"><img src={foeUrl(foe.id, foe.kind)} alt="" width="72" height="72" /></div>
              <div>
                <h2>{t(`foe.${foe.key}.name`)}</h2>
                <p>{t(`foe.${foe.key}.desc`)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {section === 'tips' && <Tips />}
    </div>
  );
}
