// Thanh đỉnh, dải Cell Inspector và thanh công cụ đáy của màn chiến đấu.
import { useState } from 'react';
import { BigDie } from '../art/BigDie.tsx';
import { SpeedPicker } from './SpeedPicker.tsx';
import { MuteButton } from '../ui/MuteButton.tsx';
import { canMerge } from '../game/actions.ts';
import { damageMultiplier } from '../game/combat.ts';
import { RECIPES, countUnit } from '../game/recipes.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import * as sim from '../game/sim.ts';
import type { GambleTierId, SideState, SimState } from '../game/types.ts';
import { getUnit } from '../game/units.ts';
import { getWave } from '../game/waves.ts';
import { RARITY } from '../render/palette.ts';
import { GameIcon, UnitIcon } from './Icon.tsx';

const TIERS: { id: GambleTierId; name: MessageKey; unit: string }[] = [
  { id: 'safe', name: 'battle.safe', unit: 'frost_prism' },
  { id: 'risky', name: 'battle.risky', unit: 'sun_dialer' },
  { id: 'all_in', name: 'battle.allIn', unit: 'chronos_owl' },
];

interface TopBarProps {
  state: SimState;
  allowed: readonly (1 | 2 | 3)[];
  vip: boolean;
  onSpeed: (speed: 1 | 2 | 3) => void;
  onPause: () => void;
  silent: boolean;
  onMute: () => void;
}

export function TopBar({ state, allowed, vip, onSpeed, onPause, silent, onMute }: TopBarProps) {
  const [picking, setPicking] = useState(false);
  const me = state.sides.player;
  const alive = state.enemies.length;
  const level = alive >= sim.CAP_CRITICAL ? ' critical' : alive >= sim.CAP_WARNING ? ' warn' : '';
  const limit = getWave(state.wave).bossTimeLimit ?? 45;
  return (
    <header className={`topbar${vip ? ' vip' : ''}`}>
      <div className="top-row">
        <div className="wave"><small>WAVE</small><b>{state.wave}</b><span>/50</span></div>
        <div className="pill coin" data-hud-target="coins" aria-label={t('res.coins')}><GameIcon name="coin" size={22} /><b>{me.coins}</b></div>
        <div className="pill stone" data-hud-target="gems" aria-label={t('res.stones')}><GameIcon name="stone" size={22} /><b>{me.stones}</b></div>
        <button className="btn mini speed" onClick={() => setPicking((v) => !v)} aria-expanded={picking} aria-label={t('battle.speed')}>×{state.speed}</button>
        <MuteButton className="btn mini mute" size={20} silent={silent} onToggle={onMute} />
        <button className="btn mini pause" data-back onClick={onPause} aria-label={t('battle.pause')}><GameIcon name="pause" size={20} /></button>
      </div>
      {picking && (
        <div className="speed-pop">
          <SpeedPicker speed={state.speed as 1 | 2 | 3} allowed={allowed} onSpeed={(v) => { setPicking(false); onSpeed(v); }} />
        </div>
      )}
      <div className="top-row meters">
        <div className={`bar cap${level}`}>
          <i style={{ width: `${Math.min(100, alive)}%` }} />
          <span>{t('battle.cap', { n: alive })}</span>
        </div>
        {state.boss ? (
          <div className="bar boss">
            <i style={{ width: `${Math.max(0, Math.min(100, (state.boss.timeLeft / limit) * 100))}%` }} />
            <span>BOSS {Math.ceil(state.boss.timeLeft)}s</span>
          </div>
        ) : (
          <div className={`stage-pill${state.event ? ' event' : ''}`}>{t((state.event ? `event.${state.event}.name` : `stage.${getWave(state.wave).stage}`) as MessageKey)}</div>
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
    <div className={`inspector r-${unit.rarity}`} title={t(`unit.${unit.id}.desc` as MessageKey)}>
      <UnitIcon id={unit.id} size={40} />
      <div className="who">
        <b>{t(`unit.${unit.id}.name` as MessageKey)}</b>
        <small><span style={{ color: RARITY[unit.rarity].deep }}>{t(`rarity.${unit.rarity}`)}</span> · {cell.count}/{sim.maxStack(unit)} · DPS {unitDps(side, index)}</small>
      </div>
      {canMerge(cell) && <button className="btn merge" disabled={!playing} onClick={onMerge}>{t('battle.merge')}<small>3→1</small></button>}
      {recipe && <button className="btn forge" disabled={!playing} onClick={() => onForge(recipe.id)}>{t('battle.forge')}</button>}
      <button className={`btn sell${sellArmed ? ' armed' : ''}`} disabled={!playing} onClick={onSell}>
        {t(sellArmed ? 'battle.sure' : 'battle.sell')}
        <small>+{value.coins || value.stones}<GameIcon name={value.coins ? 'coin' : 'stone'} size={13} /></small>
      </button>
      <button className="close" data-back onClick={onClose} aria-label={t('common.close')}>✕</button>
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
  dice: string;
  /** Lượt bảo hiểm Gamble còn lại; null = không có đặc quyền. */
  insurance: number | null;
}

export function ActionBar({ state, gambleOpen, forgeReady, onSummon, onToggleGamble, onGamble, onRecipes, dice, insurance }: ActionBarProps) {
  const me = state.sides.player;
  const playing = state.status === 'playing';
  const cost = sim.summonCost(me);
  const full = sim.firstEmptyCell(me.board) < 0;
  const ready = playing && !full && me.coins >= cost;
  return (
    <nav className="actionbar">
      {gambleOpen && (
        <div className="popover" role="dialog" aria-label={t('battle.gambleTitle')}>
          {insurance !== null && <p className="insure-chip"><GameIcon name="shield" size={16} />{t('battle.insurance', { n: insurance })}</p>}
          {TIERS.map(({ id, name, unit }) => {
            const tier = sim.GAMBLE_TIERS[id];
            const pity = Math.min(me.pity[id], tier.pity);
            const sure = pity >= tier.pity;
            return (
              <button key={id} className={`card r-${tier.rarity}${me.stones < tier.stoneCost ? ' poor' : ''}`} disabled={!playing} onClick={() => onGamble(id)}>
                <b>{t(name)}</b>
                <span className="offer">
                  <UnitIcon id={unit} size={34} />
                  <span className="price">{tier.stoneCost}<GameIcon name="stone" size={16} /></span>
                </span>
                <span className="odds">{Math.round(tier.chance * 100)}% {t(`rarity.${tier.rarity}`)}</span>
                <div className="bar pity"><i style={{ width: `${(pity / tier.pity) * 100}%` }} /><span>{sure ? t('battle.sureHit') : t('battle.pity', { a: pity, b: tier.pity })}</span></div>
              </button>
            );
          })}
        </div>
      )}
      <button className={`btn big summon${ready ? ' ready' : ' poor'}`} onClick={onSummon}>
        <BigDie size={36} skin={dice} />
        <span>{t('battle.summon')}<small>{full ? t('battle.boardFull') : <>{cost}<GameIcon name="coin" size={15} /></>}</small></span>
      </button>
      <button className={`btn big gamble${gambleOpen ? ' on' : ''}`} data-back={gambleOpen || undefined} onClick={onToggleGamble}>
        <GameIcon name="stone" size={34} />
        <span>{t('battle.gamble')}<small>{t('battle.gambleSub')}</small></span>
      </button>
      <button className="btn big craft" onClick={onRecipes}>
        <GameIcon name="anvil" size={34} />
        <span>{t('battle.craft')}<small>{t('battle.craftSub')}</small></span>
        {forgeReady && <i className="badge">!</i>}
      </button>
    </nav>
  );
}
