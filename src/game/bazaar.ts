// Rương Định Hướng Công Thức, Quầy Đổi Mảnh Dư, đổi Đá lấy Chìa / điểm Vé Mùa / mảnh, Đổi Thành Tựu. Thuần TS.
import {
  CARD_MAX_LEVEL, addShards, bumpQuests, emptyBundle, grant, upgradeCardCost, weekKey, type ChestTier, type RewardBundle, type Rng,
} from './meta.ts';
import { RECIPES } from './recipes.ts';
import { PASS_PLUS_TIERS, PASS_STEP, PASS_TIERS, SKINS, addPassXp, owns, type ShopSave } from './shop.ts';
import { BASE_UNITS, getUnit } from './units.ts';
import { mulberry32 } from './rng.ts';
import type { UnitRarity } from './types.ts';

const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;

// ------------------------------------------------ Rương Định Hướng Công Thức

export const RECIPE_CHEST = { price: 240, coins: [250, 400] as const, packs: 3, pity: 5 };
export const RECIPE_AMOUNT: Record<UnitRarity, number> = { common: 8, rare: 6, epic: 4, legendary: 2, mythic: 0 };
/** % mỗi gói mảnh rơi đúng nguyên liệu: gấp đôi tỷ lệ tự nhiên 3/14. */
export const RECIPE_HIT = Math.round((2 * 3 * 100) / BASE_UNITS.length);

export function buyRecipeChest(save: ShopSave, recipeId: string, today: string, rng: Rng): RewardBundle | null {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || save.gems < RECIPE_CHEST.price) return null;
  save.gems -= RECIPE_CHEST.price;
  const forced = save.pityRecipe + 1 >= RECIPE_CHEST.pity;
  const others = BASE_UNITS.filter((u) => !recipe.ingredients.includes(u.id)).map((u) => u.id);
  const ids = Array.from({ length: RECIPE_CHEST.packs }, (_, i) =>
    forced ? recipe.ingredients[i]! : rng() * 100 < RECIPE_HIT ? pick(recipe.ingredients, rng) : pick(others, rng));
  const bundle: RewardBundle = { ...emptyBundle(), coins: RECIPE_CHEST.coins[0] + Math.floor(rng() * (RECIPE_CHEST.coins[1] - RECIPE_CHEST.coins[0] + 1)) };
  for (const id of ids) addShards(bundle.shards, id, RECIPE_AMOUNT[getUnit(id).rarity]);
  save.pityRecipe = forced ? 0 : save.pityRecipe + 1;
  grant(save, bundle);
  bumpQuests(save, today, { chests: 1, cardOrChest: 1 });
  return bundle;
}

// ------------------------------------------------ Quầy Đổi Mảnh Dư

/** Mảnh dư = phần vượt quá số cần cho cấp kế tiếp (tối đa cấp thì dư tất cả). */
export function spareShards(save: ShopSave, unitId: string): number {
  const level = save.cardLevels[unitId] ?? 1;
  const need = level >= CARD_MAX_LEVEL ? 0 : upgradeCardCost(unitId, level)?.shards ?? 0;
  return Math.max(0, (save.cardShards[unitId] ?? 0) - need);
}

export const EXCHANGE_LIMIT = 3;

export interface ExchangeOffer {
  id: 'key_stone' | 'gems' | 'key_jade' | 'shard';
  shards: number;
  coins: number;
  /** Bậc mảnh được nhận vào; rỗng = mọi bậc. */
  from: UnitRarity[];
  give: { gems?: number; key?: ChestTier; unitId?: string; amount: number };
}

/** 4 ô, đổi lượng và tướng mục tiêu theo tuần. */
export function exchangeOffers(today: string): ExchangeOffer[] {
  const week = weekKey(today);
  let seed = 0;
  for (const ch of week) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rng = mulberry32(seed);
  const target = pick(BASE_UNITS.filter((u) => u.rarity === 'epic' || u.rarity === 'legendary'), rng);
  const step = (base: number) => base + 2 * Math.floor(rng() * 3);
  return [
    { id: 'key_stone', shards: step(8), coins: 300, from: ['common', 'rare'], give: { key: 'stone', amount: 1 } },
    { id: 'gems', shards: step(8), coins: 600, from: ['rare', 'epic'], give: { gems: 25, amount: 25 } },
    { id: 'key_jade', shards: step(12), coins: 800, from: [], give: { key: 'jade', amount: 1 } },
    { id: 'shard', shards: step(10), coins: 500, from: [], give: { unitId: target.id, amount: target.rarity === 'epic' ? 6 : 3 } },
  ];
}

/** Đơn vị đang dư nhiều nhất đủ để đổi ô này; '' = chưa đủ. */
export function exchangeSource(save: ShopSave, offer: ExchangeOffer): string {
  return BASE_UNITS.filter((u) => (!offer.from.length || offer.from.includes(u.rarity)) && u.id !== offer.give.unitId && spareShards(save, u.id) >= offer.shards)
    .sort((a, b) => spareShards(save, b.id) - spareShards(save, a.id))[0]?.id ?? '';
}

export const exchangeLeft = (save: ShopSave, id: ExchangeOffer['id'], today: string): number =>
  Math.max(0, EXCHANGE_LIMIT - (weekKey(today) > save.exchange.week ? 0 : save.exchange.counts[id] ?? 0));

export function exchangeShards(save: ShopSave, id: ExchangeOffer['id'], today: string): boolean {
  const offer = exchangeOffers(today).find((o) => o.id === id);
  const source = offer ? exchangeSource(save, offer) : '';
  if (!offer || !source || save.coins < offer.coins || !exchangeLeft(save, id, today)) return false;
  save.coins -= offer.coins;
  save.cardShards[source] = (save.cardShards[source] ?? 0) - offer.shards;
  if (offer.give.gems) save.gems += offer.give.gems;
  else if (offer.give.key) save.keys[offer.give.key] += offer.give.amount;
  else addShards(save.cardShards, offer.give.unitId!, offer.give.amount);
  const week = weekKey(today);
  if (week > save.exchange.week) save.exchange = { week, counts: {} };
  save.exchange = { week: save.exchange.week, counts: { ...save.exchange.counts, [id]: (save.exchange.counts[id] ?? 0) + 1 } };
  return true;
}

// ------------------------------------------------ Đá → Chìa / Vé Mùa / Mảnh

export const KEY_BUNDLES: readonly { keys: number; gems: number; off: number }[] = [
  { keys: 1, gems: 80, off: 0 }, { keys: 3, gems: 216, off: 10 }, { keys: 10, gems: 640, off: 20 },
];
export function buyKeys(save: ShopSave, index: number): boolean {
  const deal = KEY_BUNDLES[index];
  if (!deal || save.gems < deal.gems) return false;
  save.gems -= deal.gems;
  save.keys.jade += deal.keys;
  return true;
}

export const PASS_BOOST = { gems: 120, xp: 300 };
export const passBoostOpen = (save: ShopSave): boolean => save.passXp < (PASS_TIERS + PASS_PLUS_TIERS) * PASS_STEP;
export function buyPassXp(save: ShopSave): boolean {
  if (save.gems < PASS_BOOST.gems || !passBoostOpen(save)) return false;
  save.gems -= PASS_BOOST.gems;
  addPassXp(save, PASS_BOOST.xp);
  return true;
}

export const SHARD_BAG = { gems: 90, packs: 10 };
/** 10 mảnh, mỗi mảnh bốc một đơn vị gốc. */
export function buyShardBag(save: ShopSave, rng: Rng): boolean {
  if (save.gems < SHARD_BAG.gems) return false;
  save.gems -= SHARD_BAG.gems;
  for (let i = 0; i < SHARD_BAG.packs; i++) addShards(save.cardShards, pick(BASE_UNITS, rng).id, 1);
  return true;
}

// ------------------------------------------------ Đổi Thành Tựu (nhận 1 lần)

export interface Achievement {
  id: string;
  target: number;
  gems: number;
  progress: (save: ShopSave & { bestWave: number; totalClears: number }) => number;
}

const ownedSkins = (save: ShopSave): number => SKINS.filter((s) => s.price > 0 && owns(save, s.id)).length;

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'wave10', target: 10, gems: 40, progress: (s) => s.bestWave },
  { id: 'wave25', target: 25, gems: 80, progress: (s) => s.bestWave },
  { id: 'wave40', target: 40, gems: 150, progress: (s) => s.bestWave },
  { id: 'clear1', target: 1, gems: 200, progress: (s) => s.totalClears },
  { id: 'skins10', target: 10, gems: 100, progress: ownedSkins },
  { id: 'forge1', target: 1, gems: 60, progress: (s) => (s.mythicForged ? 1 : 0) },
];

export const achievementDone = (save: ShopSave, id: string): boolean => Boolean(save.claims[`ach.${id}`]);
export function canClaimAchievement(save: ShopSave & { bestWave: number; totalClears: number }, id: string): boolean {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  return Boolean(a) && !achievementDone(save, id) && a!.progress(save) >= a!.target;
}
export function claimAchievement(save: ShopSave & { bestWave: number; totalClears: number }, id: string, today: string): boolean {
  if (!canClaimAchievement(save, id)) return false;
  save.gems += ACHIEVEMENTS.find((x) => x.id === id)!.gems;
  save.claims[`ach.${id}`] = today;
  return true;
}
