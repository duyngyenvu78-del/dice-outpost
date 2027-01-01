// Bảng Công Thức, Nâng Cấp, Nhiệm Vụ, Nhật Ký. Dùng cho cả 2 cánh PC và ngăn kéo mobile.
import { BigDie } from '../art/BigDie.tsx';
import { BOUNTIES, bountyValue } from '../game/bounties.ts';
import { allRecipeProgress, countUnit } from '../game/recipes.ts';
import * as sim from '../game/sim.ts';
import type { SideState, UpgradeTrack } from '../game/types.ts';
import { getUnit } from '../game/units.ts';
import type { FeedEntry } from '../eventText.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { GameIcon, UnitIcon } from './Icon.tsx';

export function RecipeList({ side, playing, onForge }: { side: SideState; playing: boolean; onForge: (id: string) => void }) {
  return (
    <div className="recipes">
      {allRecipeProgress(side.board).map(({ recipe, percent, missing }) => {
        const result = getUnit(recipe.resultId);
        const ready = missing.length === 0;
        return (
          <div key={recipe.id} className={`recipe${ready ? ' ready' : ''}`}>
            <div className="medal r-mythic"><UnitIcon id={result.id} size={52} /></div>
            <div className="recipe-body">
              <b>{t(`unit.${result.id}.name` as MessageKey)}</b>
              <div className="ingredients">
                {recipe.ingredients.map((id) => {
                  const unit = getUnit(id);
                  const have = countUnit(side.board, id) > 0;
                  return (
                    <span key={id} className={`chip r-${unit.rarity}${have ? '' : ' dim'}`} title={`${t(`unit.${id}.name` as MessageKey)}${have ? '' : ` (${t('battle.missing')})`}`}>
                      <UnitIcon id={id} size={30} />
                    </span>
                  );
                })}
              </div>
              <div className="bar gold"><i style={{ width: `${percent}%` }} /><span>{percent}%</span></div>
            </div>
            <button className="btn forge" disabled={!playing || !ready} onClick={() => onForge(recipe.id)}>
              {t(ready ? 'battle.forgeNow' : 'battle.forge')}
            </button>
          </div>
        );
      })}
    </div>
  );
}

const TRACKS: { id: UpgradeTrack; label: MessageKey; unit: string }[] = [
  { id: 'common_rare', label: 'battle.trackLow', unit: 'bolt_gear' },
  { id: 'epic', label: 'rarity.epic', unit: 'obsidian_hammer' },
  { id: 'legendary_mythic', label: 'battle.trackHigh', unit: 'chronos_owl' },
];

export function UpgradeList({ side, playing, onUpgrade }: { side: SideState; playing: boolean; onUpgrade: (track: UpgradeTrack) => void }) {
  return (
    <div className="upgrades">
      {TRACKS.map(({ id, label, unit }) => {
        const def = sim.UPGRADES[id];
        const maxed = side.upgrades[id] >= def.maxLevel;
        const cost = sim.upgradeCost(side, id);
        const affordable = !maxed && (def.currency === 'coins' ? side.coins : side.stones) >= cost;
        return (
          <button key={id} className={`btn upgrade${affordable ? '' : ' poor'}`} disabled={!playing || maxed} onClick={() => onUpgrade(id)}>
            <UnitIcon id={unit} size={32} />
            <span><b>{t(label)}</b><small>{t('battle.trackLine', { n: side.upgrades[id], p: Math.round(def.bonus * side.upgrades[id] * 100) })}</small></span>
            <em>{maxed ? t('battle.max') : <>{cost}<GameIcon name={def.currency === 'coins' ? 'coin' : 'stone'} size={18} /></>}</em>
          </button>
        );
      })}
    </div>
  );
}

export function BountyList({ side }: { side: SideState }) {
  return (
    <div className="bounties">
      {BOUNTIES.map((b) => {
        const done = side.bounties.includes(b.id);
        const value = done ? b.target : Math.min(b.target, bountyValue(side, b));
        return (
          <div key={b.id} className={`bounty${done ? ' done' : ''}`}>
            <div className="bounty-body">
              <b>{t(`bounty.${b.id}.name` as MessageKey)}</b>
              <small>{t(`bounty.${b.id}.desc` as MessageKey)}</small>
              <div className="bar"><i style={{ width: `${(value / b.target) * 100}%` }} /><span>{done ? t('battle.received') : `${value}/${b.target}`}</span></div>
            </div>
            <div className="reward">
              {b.coins > 0 && <span>+{b.coins}<GameIcon name="coin" size={18} /></span>}
              {b.stones > 0 && <span>+{b.stones}<GameIcon name="stone" size={18} /></span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function FeedList({ feed }: { feed: FeedEntry[] }) {
  if (feed.length === 0) {
    return (
      <div className="feed-idle">
        <span className="idle-die"><BigDie size={46} /></span>
        <p className="hint">{t('battle.noFeed')}</p>
      </div>
    );
  }
  return (
    <ul className="feed">
      {feed.map((line) => (
        <li key={line.id} className={`tone-${line.tone}`}>
          {line.unitId ? <UnitIcon id={line.unitId} size={28} /> : <GameIcon name={line.icon ?? 'die'} size={24} />}
          <span>{line.text}</span>
        </li>
      ))}
    </ul>
  );
}
