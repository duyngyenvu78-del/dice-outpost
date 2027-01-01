// Thanh đỉnh, dải Cell Inspector và thanh công cụ đáy của màn chiến đấu.
import { canMerge } from '../game/actions.ts';
import { damageMultiplier } from '../game/combat.ts';
import { RECIPES, countUnit } from '../game/recipes.ts';
import * as sim from '../game/sim.ts';
import type { GambleTierId, SideState, SimState } from '../game/types.ts';
import { getUnit } from '../game/units.ts';
import { getWave } from '../game/waves.ts';
import { RARITY, stageTheme } from '../render/palette.ts';
import { GameIcon, UnitIcon } from './Icon.tsx';

const TIERS: { id: GambleTierId; name: string; goal: string; unit: string }[] = [
  { id: 'safe', name: 'An Toàn', goal: 'Hiếm', unit: 'frost_prism' },
  { id: 'risky', name: 'Mạo Hiểm', goal: 'Sử Thi', unit: 'sun_dialer' },
  { id: 'all_in', name: 'Tất Tay', goal: 'Huyền Thoại', unit: 'chronos_owl' },
];

export function TopBar({ state, onSpeed, onPause }: { state: SimState; onSpeed: () => void; onPause: () => void }) {
  const me = state.sides.player;
  const alive = state.enemies.length;
  const level = alive >= sim.CAP_CRITICAL ? ' critical' : alive >= sim.CAP_WARNING ? ' warn' : '';
  const limit = getWave(state.wave).bossTimeLimit ?? 45;
  return (
    <header className="topbar">
      <div className="top-row">
        <div className="wave"><small>WAVE</small><b>{state.wave}</b><span>/50</span></div>
        <div className="pill coin" aria-label="Xu Vàng"><GameIcon name="coin" size={22} /><b>{me.coins}</b></div>
        <div className="pill stone" aria-label="Đá Phép"><GameIcon name="stone" size={22} /><b>{me.stones}</b></div>
        <button className="btn mini" onClick={onSpeed} aria-label="Đổi tốc độ">×{state.speed}</button>
        <button className="btn mini" onClick={onPause} aria-label="Tạm dừng"><GameIcon name="pause" size={20} /></button>
      </div>
      <div className="top-row meters">
        <div className={`bar cap${level}`}>
          <i style={{ width: `${Math.min(100, alive)}%` }} />
          <span>Trần Quái {alive}/100</span>
        </div>
        {state.boss ? (
          <div className="bar boss">
            <i style={{ width: `${Math.max(0, Math.min(100, (state.boss.timeLeft / limit) * 100))}%` }} />
            <span>BOSS {Math.ceil(state.boss.timeLeft)}s</span>
          </div>
        ) : (
          <div className="stage-pill">{stageTheme(state.wave).name}</div>
        )}
      </div>
    </header>
  );
}

function unitDps(side: SideState, index: number): number {
  const cell = side.board[index]!;
  const unit = getUnit(cell.unitId!);
  const a = unit.attack;
  const mul = damageMultiplier(side, unit);
  const crit = 1 + (a.critChance ?? 0) * ((a.critMultiplier ?? 1) - 1);
  return Math.round(a.damage * a.rate * cell.count * mul * crit + (a.dotDps ?? 0) * mul * Math.sqrt(cell.count));
}

interface InspectorProps {
  side: SideState;
  index: number;
  playing: boolean;
  sellArmed: boolean;
  onMerge: () => void;
  onSell: () => void;
  onForge: (recipeId: string) => void;
  onClose: () => void;
}

export function Inspector({ side, index, playing, sellArmed, onMerge, onSell, onForge, onClose }: InspectorProps) {
  const cell = side.board[index]!;
  const unit = getUnit(cell.unitId!);
  const value = sim.SELL_VALUE[unit.rarity];
  const recipe = RECIPES.find((r) => r.ingredients.includes(unit.id) && r.ingredients.every((id) => countUnit(side.board, id) > 0));
  return (
    <div className={`inspector r-${unit.rarity}`} title={unit.description}>
      <UnitIcon id={unit.id} size={40} />
      <div className="who">
        <b>{unit.name}</b>
        <small><span style={{ color: RARITY[unit.rarity].deep }}>{RARITY[unit.rarity].name}</span> · {cell.count}/{sim.maxStack(unit)} · DPS {unitDps(side, index)}</small>
      </div>
      {canMerge(cell) && <button className="btn merge" disabled={!playing} onClick={onMerge}>Hợp Nhất<small>3→1</small></button>}
      {recipe && <button className="btn forge" disabled={!playing} onClick={() => onForge(recipe.id)}>Rèn</button>}
      <button className={`btn sell${sellArmed ? ' armed' : ''}`} disabled={!playing} onClick={onSell}>
        {sellArmed ? 'Chắc chứ?' : 'Bán'}
        <small>+{value.coins || value.stones}<GameIcon name={value.coins ? 'coin' : 'stone'} size={13} /></small>
      </button>
      <button className="close" onClick={onClose} aria-label="Đóng">✕</button>
    </div>
  );
}

interface ActionBarProps {
  state: SimState;
  gambleOpen: boolean;
  forgeReady: boolean;
  onSummon: () => void;
  onToggleGamble: () => void;
  onGamble: (tier: GambleTierId) => void;
  onRecipes: () => void;
}

export function ActionBar({ state, gambleOpen, forgeReady, onSummon, onToggleGamble, onGamble, onRecipes }: ActionBarProps) {
  const me = state.sides.player;
  const playing = state.status === 'playing';
  const cost = sim.summonCost(me);
  const full = sim.firstEmptyCell(me.board) < 0;
  const ready = playing && !full && me.coins >= cost;
  return (
    <nav className="actionbar">
      {gambleOpen && (
        <div className="popover" role="dialog" aria-label="Cược Đá Phép">
          {TIERS.map(({ id, name, goal, unit }) => {
            const tier = sim.GAMBLE_TIERS[id];
            const pity = Math.min(me.pity[id], tier.pity);
            const sure = pity >= tier.pity;
            return (
              <button key={id} className={`card r-${tier.rarity}${me.stones < tier.stoneCost ? ' poor' : ''}`} disabled={!playing} onClick={() => onGamble(id)}>
                <b>{name}</b>
                <span className="offer">
                  <UnitIcon id={unit} size={34} />
                  <span className="price">{tier.stoneCost}<GameIcon name="stone" size={16} /></span>
                </span>
                <span className="odds">{Math.round(tier.chance * 100)}% {goal}</span>
                <div className="bar pity"><i style={{ width: `${(pity / tier.pity) * 100}%` }} /><span>{sure ? 'CHẮC TRÚNG!' : `Bảo hiểm ${pity}/${tier.pity}`}</span></div>
              </button>
            );
          })}
        </div>
      )}
      <button className={`btn big summon${ready ? ' ready' : ' poor'}`} onClick={onSummon}>
        <GameIcon name="die" size={34} />
        <span>TRIỆU HỒI<small>{full ? 'Bàn đầy' : <>{cost}<GameIcon name="coin" size={15} /></>}</small></span>
      </button>
      <button className={`btn big gamble${gambleOpen ? ' on' : ''}`} onClick={onToggleGamble}>
        <GameIcon name="stone" size={34} />
        <span>CƯỢC<small>Thử vận may</small></span>
      </button>
      <button className="btn big craft" onClick={onRecipes}>
        <GameIcon name="anvil" size={34} />
        <span>CÔNG THỨC<small>Rèn & Nâng</small></span>
        {forgeReady && <i className="badge">!</i>}
      </button>
    </nav>
  );
}
