import { UnitIcon } from '../../components/Icon.tsx';
import { UNITS } from '../../game/units.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { UNIT_ROLE } from '../../meta/progress.ts';

export function CardsTab({ cards }: { cards: Record<string, number> }) {
  return (
    <div className="page">
      <h1>{t('cards.title')} · {UNITS.length}</h1>
      <ul className="unit-grid cards">
        {UNITS.map((unit) => (
          <li key={unit.id} className={`unit-card r-${unit.rarity}`}>
            <UnitIcon id={unit.id} size={62} />
            <b>{t(`unit.${unit.id}.name` as MessageKey)}</b>
            <small>{t(`role.${UNIT_ROLE[unit.id]!}`)}</small>
            <em>{t('cards.level', { n: Math.max(1, cards[unit.id] ?? 1) })}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}
