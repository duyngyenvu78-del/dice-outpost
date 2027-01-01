// Vẽ nháp sân đấu bằng SVG. Prompt 2 thay bằng diorama hoàn chỉnh.
import { ARENA, CELL_COUNT, LANE, cellPosition } from './game/path.ts';
import { getUnit } from './game/units.ts';
import type { Side, SimState } from './game/types.ts';

interface Props {
  state: SimState;
  selected: number | null;
  onCell: (cell: number) => void;
}

const ENEMY_RADIUS = { normal: 0.14, elite: 0.2, miniboss: 0.3, boss: 0.42 };

export default function Arena({ state, selected, onCell }: Props) {
  const board = (side: Side) =>
    Array.from({ length: CELL_COUNT }, (_, i) => {
      const cell = state.sides[side].board[i]!;
      const { x, y } = cellPosition(side, i);
      const unit = cell.unitId ? getUnit(cell.unitId) : null;
      const mine = side === 'player';
      return (
        <g key={`${side}-${i}`} className={`cell ${mine ? 'mine' : 'ally'}`} data-cell={mine ? i : undefined}
          onClick={mine ? () => onCell(i) : undefined}>
          <rect x={x - 0.46} y={y - 0.46} width={0.92} height={0.92} rx={0.12}
            className={`${unit ? `r-${unit.rarity}` : 'empty'} ${mine && selected === i ? 'selected' : ''}`} />
          {unit && <text x={x} y={y + 0.02} className="unit-name">{unit.short}</text>}
          {unit && cell.count > 1 && <text x={x} y={y + 0.32} className="unit-count">{'●'.repeat(cell.count)}</text>}
          {unit && <title>{`${unit.name} ×${cell.count} — ${unit.description}`}</title>}
        </g>
      );
    });

  return (
    <svg className="arena" viewBox={`${ARENA.minX} ${ARENA.minY - 0.05} ${ARENA.maxX - ARENA.minX} ${ARENA.maxY + 0.1}`}
      role="img" aria-label="Sân đấu">
      <rect className="lane" x={LANE.left} y={LANE.top} width={LANE.right - LANE.left} height={LANE.bottom - LANE.top} rx={0.1} />
      <text x={3} y={4.35} className="lane-text">Wave {state.wave} · {state.enemies.length}/100 quái</text>
      <text x={3} y={4.85} className="lane-text small">
        {state.boss ? `Boss còn ${Math.ceil(state.boss.timeLeft)}s` : 'Đường chạy chung'}
      </text>
      {board('ally')}
      {board('player')}
      {state.enemies.map((e) => (
        <g key={e.uid}>
          <circle cx={e.x} cy={e.y} r={ENEMY_RADIUS[e.kind]}
            className={`enemy ${e.kind} ${e.slowTime > 0 || state.freezeTime > 0 ? 'slowed' : ''}`} />
          {e.kind !== 'normal' && (
            <>
              <rect x={e.x - 0.4} y={e.y - 0.55} width={0.8} height={0.09} className="hp-back" />
              <rect x={e.x - 0.4} y={e.y - 0.55} width={0.8 * Math.max(0, Math.min(1, e.hp / e.maxHp))} height={0.09} className="hp" />
            </>
          )}
        </g>
      ))}
      {state.projectiles.map((p, i) => {
        const t = Math.min(1, p.time / p.duration);
        return <circle key={i} cx={p.x + (p.tx - p.x) * t} cy={p.y + (p.ty - p.y) * t} r={0.07} className="shot" />;
      })}
    </svg>
  );
}
