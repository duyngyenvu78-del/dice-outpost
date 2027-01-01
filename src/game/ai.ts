// Bot AI đồng đội: chơi thật bằng đúng các action của người chơi, không gian lận tài nguyên.
import {
  UPGRADES, canMerge, firstEmptyCell, forgeMythic, gamble, merge, moveUnit, sell, summon, summonCost, upgrade, upgradeCost,
} from './actions.ts';
import { COLS, CELL_COUNT } from './path.ts';
import { RECIPES, countUnit, recipeProgress } from './recipes.ts';
import { getUnit } from './units.ts';
import type { AiDirective, AiProfile, AiProfileId, BoardCell, RecipeDef, Side, SimState, UnitRarity } from './types.ts';

export const AI_PROFILES: Record<AiProfileId, AiProfile> = {
  balanced: { id: 'balanced', name: 'Cân Bằng', thinkInterval: 2, diggerTarget: 3, supportBias: 1, upgradeBias: 1.6, stoneReserve: 2, mythicCopies: 1, forgeDeadline: 35 },
  miner: { id: 'miner', name: 'Đào Xu', thinkInterval: 2, diggerTarget: 6, supportBias: 0, upgradeBias: 1.4, stoneReserve: 2, mythicCopies: 1, forgeDeadline: 35 },
  support: { id: 'support', name: 'Hỗ Trợ', thinkInterval: 2, diggerTarget: 2, supportBias: 3, upgradeBias: 1.6, stoneReserve: 2, mythicCopies: 1, forgeDeadline: 35 },
};

const RARITY_RANK: Record<UnitRarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };
const SUPPORT_IDS = new Set(['chime_scout', 'frost_prism', 'banner_drummer']);

// ---- Hãm nhịp đầu trận (chỉ bên Bot AI; luật, giá và tỷ lệ y hệt người chơi) ----
/** Giây chờ trước quyết định đầu tiên: không dốc vốn ngay giây 0. */
export const AI_FIRST_THINK = 2.5;
export const AI_EARLY_WAVES = 5;
const EARLY_THINK_FACTOR = 1.75;
/** Tổng số lượt triệu hồi tối đa Bot tự cho phép tới hết wave 1..5. */
export const AI_EARLY_SUMMON_CAP: readonly number[] = [3, 4, 7, 10, 13];
/** Trước wave này Bot không cược; tới hết `AI_PACED_GAMBLE_WAVE` cược tối đa 1 lượt/wave. */
export const AI_FIRST_GAMBLE_WAVE = 4;
export const AI_PACED_GAMBLE_WAVE = 8;
/** Bằng CAP_WARNING của sim (không import ngược để tránh vòng). */
const DANGER_ENEMIES = 75;
/** Lệnh Tích Lũy: đủ Thợ Đào rồi thì giữ lại chừng này Xu. */
const ECONOMY_BANK = 150;

/** Đang đánh Boss hoặc quái sắp tràn: bỏ mọi giới hạn nhịp. */
const inDanger = (state: SimState): boolean => state.boss !== null || state.enemies.length >= DANGER_ENEMIES;

export function aiThinkInterval(state: SimState, profile: AiProfile): number {
  if (state.aiDirective === 'push') return 1;
  return state.wave <= AI_EARLY_WAVES && !inDanger(state) ? profile.thinkInterval * EARLY_THINK_FACTOR : profile.thinkInterval;
}

/** Tính cách đã chỉnh theo lệnh đang bật. */
function planFor(state: SimState, profile: AiProfile, directive: AiDirective | null): AiProfile {
  if (directive === 'economy') return { ...profile, diggerTarget: Math.max(5, profile.diggerTarget), upgradeBias: profile.upgradeBias * 0.7 };
  if (directive === 'push') {
    return { ...profile, diggerTarget: 2, upgradeBias: profile.upgradeBias * 1.3, stoneReserve: 0, mythicCopies: 4, forgeDeadline: state.wave };
  }
  return profile;
}

/** Công thức đang theo đuổi: chưa có Thần Thoại đó trên sân, tiến độ cao nhất trước. */
function goals(board: readonly BoardCell[], profile: AiProfile): RecipeDef[] {
  // Hỗ Trợ nghiêng hẳn về Vua Băng (Thần Thoại khống chế).
  const lean = (r: RecipeDef): number => (profile.id === 'support' && r.resultId === 'myth_glacier_king' ? 50 : 0);
  return RECIPES.filter((r) => countUnit(board, r.resultId) < profile.mythicCopies)
    .map((r) => recipeProgress(board, r))
    .sort((a, b) => b.percent + lean(b.recipe) - a.percent - lean(a.recipe))
    .slice(0, 2)
    .map((p) => p.recipe);
}

function tryForge(state: SimState, sideId: Side, copies: number): void {
  for (const recipe of RECIPES) {
    const board = state.sides[sideId].board;
    if (countUnit(board, recipe.resultId) >= copies) continue;
    if (recipe.ingredients.every((id) => countUnit(board, id) > 0)) forgeMythic(state, sideId, recipe.id);
  }
}

function emptyCount(board: readonly BoardCell[]): number {
  return board.reduce((n, c) => n + (c.unitId ? 0 : 1), 0);
}

/** true nếu nên giữ quân này (nguyên liệu duy nhất của công thức đang theo, hoặc Thợ Đào đầu trận). */
function keepForPlan(state: SimState, sideId: Side, profile: AiProfile, unitId: string, removing: number): boolean {
  const board = state.sides[sideId].board;
  const remaining = countUnit(board, unitId) - removing;
  if (unitId === 'copper_digger' && state.wave <= 35) return remaining < profile.diggerTarget;
  if (profile.id === 'support' && SUPPORT_IDS.has(unitId)) return remaining < 2;
  return remaining <= 0 && goals(board, profile).some((r) => r.ingredients.includes(unitId));
}

function tryMerge(state: SimState, sideId: Side, profile: AiProfile): void {
  const board = state.sides[sideId].board;
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i] as BoardCell;
    if (!canMerge(cell)) continue;
    // Đào Xu giữ nguyên dàn Thợ Đào dù bàn chật, không vội hợp nhất mất.
    if (profile.id === 'miner' && cell.unitId === 'copper_digger' && state.wave <= 35 && countUnit(board, 'copper_digger') <= profile.diggerTarget) continue;
    const roomy = emptyCount(board) >= 3;
    if (roomy && keepForPlan(state, sideId, profile, cell.unitId!, cell.count)) continue;
    merge(state, sideId, i);
  }
}

/** Bàn đầy: bán quân yếu nhất không cần cho kế hoạch. */
function makeRoom(state: SimState, sideId: Side, profile: AiProfile): void {
  const board = state.sides[sideId].board;
  if (firstEmptyCell(board) >= 0) return;
  const candidates = board
    .map((cell, index) => ({ cell, index, unit: getUnit(cell.unitId!) }))
    .filter((e) => e.unit.rarity !== 'mythic' && RARITY_RANK[e.unit.rarity] <= (state.wave > 25 ? 1 : 0))
    .map((e) => ({
      ...e,
      score: RARITY_RANK[e.unit.rarity] * 10 + e.cell.count +
        (keepForPlan(state, sideId, profile, e.unit.id, e.cell.count) ? 20 : 0) +
        (SUPPORT_IDS.has(e.unit.id) ? profile.supportBias : 0),
    }))
    .sort((a, b) => a.score - b.score);
  const victim = candidates[0];
  if (!victim) return;
  for (let n = victim.cell.count; n > 0; n--) sell(state, sideId, victim.index);
}

function hasRarity(board: readonly BoardCell[], ...rarities: UnitRarity[]): boolean {
  return board.some((c) => c.unitId && rarities.includes(getUnit(c.unitId).rarity));
}

function tryUpgrade(state: SimState, sideId: Side, profile: AiProfile): void {
  const side = state.sides[sideId];
  const bias = profile.upgradeBias * (state.wave >= 25 ? 2 : 1);
  if (hasRarity(side.board, 'common', 'rare') && upgradeCost(side, 'common_rare') <= summonCost(side) * bias &&
      side.upgrades.common_rare < UPGRADES.common_rare.maxLevel) {
    upgrade(state, sideId, 'common_rare');
  }
  if (hasRarity(side.board, 'legendary', 'mythic')) upgrade(state, sideId, 'legendary_mythic');
  else if (hasRarity(side.board, 'epic') && side.stones > profile.stoneReserve) upgrade(state, sideId, 'epic');
}

function tryGamble(state: SimState, sideId: Side, profile: AiProfile, directive: AiDirective | null): void {
  const side = state.sides[sideId];
  if (directive === 'push') {
    // Dốc hết Đá: ưu tiên mức cược cao nhất còn đủ trả.
    for (let i = 0; i < 12 && side.stones >= 1; i++) {
      const tier = side.stones >= 2 && state.wave >= 8 ? 'all_in' : state.wave >= 4 ? 'risky' : 'safe';
      if (!gamble(state, sideId, tier).ok) {
        makeRoom(state, sideId, profile);
        if (!gamble(state, sideId, tier).ok) return;
      }
    }
    return;
  }
  const paced = sideId === 'ally' && !inDanger(state);
  if (directive === 'economy') {
    // Để dành Đá: chỉ cược an toàn phần dư, mỗi wave 1 lượt.
    if (side.stones > 4 && state.wave >= AI_FIRST_GAMBLE_WAVE && state.aiGambleWave !== state.wave && gamble(state, sideId, 'safe').ok) {
      state.aiGambleWave = state.wave;
    }
    return;
  }
  if (paced && (state.wave < AI_FIRST_GAMBLE_WAVE || (state.wave <= AI_PACED_GAMBLE_WAVE && state.aiGambleWave === state.wave))) return;
  const strong = hasRarity(side.board, 'legendary', 'mythic');
  // Có quân xịn thì để dành đá nâng cấp, chỉ cược phần dư.
  const reserve = strong && state.wave > 20 ? profile.stoneReserve + 3 : 0;
  const spare = side.stones - reserve;
  if (spare < 1) return;
  const overdue = side.stats.forged === 0 && state.wave >= profile.forgeDeadline - 12;
  const tier = state.wave < 8 ? 'safe' : state.wave < 18 || overdue ? 'risky' : spare >= 2 ? 'all_in' : null;
  if (tier && gamble(state, sideId, tier).ok && sideId === 'ally') state.aiGambleWave = state.wave;
}

function trySummon(state: SimState, sideId: Side, profile: AiProfile, directive: AiDirective | null): void {
  const side = state.sides[sideId];
  const early = sideId === 'ally' && directive !== 'push' && state.wave <= AI_EARLY_WAVES && !inDanger(state);
  const limit = directive === 'push' ? CELL_COUNT : early ? 1 : 4;
  for (let i = 0; i < limit; i++) {
    if (early && side.summonCount >= AI_EARLY_SUMMON_CAP[state.wave - 1]!) return;
    if (directive === 'economy' && !inDanger(state) && countUnit(side.board, 'copper_digger') >= profile.diggerTarget &&
        side.coins < summonCost(side) + ECONOMY_BANK) return;
    if (directive === 'push' && firstEmptyCell(side.board) < 0) {
      tryForge(state, sideId, profile.mythicCopies);
      tryMerge(state, sideId, profile);
      makeRoom(state, sideId, profile);
    }
    if (!summon(state, sideId).ok) return;
  }
}

/** Giá trị đặt ở hàng sát đường: tầm ngắn và mạnh được ưu tiên ra trước. */
function frontScore(cell: BoardCell): number {
  if (!cell.unitId) return -1;
  const unit = getUnit(cell.unitId);
  if (unit.id === 'copper_digger' || unit.id === 'banner_drummer') return 0;
  const power = unit.attack.damage * unit.attack.rate * cell.count;
  return (power * 10) / unit.attack.range;
}

function tryArrange(state: SimState, sideId: Side): void {
  const board = state.sides[sideId].board;
  // Cột giữa trước, rồi mới tới hàng sau.
  const order: number[] = [];
  for (let row = 0; row * COLS < CELL_COUNT; row++) for (const col of [2, 3, 1, 4, 0, 5]) order.push(row * COLS + col);
  for (let k = 0; k < order.length; k++) {
    const slot = order[k]!;
    let best = slot;
    for (let j = k + 1; j < order.length; j++) {
      const other = order[j]!;
      if (frontScore(board[other]!) > frontScore(board[best]!) * 1.05 + 0.01) best = other;
    }
    if (best !== slot && board[best]!.unitId !== board[slot]!.unitId) {
      moveUnit(state, sideId, best, slot);
      return;
    }
  }
}

export function aiThink(state: SimState, sideId: Side, base: AiProfile): void {
  if (state.status !== 'playing') return;
  const side = state.sides[sideId];
  // Lệnh nhanh chỉ dành cho Bot AI.
  const directive = sideId === 'ally' ? state.aiDirective : null;
  const profile = planFor(state, base, directive);
  tryForge(state, sideId, profile.mythicCopies);
  tryMerge(state, sideId, profile);
  makeRoom(state, sideId, profile);
  tryUpgrade(state, sideId, profile);
  trySummon(state, sideId, profile, directive);
  // Bán 1 quân thừa sớm để nhận nhiệm vụ đầu tiên.
  if (side.stats.sold === 0 && side.summonCount >= 6) {
    const spare = side.board.findIndex((c) => c.unitId && c.count >= 2 && getUnit(c.unitId).rarity === 'common' && c.unitId !== 'copper_digger');
    if (spare >= 0) sell(state, sideId, spare);
  }
  tryGamble(state, sideId, profile, directive);
  // Dồn Lực: Xu an ủi / thưởng nhiệm vụ vừa về cũng đem triệu hồi luôn.
  if (directive === 'push') trySummon(state, sideId, profile, directive);
  tryForge(state, sideId, profile.mythicCopies);
  tryArrange(state, sideId);
}
