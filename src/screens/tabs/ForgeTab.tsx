import { UnitIcon } from '../../components/Icon.tsx';
import { cardLevel } from '../../game/meta.ts';
import { RECIPES } from '../../game/recipes.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { UNIT_ROLE } from '../../meta/progress.ts';
import type { SaveData } from '../../storage.ts';
import { unitName } from '../../ui/Rewards.tsx';

interface Props {
  save: SaveData;
  onPick: (unitId: string) => void;
}

export function ForgeList({ save, onPick }: Props) {
  const level = (id: string) => <em className="lvtag">{t('cards.level', { n: cardLevel(save, id) })}</em>;
  return (
    <ul className="forge-list">
      {RECIPES.map((recipe) => (
        <li key={recipe.id} className="frame forge-card">
          <div className="flow">
            <div className="sources">
              {recipe.ingredients.map((id) => (
                <figure key={id}>
                  <button className="chip-lg" onClick={() => onPick(id)} aria-label={unitName(id)}><UnitIcon id={id} size={40} />{level(id)}</button>
                  <figcaption>{unitName(id)}</figcaption>
                </figure>
              ))}
            </div>
            <span className="arrow" aria-hidden>➜</span>
            <button className="result medal r-mythic" onClick={() => onPick(recipe.resultId)} aria-label={unitName(recipe.resultId)}>
              <UnitIcon id={recipe.resultId} size={56} />{level(recipe.resultId)}
            </button>
          </div>
          <h2>{unitName(recipe.resultId)} <small>{t(`role.${UNIT_ROLE[recipe.resultId]!}`)}</small></h2>
          <p>{t(`unit.${recipe.resultId}.desc` as MessageKey)}</p>
        </li>
      ))}
    </ul>
  );
}

export function ForgeTab(props: Props) {
  return (
    <div className="page">
      <h1>{t('forge.title')}</h1>
      <p className="note">{t('forge.note')}</p>
      <ForgeList {...props} />
    </div>
  );
}
