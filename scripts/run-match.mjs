import { createGame, tick } from '../src/game/sim.ts';
import { WAVE_COUNT } from '../src/game/waves.ts';
import { BOTS } from './bots.mjs';

const MAX_SECONDS = 60 * 60;

export function runMatch({ bot, profile, seed, equippedRelics, relicLevels, event }) {
  const player = BOTS[bot];
  const state = createGame({ seed, aiProfile: profile, equippedRelics, relicLevels, event });
  let nextThink = 0;
  let turn = 0;
  let nanSeen = false;
  let peak = 0;
  let wave2 = null;
  while (state.status === 'playing' && state.time < MAX_SECONDS) {
    if (state.time >= nextThink) {
      player.think(state, ++turn);
      nextThink += player.interval;
    }
    tick(state, 0.25);
    // Chụp bàn Bot AI đúng lúc wave 2 vừa kết thúc.
    if (!wave2 && state.wave >= 3) {
      const ally = state.sides.ally;
      wave2 = { units: ally.board.reduce((n, c) => n + c.count, 0), gambles: ally.stats.gambles, summons: ally.stats.summons };
    }
    peak = Math.max(peak, state.enemies.length);
    for (const s of Object.values(state.sides)) {
      if (!(s.coins >= 0 && s.stones >= 0)) nanSeen = true;
    }
  }
  const won = state.status === 'won';
  return {
    bot, profile, seed, won, wave2, nanSeen, peak,
    wave: won ? WAVE_COUNT : state.wave,
    time: state.time,
    reason: state.loseReason,
    mythics: state.sides.player.stats.forged + state.sides.ally.stats.forged,
    myMythics: state.sides.player.stats.forged,
    summons: state.sides.player.stats.summons,
    upgrades: { ...state.sides.player.upgrades },
  };
}
