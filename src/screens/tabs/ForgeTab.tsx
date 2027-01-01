import { UnitIcon } from '../../components/Icon.tsx';
import { RECIPES } from '../../game/recipes.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { UNIT_ROLE } from '../../meta/progress.ts';

const name = (id: string) => t(`unit.${id}.name` as MessageKey);

export function ForgeList() {
  return (
    <ul className="forge-list">
      {RECIPES.map((recipe) => (
        <li key={recipe.id} className="frame forge-card">
          <div className="flow">
            <div className="sources">
              {recipe.ingredients.map((id) => (
                <figure key={id}><span className="chip-lg"><UnitIcon id={id} size={40} /></span><figcaption>{name(id)}</figcaption></figure>
              ))}
            </div>
            <span className="arrow" aria-hidden>➜</span>
            <figure className="result r-mythic"><span className="medal r-mythic"><UnitIcon id={recipe.resultId} size={56} /></span></figure>
          </div>
          <h2>{name(recipe.resultId)} <small>{t(`role.${UNIT_ROLE[recipe.resultId]!}`)}</small></h2>
          <p>{t(`unit.${recipe.resultId}.desc` as MessageKey)}</p>
        </li>
      ))}
    </ul>
  );
}

export function ForgeTab() {
  return (
    <div className="page">
      <h1>{t('forge.title')}</h1>
      <p className="note">{t('forge.note')}</p>
      <ForgeList />
    </div>
  );
}
