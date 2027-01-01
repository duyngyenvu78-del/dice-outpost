// Engine simulation fixed-timestep. Lớp Render/Audio chỉ đọc SimState và SimEvent.
import { AI_FIRST_THINK, AI_PROFILES, aiThink, aiThinkInterval } from './ai.ts';
import { ECONOMY, emptyCell } from './actions.ts';
import { finite, stepEnemies, stepProjectiles, stepUnits } from './combat.ts';
import { CELL_COUNT, LANE_LENGTH, pathPoint } from './path.ts';
import { seedRng } from './rng.ts';
import { EVENT_RULES, type EventId } from './events.ts';
import { PULSE_AT, RELIC_SLOTS, getRelic, relicValue } from './relics.ts';
import { WAVE_COUNT, WAVE_TUNING, getEnemy, getWave, leaderHp } from './waves.ts';
import type { AiDirective, AiProfileId, Enemy, LoseReason, SideState, SimEvent, SimState } from './types.ts';

export * from './actions.ts';
export { MAX_PROJECTILES } from './combat.ts';

export const FIXED_DT = 0.05;
export const ENEMY_CAP = 100;
export const CAP_WARNING = 75;
export const CAP_CRITICAL = 90;
export const MAX_REVIVES = 1;
const MAX_FRAME = 0.25;

export interface GameOptions {
  seed: number;
  aiProfile?: AiProfileId;
  aiEnabled?: boolean;
  playerCardLevels?: Record<string, number>;
  /** Lượt bảo hiểm Gamble còn lại hôm nay. */
  insurance?: number;
  /** Bùa Cổ Vật mang vào trận (tối đa 3); mặc định không bùa để giữ cân bằng gốc. */
  equippedRelics?: string[];
  /** Cấp từng bùa; vắng = cấp 1. */
  relicLevels?: Record<string, number>;
  event?: EventId;
}

function newSide(): SideState {
  return {
    coins: ECONOMY.startCoins,
    stones: ECONOMY.startStones,
    summonCount: 0,
    board: Array.from({ length: CELL_COUNT }, emptyCell),
    upgrades: { common_rare: 0, epic: 0, legendary_mythic: 0 },
    pity: { safe: 0, risky: 0, all_in: 0 },
    bounties: [],
    stats: { sold: 0, merges: 0, upgrades: 0, forged: 0, summons: 0, gambles: 0 },
    coinFraction: 0,
    hasteTime: 0,
  };
}

export function createGame(options: GameOptions): SimState {
  const state: SimState = {
    seed: options.seed >>> 0,
    rngState: seedRng(options.seed),
    time: 0,
    accumulator: 0,
    speed: 1,
    paused: false,
    status: 'playing',
    loseReason: null,
    wave: 0,
    waveTime: 0,
    spawnQueue: [],
    spawnTimer: 0,
    boss: null,
    enemies: [],
    projectiles: [],
    sides: { player: newSide(), ally: newSide() },
    events: [],
    nextUid: 1,
    capLevel: 0,
    freezeTime: 0,
    revivesUsed: 0,
    aiProfile: options.aiProfile ?? 'balanced',
    aiEnabled: options.aiEnabled ?? true,
    aiTimer: AI_FIRST_THINK,
    aiDirective: null,
    aiGambleWave: 0,
  };
  if (options.playerCardLevels) state.sides.player.cardLevels = { ...options.playerCardLevels };
  if (options.insurance) state.sides.player.insurance = options.insurance;
  const relics = (options.equippedRelics ?? []).filter((id) => getRelic(id)).slice(0, RELIC_SLOTS);
  if (relics.length) state.sides.player.relics = Object.fromEntries(relics.map((id) => [id, options.relicLevels?.[id] ?? 1]));
  if (options.event) {
    state.event = options.event;
    const discount = EVENT_RULES[options.event].summonDiscount;
    if (discount) for (const side of [state.sides.player, state.sides.ally]) side.summonDiscount = discount;
  }
  startWave(state, 1);
  return state;
}

export function spawnEnemy(state: SimState, enemyId: string): Enemy {
  const def = getEnemy(enemyId);
  const wave = getWave(Math.max(1, state.wave));
  const hp = def.kind === 'boss' || def.kind === 'miniboss'
    ? leaderHp(wave.index, def.kind) * def.hpScale * (state.event ? EVENT_RULES[state.event].leaderHp : 1)
    : wave.baseHp * WAVE_TUNING.normalHp * def.hpScale;
  const uid = state.nextUid++;
  // Quái vào luân phiên từ 2 góc đối diện để hai bàn công bằng.
  const dist = uid % 2 === 0 ? LANE_LENGTH / 2 : 0;
  const pos = pathPoint(dist);
  const enemy: Enemy = {
    uid, defId: def.id, kind: def.kind, wave: wave.index,
    hp, maxHp: hp, dist, x: pos.x, y: pos.y, speed: def.speed, armor: def.armor,
    slow: 0, slowTime: 0, stunTime: 0, vulnerable: 0, vulnerableTime: 0, armorBreakTime: 0,
    dotDps: 0, dotTime: 0, dotSide: 'player', dead: false,
  };
  state.enemies.push(enemy);
  return enemy;
}

function startWave(state: SimState, index: number): void {
  const wave = getWave(index);
  state.wave = index;
  state.waveTime = 0;
  state.events.push({ type: 'wave_start', wave: index, stage: wave.stage });
  const queue: string[] = [];
  for (const group of wave.groups) for (let i = 0; i < group.count; i++) queue.push(group.enemyId);
  // Quái còn sót của wave trước vẫn được sinh đủ.
  state.spawnQueue.push(...queue);
  const extraMini = state.event && EVENT_RULES[state.event].extraMinis && index >= 8 && (index % 10 === 3 || index % 10 === 8);
  const miniId = wave.miniBossId ?? (extraMini ? getWave(Math.floor(index / 10) * 10 + 5).miniBossId : undefined);
  if (miniId) {
    spawnEnemy(state, miniId);
    state.events.push({ type: 'boss_spawn', wave: index, enemyId: miniId, mini: true });
  }
  if (wave.bossId) {
    const boss = spawnEnemy(state, wave.bossId);
    const spring = state.sides.player.relics?.relic_long_spring;
    const timeLimit = (wave.bossTimeLimit ?? 45) + (spring ? relicValue('relic_long_spring', spring) : 0);
    state.boss = { uid: boss.uid, timeLeft: timeLimit };
    state.events.push({ type: 'boss_spawn', wave: index, enemyId: wave.bossId, mini: false, timeLimit });
  }
}

function finishWave(state: SimState): void {
  const wave = getWave(state.wave);
  const every = state.event ? EVENT_RULES[state.event].stoneEvery : 0;
  const bonus = every && state.wave % every === 0 ? 1 : 0;
  for (const side of [state.sides.player, state.sides.ally]) {
    side.coins += wave.clearCoins;
    side.stones += wave.clearStones + bonus;
  }
  const rust = state.sides.player.relics?.relic_rust_coin;
  if (rust) state.sides.player.coins += relicValue('relic_rust_coin', rust);
}

/** Ấn Chấn Sóng: 1 lần mỗi trận, đẩy lùi, đóng băng ngắn và quét bớt quái thường khi sắp vỡ trận. */
function bastionPulse(state: SimState): void {
  const side = state.sides.player;
  const level = side.relics?.relic_bastion_pulse;
  if (!level || state.enemies.length < PULSE_AT || side.relicUsed?.includes('relic_bastion_pulse')) return;
  (side.relicUsed ??= []).push('relic_bastion_pulse');
  const normals = state.enemies.filter((e) => e.kind === 'normal');
  const gone = new Set(normals.slice(0, Math.ceil((normals.length * relicValue('relic_bastion_pulse', level)) / 100)).map((e) => e.uid));
  state.enemies = state.enemies.filter((e) => !gone.has(e.uid));
  for (const e of state.enemies) {
    e.dist = Math.max(0, e.dist - 4);
    Object.assign(e, pathPoint(e.dist));
  }
  state.freezeTime = Math.max(state.freezeTime, 1.5);
  state.events.push({ type: 'relic_proc', relic: 'relic_bastion_pulse', amount: gone.size });
}

function lose(state: SimState, reason: LoseReason): void {
  state.status = 'lost';
  state.loseReason = reason;
  state.events.push({ type: 'match_lose', wave: state.wave, time: state.time, reason });
}

function updateCap(state: SimState): void {
  bastionPulse(state);
  const alive = state.enemies.length;
  if (alive >= ENEMY_CAP) {
    lose(state, 'overrun');
    return;
  }
  const level = alive >= CAP_CRITICAL ? 2 : alive >= CAP_WARNING ? 1 : 0;
  if (level > state.capLevel) {
    state.events.push({ type: 'cap_warning', level: level === 2 ? 'critical' : 'warning', alive });
    if (state.capLevel === 0) state.events.push({ type: 'ai_emote', emote: 'danger_cap' });
    state.capLevel = level;
  } else if (level === 0 && alive < CAP_WARNING - 10) {
    state.capLevel = 0;
  } else if (level === 1 && alive < CAP_CRITICAL - 5) {
    state.capLevel = 1;
  }
}

function step(state: SimState, dt: number): void {
  state.time += dt;
  state.waveTime += dt;

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.spawnQueue.length > 0) {
    spawnEnemy(state, state.spawnQueue.shift()!);
    state.spawnTimer = getWave(state.wave).spawnInterval;
  }

  stepEnemies(state, dt);
  stepUnits(state, dt);
  stepProjectiles(state, dt);
  state.enemies = state.enemies.filter((e) => !e.dead);

  const wave = getWave(state.wave);
  if (wave.bossId) {
    if (state.boss) {
      if (state.freezeTime <= 0) state.boss.timeLeft -= dt;
      if (state.boss.timeLeft <= 0) {
        state.boss.timeLeft = 0;
        lose(state, 'boss_timeout');
        return;
      }
    } else if (wave.index === WAVE_COUNT) {
      state.status = 'won';
      state.events.push({ type: 'match_win', wave: state.wave, time: state.time });
      return;
    }
  }
  state.freezeTime = Math.max(0, state.freezeTime - dt);

  updateCap(state);
  if (state.status !== 'playing') return;

  const cleared = state.spawnQueue.length === 0 && state.enemies.length === 0 && state.waveTime >= 3;
  const done = wave.bossId ? !state.boss : cleared || state.waveTime >= wave.duration;
  if (done && wave.index < WAVE_COUNT) {
    finishWave(state);
    startWave(state, wave.index + 1);
  }

  if (state.aiEnabled) {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const profile = AI_PROFILES[state.aiProfile];
      state.aiTimer += aiThinkInterval(state, profile);
      aiThink(state, 'ally', profile);
    }
  }
}

/** Lấy và xóa các sự kiện đang chờ (kể cả sự kiện do action sinh ra khi đang pause). */
export function drainEvents(state: SimState): SimEvent[] {
  const events = state.events;
  state.events = [];
  return events;
}

/** Tiến simulation `dt` giây thực (đã nhân tốc độ bên trong), trả về sự kiện mới. */
export function tick(state: SimState, dt: number): SimEvent[] {
  if (!state.paused && state.status === 'playing') {
    state.accumulator += Math.min(MAX_FRAME, Math.max(0, finite(dt))) * state.speed;
    while (state.accumulator >= FIXED_DT - 1e-9 && state.status === 'playing') {
      state.accumulator -= FIXED_DT;
      step(state, FIXED_DT);
    }
  }
  return drainEvents(state);
}

/** Giao lệnh cho Bot AI (null = để Bot tự quyết). Đổi sang lệnh mới thì Bot thả 1 emote và làm ngay. */
export function setAiDirective(state: SimState, directive: AiDirective | null): boolean {
  if (state.status !== 'playing' || state.aiDirective === directive) return false;
  state.aiDirective = directive;
  if (directive) {
    state.events.push({ type: 'ai_emote', emote: directive === 'push' ? 'all_out' : 'save_up' });
    state.aiTimer = Math.min(state.aiTimer, 0.3);
  }
  return true;
}

export function setSpeed(state: SimState, speed: 1 | 2 | 3): void {
  state.speed = speed;
}

export function setPaused(state: SimState, paused: boolean): void {
  state.paused = paused;
}

export function canRevive(state: SimState): boolean {
  return state.status !== 'won' && state.revivesUsed < MAX_REVIVES;
}

/** Phần thưởng Rewarded Ad: đẩy lùi + đóng băng quái, xóa 25% quái thường, +15s nếu đang đánh Boss. */
export function reviveKnockback(state: SimState): { ok: boolean; removed: number; bonusTime: number } {
  if (!canRevive(state)) return { ok: false, removed: 0, bonusTime: 0 };
  state.revivesUsed += 1;
  const normals = state.enemies.filter((e) => e.kind === 'normal');
  const toRemove = new Set(normals.slice(0, Math.ceil(normals.length * 0.25)).map((e) => e.uid));
  state.enemies = state.enemies.filter((e) => !toRemove.has(e.uid));
  for (const e of state.enemies) {
    e.dist = Math.max(0, e.dist - 4);
    Object.assign(e, pathPoint(e.dist));
  }
  state.freezeTime = 3;
  let bonusTime = 0;
  if (state.boss) {
    bonusTime = 15;
    state.boss.timeLeft += bonusTime;
  }
  state.status = 'playing';
  state.loseReason = null;
  state.capLevel = state.enemies.length >= CAP_CRITICAL ? 2 : state.enemies.length >= CAP_WARNING ? 1 : 0;
  state.events.push({ type: 'revive', removed: toRemove.size, bonusTime });
  return { ok: true, removed: toRemove.size, bonusTime };
}
