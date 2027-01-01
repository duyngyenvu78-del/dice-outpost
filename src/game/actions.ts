// Mọi thao tác của người chơi. Đồng Đội AI và bot cân bằng dùng đúng các hàm này.
import { CELL_COUNT } from './path.ts';
import { nextFloat, pick } from './rng.ts';
import { RECIPES, countUnit } from './recipes.ts';
import { getUnit, unitsOfRarity } from './units.ts';
import { checkBounties } from './bounties.ts';
import { relicValue } from './relics.ts';
import type {
  ActionFail, ActionResult, BoardCell, GambleTier, GambleTierId, Side, SideState, SimState, UnitDef, UnitRarity, UpgradeTrack,
} from './types.ts';

export const STACK_MAX = 3;
export const ECONOMY = {
  startCoins: 120,
  startStones: 2,
  summonBase: 20,
  summonStep: 2,
} as const;

/** Tỷ lệ triệu hồi (%), tổng bằng 100. */
export const SUMMON_ODDS: readonly { rarity: UnitRarity; percent: number }[] = [
  { rarity: 'common', percent: 74 },
  { rarity: 'rare', percent: 20 },
  { rarity: 'epic', percent: 5 },
  { rarity: 'legendary', percent: 1 },
];

export const GAMBLE_TIERS: Record<GambleTierId, GambleTier> = {
  safe: { id: 'safe', name: 'Cược Chắc', stoneCost: 1, chance: 0.6, rarity: 'rare', pity: 3, consolationCoins: 15 },
  risky: { id: 'risky', name: 'Cược Liều', stoneCost: 1, chance: 0.2, rarity: 'epic', pity: 8, consolationCoins: 10 },
  all_in: { id: 'all_in', name: 'Tất Tay', stoneCost: 2, chance: 0.1, rarity: 'legendary', pity: 14, consolationCoins: 20, consolationUnit: true },
};

export const SELL_VALUE: Record<UnitRarity, { coins: number; stones: number }> = {
  common: { coins: 12, stones: 0 },
  rare: { coins: 0, stones: 1 },
  epic: { coins: 0, stones: 2 },
  legendary: { coins: 0, stones: 4 },
  mythic: { coins: 0, stones: 8 },
};

export const UPGRADES: Record<UpgradeTrack, { currency: 'coins' | 'stones'; maxLevel: number; bonus: number; cost: (level: number) => number }> = {
  common_rare: { currency: 'coins', maxLevel: 30, bonus: 0.22, cost: (l) => 40 + 30 * l },
  epic: { currency: 'stones', maxLevel: 15, bonus: 0.3, cost: (l) => 1 + Math.floor(l / 2) },
  legendary_mythic: { currency: 'stones', maxLevel: 15, bonus: 0.25, cost: (l) => 2 + Math.floor(l / 2) },
};

const NEXT_RARITY: Partial<Record<UnitRarity, UnitRarity>> = { common: 'rare', rare: 'epic', epic: 'legendary' };

export function trackOf(rarity: UnitRarity): UpgradeTrack {
  if (rarity === 'common' || rarity === 'rare') return 'common_rare';
  return rarity === 'epic' ? 'epic' : 'legendary_mythic';
}

export function emptyCell(): BoardCell {
  return { unitId: null, count: 0, cooldown: 0, diceTimer: 0 };
}

export function summonCost(side: SideState): number {
  // Lông Cú: trong N lượt đầu giá chỉ tăng 1 thay vì 2.
  const feather = side.relics?.relic_owl_feather;
  const eased = feather ? Math.min(side.summonCount, relicValue('relic_owl_feather', feather)) : 0;
  return ECONOMY.summonBase - (side.summonDiscount ?? 0) + ECONOMY.summonStep * side.summonCount - eased;
}

export function firstEmptyCell(board: readonly BoardCell[]): number {
  return board.findIndex((c) => !c.unitId);
}

export function maxStack(unit: UnitDef): number {
  return unit.rarity === 'mythic' ? 1 : STACK_MAX;
}

function stackableCell(board: readonly BoardCell[], unit: UnitDef): number {
  return board.findIndex((c) => c.unitId === unit.id && c.count < maxStack(unit));
}

/** Đặt 1 quân: ưu tiên chồng lên ô cùng loại còn chỗ, rồi tới `preferred`, rồi ô trống đầu tiên. Trả -1 nếu hết chỗ. */
export function placeUnit(side: SideState, unitId: string, preferred = -1): number {
  const unit = getUnit(unitId);
  let index = stackableCell(side.board, unit);
  if (index >= 0) {
    (side.board[index] as BoardCell).count += 1;
    return index;
  }
  index = preferred >= 0 && !side.board[preferred]?.unitId ? preferred : firstEmptyCell(side.board);
  if (index < 0) return -1;
  side.board[index] = { unitId, count: 1, cooldown: 0.3, diceTimer: 0 };
  return index;
}

function removeOne(side: SideState, index: number): void {
  const cell = side.board[index] as BoardCell;
  cell.count -= 1;
  if (cell.count <= 0) side.board[index] = emptyCell();
}

const fail = (reason: ActionFail): ActionResult => ({ ok: false, reason });
const validCell = (i: number): boolean => Number.isInteger(i) && i >= 0 && i < CELL_COUNT;

export function summon(state: SimState, sideId: Side): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  const side = state.sides[sideId];
  const cost = summonCost(side);
  if (side.coins < cost) return fail('not_enough_coins');
  // Đòi một ô trống để không thể "quay lại" kết quả ngẫu nhiên khi bàn đã đầy.
  if (firstEmptyCell(side.board) < 0) return fail('board_full');

  let roll = nextFloat(state) * 100;
  let rarity: UnitRarity = 'common';
  for (const odds of SUMMON_ODDS) {
    if (roll < odds.percent) { rarity = odds.rarity; break; }
    roll -= odds.percent;
  }
  const unit = pick(state, unitsOfRarity(rarity));
  side.coins -= cost;
  side.summonCount += 1;
  side.stats.summons += 1;
  const cell = placeUnit(side, unit.id);
  state.events.push({ type: 'summon', side: sideId, unitId: unit.id, cell });
  if (sideId === 'ally' && rarity === 'legendary') state.events.push({ type: 'ai_emote', emote: 'lucky_pull' });
  checkBounties(state, sideId);
  return { ok: true, cell, unitId: unit.id };
}

export function gamble(state: SimState, sideId: Side, tierId: GambleTierId): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  const side = state.sides[sideId];
  const tier = GAMBLE_TIERS[tierId];
  if (side.stones < tier.stoneCost) return fail('not_enough_stones');
  const hasEmpty = firstEmptyCell(side.board) >= 0;
  const candidates = unitsOfRarity(tier.rarity).filter((u) => hasEmpty || stackableCell(side.board, u) >= 0);
  if (candidates.length === 0) return fail('board_full');

  side.stones -= tier.stoneCost;
  side.stats.gambles += 1;
  const silver = tierId === 'safe' ? side.relics?.relic_silver_die : undefined;
  const pity = side.pity[tierId] >= tier.pity - (silver ? 1 : 0);
  const hit = nextFloat(state) < tier.chance || pity;
  if (hit) {
    side.pity[tierId] = 0;
    const unit = pick(state, candidates);
    const cell = placeUnit(side, unit.id);
    state.events.push({ type: 'gamble_hit', side: sideId, tier: tierId, unitId: unit.id, cell, pity });
    if (sideId === 'ally' && tier.rarity !== 'rare') state.events.push({ type: 'ai_emote', emote: 'lucky_pull' });
    checkBounties(state, sideId);
    return { ok: true, cell, unitId: unit.id };
  }

  side.pity[tierId] += 1;
  // Bảo hiểm đặc quyền: hoàn 1 Đá cho lượt xịt, không đụng tỷ lệ trúng.
  const refund = (side.insurance ?? 0) > 0;
  if (refund) {
    side.insurance = side.insurance! - 1;
    side.stones += 1;
  }
  if (silver) side.coins += relicValue('relic_silver_die', silver);
  const cup = tierId === 'all_in' ? side.relics?.relic_lucky_cup : undefined;
  if (cup && !side.relicUsed?.includes('relic_lucky_cup')) {
    (side.relicUsed ??= []).push('relic_lucky_cup');
    side.stones += 1;
    side.coins += relicValue('relic_lucky_cup', cup);
    state.events.push({ type: 'relic_proc', relic: 'relic_lucky_cup', amount: 1 });
  }
  if (tier.consolationUnit && hasEmpty) {
    const unit = pick(state, unitsOfRarity('common'));
    const cell = placeUnit(side, unit.id);
    state.events.push({ type: 'gamble_miss', side: sideId, tier: tierId, coins: 0, unitId: unit.id, refund });
    checkBounties(state, sideId);
    return { ok: true, cell, unitId: unit.id };
  }
  side.coins += tier.consolationCoins;
  state.events.push({ type: 'gamble_miss', side: sideId, tier: tierId, coins: tier.consolationCoins, refund });
  return { ok: true };
}

export function canMerge(cell: BoardCell | undefined): boolean {
  if (!cell?.unitId || cell.count < STACK_MAX) return false;
  return NEXT_RARITY[getUnit(cell.unitId).rarity] !== undefined;
}

export function merge(state: SimState, sideId: Side, index: number): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  if (!validCell(index)) return fail('invalid_cell');
  const side = state.sides[sideId];
  const cell = side.board[index] as BoardCell;
  if (!cell.unitId) return fail('empty_cell');
  const next = NEXT_RARITY[getUnit(cell.unitId).rarity];
  if (!next) return fail('not_mergeable');
  if (cell.count < STACK_MAX) return fail('not_enough_stack');

  const fromId = cell.unitId;
  const result = pick(state, unitsOfRarity(next));
  side.board[index] = emptyCell();
  const placed = placeUnit(side, result.id, index);
  side.stats.merges += 1;
  state.events.push({ type: 'merge', side: sideId, fromId, unitId: result.id, cell: placed });
  checkBounties(state, sideId);
  return { ok: true, cell: placed, unitId: result.id };
}

export function sell(state: SimState, sideId: Side, index: number, options: { confirmMythic?: boolean } = {}): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  if (!validCell(index)) return fail('invalid_cell');
  const side = state.sides[sideId];
  const cell = side.board[index] as BoardCell;
  if (!cell.unitId) return fail('empty_cell');
  const unit = getUnit(cell.unitId);
  if (unit.rarity === 'mythic' && !options.confirmMythic) return fail('need_confirm');
  const value = SELL_VALUE[unit.rarity];
  removeOne(side, index);
  const lens = unit.rarity === 'common' ? side.relics?.relic_merchant_lens : undefined;
  const coins = lens ? Math.round(value.coins * (1 + relicValue('relic_merchant_lens', lens) / 100)) : value.coins;
  side.coins += coins;
  side.stones += value.stones;
  side.stats.sold += 1;
  state.events.push({ type: 'sell', side: sideId, unitId: unit.id, coins, stones: value.stones });
  checkBounties(state, sideId);
  return { ok: true, cell: index, unitId: unit.id };
}

export function upgradeCost(side: SideState, track: UpgradeTrack): number {
  return UPGRADES[track].cost(side.upgrades[track]);
}

export function upgrade(state: SimState, sideId: Side, track: UpgradeTrack): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  const side = state.sides[sideId];
  const def = UPGRADES[track];
  if (side.upgrades[track] >= def.maxLevel) return fail('max_level');
  const cost = upgradeCost(side, track);
  if (def.currency === 'coins') {
    if (side.coins < cost) return fail('not_enough_coins');
    side.coins -= cost;
  } else {
    if (side.stones < cost) return fail('not_enough_stones');
    side.stones -= cost;
  }
  side.upgrades[track] += 1;
  side.stats.upgrades += 1;
  state.events.push({ type: 'upgrade', side: sideId, track, level: side.upgrades[track] });
  checkBounties(state, sideId);
  return { ok: true };
}

/** Đổi chỗ 2 ô. Nếu hai ô cùng một loại quân thì dồn stack vào ô đích. */
export function moveUnit(state: SimState, sideId: Side, from: number, to: number): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  if (!validCell(from) || !validCell(to) || from === to) return fail('invalid_cell');
  const side = state.sides[sideId];
  const a = side.board[from] as BoardCell;
  const b = side.board[to] as BoardCell;
  if (!a.unitId) return fail('empty_cell');
  if (a.unitId === b.unitId && b.count < maxStack(getUnit(a.unitId))) {
    const moved = Math.min(a.count, STACK_MAX - b.count);
    b.count += moved;
    a.count -= moved;
    if (a.count <= 0) side.board[from] = emptyCell();
  } else {
    side.board[from] = b;
    side.board[to] = a;
  }
  state.events.push({ type: 'move', side: sideId, from, to });
  return { ok: true, cell: to };
}

export function forgeMythic(state: SimState, sideId: Side, recipeId: string): ActionResult {
  if (state.status !== 'playing') return fail('not_playing');
  const side = state.sides[sideId];
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return fail('missing_ingredients');
  if (recipe.ingredients.some((id) => countUnit(side.board, id) === 0)) return fail('missing_ingredients');

  // Lấy từ stack nhỏ nhất để giải phóng được nhiều ô nhất.
  const sources = recipe.ingredients.map((id) =>
    side.board
      .map((cell, index) => ({ cell, index }))
      .filter((e) => e.cell.unitId === id)
      .sort((x, y) => x.cell.count - y.cell.count)[0]!,
  );
  const freed = sources.find((s) => s.cell.count === 1)?.index ?? -1;
  if (freed < 0 && firstEmptyCell(side.board) < 0) return fail('board_full');

  for (const source of sources) removeOne(side, source.index);
  const target = freed >= 0 ? freed : firstEmptyCell(side.board);
  side.board[target] = { unitId: recipe.resultId, count: 1, cooldown: 0.3, diceTimer: 0 };
  side.stats.forged += 1;
  state.events.push({ type: 'forge_mythic', side: sideId, unitId: recipe.resultId, cell: target });
  const seal = side.relics?.relic_forge_seal;
  if (seal) {
    side.stones += 1;
    side.coins += relicValue('relic_forge_seal', seal);
    state.events.push({ type: 'relic_proc', relic: 'relic_forge_seal', amount: 1 });
  }
  if (sideId === 'ally') state.events.push({ type: 'ai_emote', emote: 'forged_mythic' });
  checkBounties(state, sideId);
  return { ok: true, cell: target, unitId: recipe.resultId };
}
