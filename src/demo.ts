// Dựng cảnh cho link test (?demoBoard / ?wave) và nút dev. Chỉ dùng ở lớp UI, save không bị ghi.
import { LANE_LENGTH, pathPoint } from './game/path.ts';
import * as sim from './game/sim.ts';
import type { BoardCell, SimEvent, SimState } from './game/types.ts';
import { WAVE_COUNT, getWave } from './game/waves.ts';

type Layout = Record<number, [unitId: string, count?: number]>;

/** Nhảy tới wave `target`: kết thúc wave liền trước rồi để engine tự mở wave mới. */
export function jumpToWave(state: SimState, target: number): SimEvent[] {
  const wave = Math.min(WAVE_COUNT, Math.max(1, Math.floor(target)));
  if (wave <= 1 || state.status !== 'playing') return [];
  const { paused, speed } = state;
  Object.assign(state, { wave: wave - 1, waveTime: 999, spawnQueue: [], enemies: [], projectiles: [], boss: null, capLevel: 0, accumulator: 0, paused: false, speed: 1 });
  const events = sim.tick(state, sim.FIXED_DT);
  Object.assign(state, { paused, speed });
  return events;
}

function fill(board: BoardCell[], layout: Layout): void {
  board.forEach((_, i) => {
    const entry = layout[i];
    board[i] = entry ? { unitId: entry[0], count: entry[1] ?? 1, cooldown: 0.2 + (i % 5) * 0.12, diceTimer: 3.5 } : sim.emptyCell();
  });
}

/** Rải sẵn quái quanh đường để nhìn thấy ngay. */
function scatter(state: SimState, ids: readonly string[], hpFactor: number): void {
  ids.forEach((id, i) => {
    const e = sim.spawnEnemy(state, id);
    e.dist = ((i + 0.5) * LANE_LENGTH) / ids.length;
    Object.assign(e, pathPoint(e.dist));
    e.hp = e.maxHp = e.maxHp * hpFactor;
  });
}

const FULL_PLAYER: Layout = {
  0: ['obsidian_hammer'], 1: ['tin_halberd'], 2: ['myth_dice_sovereign'], 3: ['pebble_sling', 3], 4: ['frost_prism'], 5: ['bolt_gear'],
  6: ['banner_drummer'], 7: ['silver_gambit'], 8: ['chronos_owl'], 9: ['sun_dialer'], 10: ['mortar_pigeon'], 13: ['copper_digger', 2],
};
const FULL_ALLY: Layout = {
  0: ['myth_glacier_king'], 1: ['ember_piper', 2], 2: ['magma_anvil'], 3: ['myth_solar_alchemist'], 4: ['chime_scout', 2],
  7: ['pebble_sling'], 8: ['myth_tempest_rook'], 9: ['banner_drummer'],
};
const EARLY: Layout = {
  1: ['tin_halberd', 2], 2: ['pebble_sling', 3], 3: ['frost_prism'], 4: ['chime_scout', 2], 7: ['bolt_gear'], 8: ['obsidian_hammer'],
  9: ['banner_drummer'], 10: ['copper_digger', 2], 14: ['mortar_pigeon'],
};

function demoBoard(state: SimState): SimEvent[] {
  jumpToWave(state, 8);
  state.aiEnabled = false;
  state.enemies = [];
  state.projectiles = [];
  state.spawnQueue = state.spawnQueue.slice(0, 10);
  const me = state.sides.player;
  fill(me.board, FULL_PLAYER);
  fill(state.sides.ally.board, FULL_ALLY);
  Object.assign(me, { coins: 640, stones: 12, summonCount: 14 });
  me.upgrades = { common_rare: 3, epic: 1, legendary_mythic: 1 };
  me.pity = { safe: 1, risky: 5, all_in: 9 };
  me.stats = { ...me.stats, sold: 1, upgrades: 1, merges: 2 };
  me.bounties = ['first_sale', 'first_upgrade', 'full_garrison'];
  const pattern = ['sand_crawler', 'dune_hopper', 'clay_brute', 'glass_swarm', 'sand_crawler', 'brass_sentry'];
  scatter(state, Array.from({ length: 24 }, (_, i) => pattern[i % pattern.length]!), 14);
  scatter(state, ['mini_scarab'], 14);
  state.events = [];
  return [{ type: 'ai_emote', emote: 'lucky_pull' }];
}

function waveScene(state: SimState, target: number): SimEvent[] {
  const late = target >= 35;
  const layout = late ? FULL_PLAYER : EARLY;
  fill(state.sides.player.board, layout);
  fill(state.sides.ally.board, late ? FULL_ALLY : EARLY);
  for (const side of [state.sides.player, state.sides.ally]) {
    Object.assign(side, { coins: 200 + target * 12, stones: 4 + Math.floor(target / 4), summonCount: Math.min(30, target) });
    side.upgrades = { common_rare: Math.floor(target / 4), epic: Math.floor(target / 8), legendary_mythic: Math.floor(target / 7) };
  }
  const events = jumpToWave(state, target);
  const wave = getWave(state.wave);
  const ids = state.spawnQueue.splice(0, 14);
  if (!wave.bossId && ids.length < 14) ids.push('sand_crawler', 'dune_hopper');
  scatter(state, ids, 1);
  return events;
}

/** Dựng sẵn kết cục: thắng wave 50, hoặc suýt thắng khi Boss còn 14% HP. */
function resultScene(state: SimState, kind: 'win' | 'lose'): SimEvent[] {
  waveScene(state, WAVE_COUNT);
  state.events = [];
  state.aiEnabled = false;
  state.time = 14 * 60 + 27;
  state.sides.player.stats.forged = 3;
  if (kind === 'win') {
    Object.assign(state, { status: 'won', boss: null, enemies: [], projectiles: [], spawnQueue: [] });
    return [{ type: 'match_win', wave: state.wave, time: state.time }];
  }
  const boss = state.enemies.find((e) => e.uid === state.boss?.uid);
  if (boss) boss.hp = boss.maxHp * 0.14;
  state.boss!.timeLeft = 0;
  state.projectiles = [];
  state.status = 'lost';
  state.loseReason = 'boss_timeout';
  return [{ type: 'match_lose', wave: state.wave, time: state.time, reason: 'boss_timeout' }];
}

/** Trả về sự kiện cần phát lại cho lớp hình, hoặc [] nếu là trận thường. */
export function applyTestScene(state: SimState, params: URLSearchParams): SimEvent[] {
  if (params.has('winDemo')) return resultScene(state, 'win');
  if (params.has('loseDemo')) return resultScene(state, 'lose');
  if (params.has('pauseDemo')) {
    const events = waveScene(state, 12);
    state.paused = true;
    return events;
  }
  if (params.has('demoBoard')) return demoBoard(state);
  const wave = Number(params.get('wave'));
  return params.has('wave') && Number.isFinite(wave) ? waveScene(state, wave) : [];
}
