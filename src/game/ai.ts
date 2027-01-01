// Đồng Đội AI: chơi thật bằng đúng các action của người chơi, không gian lận tài nguyên.
import {
  UPGRADES, canMerge, firstEmptyCell, forgeMythic, gamble, merge, moveUnit, sell, summon, summonCost, upgrade, upgradeCost,
} from './actions.ts';
import { COLS, CELL_COUNT } from './path.ts';
import { RECIPES, countUnit, recipeProgress } from './recipes.ts';
import { getUnit } from './units.ts';
import type { AiProfile, AiProfileId, BoardCell, RecipeDef, Side, SimState, UnitRarity } from './types.ts';

export const AI_PROFILES: Record<AiProfileId, AiProfile> = {
  balanced: { id: 'balanced', name: 'Cân Bằng', thinkInterval: 2, diggerTarget: 3, supportBias: 1, upgradeBias: 1.6, stoneReserve: 2, mythicCopies: 1, forgeDeadline: 35 },
  miner: { id: 'miner', name: 'Thợ Mỏ', thinkInterval: 2, diggerTarget: 6, supportBias: 0, upgradeBias: 1.4, stoneReserve: 2, mythicCopies: 1, forgeDeadline: 35 },
  support: { id: 'support', name: 'Hỗ Trợ', thinkInterval: 2, diggerTarget: 2, supportBias: 3, upgradeBias: 1.6, stoneReserve: 2, mythicCopies: 1, forgeDeadline: 35 },
};

const RARITY_RANK: Record<UnitRarity, number> = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };
const SUPPORT_IDS = new Set(['chime_scout', 'frost_prism', 'banner_drummer']);

/** Công thức đang theo đuổi: chưa có Thần Thoại đó trên sân, tiến độ cao nhất trước. */
function goals(board: readonly BoardCell[], copies: number): RecipeDef[] {
  return RECIPES.filter((r) => countUnit(board, r.resultId) < copies)
    .map((r) => recipeProgress(board, r))
    .sort((a, b) => b.percent - a.percent)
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
  return remaining <= 0 && goals(board, profile.mythicCopies).some((r) => r.ingredients.includes(unitId));
}

function tryMerge(state: SimState, sideId: Side, profile: AiProfile): void {
  const board = state.sides[sideId].board;
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = board[i] as BoardCell;
    if (!canMerge(cell)) continue;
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

function tryGamble(state: SimState, sideId: Side, profile: AiProfile): void {
  const side = state.sides[sideId];
  const strong = hasRarity(side.board, 'legendary', 'mythic');
  // Có quân xịn thì để dành đá nâng cấp, chỉ cược phần dư.
  const reserve = strong && state.wave > 20 ? profile.stoneReserve + 3 : 0;
  const spare = side.stones - reserve;
  if (spare < 1) return;
  const overdue = side.stats.forged === 0 && state.wave >= profile.forgeDeadline - 12;
  if (state.wave < 8) gamble(state, sideId, 'safe');
  else if (state.wave < 18 || overdue) gamble(state, sideId, 'risky');
  else if (spare >= 2) gamble(state, sideId, 'all_in');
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

export function aiThink(state: SimState, sideId: Side, profile: AiProfile): void {
  if (state.status !== 'playing') return;
  const side = state.sides[sideId];
  tryForge(state, sideId, profile.mythicCopies);
  tryMerge(state, sideId, profile);
  makeRoom(state, sideId, profile);
  tryUpgrade(state, sideId, profile);
  for (let i = 0; i < 4 && side.coins >= summonCost(side) && firstEmptyCell(side.board) >= 0; i++) summon(state, sideId);
  // Bán 1 quân thừa sớm để nhận nhiệm vụ đầu tiên.
  if (side.stats.sold === 0 && side.summonCount >= 6) {
    const spare = side.board.findIndex((c) => c.unitId && c.count >= 2 && getUnit(c.unitId).rarity === 'common' && c.unitId !== 'copper_digger');
    if (spare >= 0) sell(state, sideId, spare);
  }
  tryGamble(state, sideId, profile);
  tryForge(state, sideId, profile.mythicCopies);
  tryArrange(state, sideId);
}
