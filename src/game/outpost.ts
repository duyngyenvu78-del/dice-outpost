// OutpostDock: Bàn Quay Cổ Vật và Ống Xúc Xắc Tiết Kiệm. Thuần TS; PRNG và `today` truyền từ ngoài vào.
import { emptyKeys, grant, weekKey, type MetaSave, type RewardBundle, type Rng } from './meta.ts';
import { relicsOfRarity, type RelicRarity } from './relics.ts';
import { unitsOfRarity } from './units.ts';

export const pickOne = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;
export const randomRelic = (rarity: RelicRarity, shards: number, rng: Rng): Record<string, number> => ({ [pickOne(relicsOfRarity(rarity), rng).id]: shards });

// ---------------------------------------------------------------- Bàn Quay

export type WheelKind = 'coins' | 'gems' | 'shard' | 'stoneKey' | 'relic' | 'jadeKey' | 'jackpot';
export interface WheelSlot {
  kind: WheelKind;
  amount: number;
  weight: number;
}

/** 8 ô theo chiều kim đồng hồ; tổng trọng số 100 = tỷ lệ % hiển thị cho người chơi. */
export const WHEEL: readonly WheelSlot[] = [
  { kind: 'coins', amount: 200, weight: 24 },
  { kind: 'gems', amount: 15, weight: 18 },
  { kind: 'shard', amount: 2, weight: 10 },
  { kind: 'stoneKey', amount: 1, weight: 16 },
  { kind: 'relic', amount: 1, weight: 11 },
  { kind: 'coins', amount: 600, weight: 10 },
  { kind: 'jadeKey', amount: 1, weight: 8 },
  { kind: 'jackpot', amount: 200, weight: 3 },
];
export const JACKPOT = WHEEL.findIndex((s) => s.kind === 'jackpot');
/** Lượt quay thứ LUCK_MAX kể từ Jackpot trước chắc chắn nổ. */
export const LUCK_MAX = 10;

export interface WheelSave extends MetaSave {
  luck: number;
  perkPoints: number;
}

function slotReward(slot: WheelSlot, rng: Rng): RewardBundle {
  const bundle: RewardBundle = { coins: 0, gems: 0, shards: {} };
  if (slot.kind === 'coins') bundle.coins = slot.amount;
  else if (slot.kind === 'gems') bundle.gems = slot.amount;
  else if (slot.kind === 'shard') bundle.shards[pickOne(unitsOfRarity('legendary'), rng).id] = slot.amount;
  else if (slot.kind === 'stoneKey') bundle.keys = { stone: slot.amount };
  else if (slot.kind === 'jadeKey') bundle.keys = { jade: slot.amount };
  else if (slot.kind === 'relic') bundle.relics = randomRelic(rng() < 0.7 ? 'rare' : 'epic', slot.amount, rng);
  else {
    bundle.gems = slot.amount;
    bundle.keys = { ...emptyKeys(), royal: 1 };
    bundle.relics = randomRelic('epic', 3, rng);
  }
  return bundle;
}

export function spinWheel(save: WheelSave, rng: Rng): { index: number; bundle: RewardBundle } | null {
  if (save.spins < 1) return null;
  save.spins -= 1;
  let index = JACKPOT;
  if (save.luck < LUCK_MAX - 1) {
    let roll = rng() * WHEEL.reduce((n, s) => n + s.weight, 0);
    index = WHEEL.findIndex((s) => (roll -= s.weight) < 0);
    if (index < 0) index = 0;
  }
  save.luck = index === JACKPOT ? 0 : save.luck + 1;
  save.perkPoints += 1;
  const bundle = slotReward(WHEEL[index]!, rng);
  grant(save, bundle);
  return { index, bundle };
}

// ---------------------------------------------------------------- Ống Tiết Kiệm

export const PIGGY_CAP = { gems: 300, coins: 3000 };
export const PIGGY_ROYAL_MULT = 2.5;
export const PIGGY_WEEKLY_MIN = 0.2;

export interface PiggySave extends MetaSave {
  piggy: { gems: number; coins: number };
  /** Tuần đã nhận quà ống miễn phí. */
  piggyWeek: string;
}

export const piggyGain = (wave: number, won: boolean): { gems: number; coins: number } => ({ gems: wave + (won ? 20 : 0), coins: wave * 10 });
export const piggyFill = (save: PiggySave): number => Math.min(1, save.piggy.gems / PIGGY_CAP.gems);
export const piggyFull = (save: PiggySave): boolean => save.piggy.gems >= PIGGY_CAP.gems;

export function feedPiggy(save: PiggySave, gems: number, coins: number): void {
  save.piggy = {
    gems: Math.min(PIGGY_CAP.gems, save.piggy.gems + Math.max(0, gems)),
    coins: Math.min(PIGGY_CAP.coins, save.piggy.coins + Math.max(0, coins)),
  };
}

export function piggyContents(save: PiggySave, royal: boolean): { gems: number; coins: number } {
  const mult = royal ? PIGGY_ROYAL_MULT : 1;
  return { gems: Math.round(save.piggy.gems * mult), coins: Math.round(save.piggy.coins * mult) };
}

/** Đập ống (sau khi thanh toán): trả ruột và làm rỗng ống. */
export function breakPiggy(save: PiggySave, royal: boolean, rng: Rng): RewardBundle {
  const bundle: RewardBundle = { ...piggyContents(save, royal), shards: {} };
  if (royal) {
    bundle.keys = { royal: 1 };
    bundle.relics = randomRelic('epic', 3, rng);
  }
  save.piggy = { gems: 0, coins: 0 };
  grant(save, bundle);
  return bundle;
}

export const canPiggyWeekly = (save: PiggySave, today: string): boolean => weekKey(today) > save.piggyWeek && piggyFill(save) >= PIGGY_WEEKLY_MIN;

/** Quà miễn phí hằng tuần: 10% ruột ống + 1 Vé Quay, không làm vơi ống. */
export function claimPiggyWeekly(save: PiggySave, today: string): RewardBundle | null {
  if (!canPiggyWeekly(save, today)) return null;
  save.piggyWeek = weekKey(today);
  const bundle: RewardBundle = { gems: Math.floor(save.piggy.gems / 10), coins: Math.floor(save.piggy.coins / 10), shards: {}, spins: 1 };
  grant(save, bundle);
  return bundle;
}
