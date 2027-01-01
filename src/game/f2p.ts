// Đường kiếm đồ KHÔNG dùng tiền thật (bản cổng HTML5): mua bằng Đá Phép và quà quảng cáo. Thuần TS.
import { grant, emptyBundle, type RewardBundle, type Rng } from './meta.ts';
import { breakPiggy, piggyFull } from './outpost.ts';
import {
  canPurchase, deliverPack, getBundle, getProduct, getSkin, hasPass, hasPassPlus, owns, skinGemPrice, dailySkinDeal, validChoice, weeklySpotlight, SKIN_OFF,
  type PurchaseOptions, type ShopSave,
} from './shop.ts';

// ------------------------------------------------ Bộ Đồ bằng Đá

/** Tổng giá Đá các món còn thiếu, giảm đúng % ghi trên bộ; 0 = đã đủ. Bộ Tiêu Điểm của tuần giảm thêm 20%. */
export function bundleGemPrice(save: ShopSave, bundleId: string, today = ''): number {
  const bundle = getBundle(bundleId);
  if (!bundle) return 0;
  const sum = bundle.skins.filter((id) => !owns(save, id)).reduce((n, id) => n + getSkin(id)!.price, 0);
  const extra = today && weeklySpotlight(today) === bundleId ? SKIN_OFF : 0;
  return sum ? Math.max(10, Math.round((sum * (100 - bundle.discount) * (100 - extra)) / 100_000) * 10) : 0;
}

export function buyBundleWithGems(save: ShopSave, bundleId: string, today = ''): boolean {
  const bundle = getBundle(bundleId);
  const price = bundleGemPrice(save, bundleId, today);
  if (!bundle || !price || save.gems < price) return false;
  save.gems -= price;
  save.skins = [...save.skins, ...bundle.skins.filter((id) => !owns(save, id))];
  save.keys.jade += bundle.keys;
  if (bundle.skins.includes(save.trialSkin)) save.trialSkin = '';
  return true;
}

// ------------------------------------------------ Gói đổi bằng Đá / Xu (ruột không kèm Đá)

/** Giá đổi của từng gói ở nơi không bán bằng tiền thật. */
export const PACK_PRICES: Record<string, { gems?: number; coins?: number }> = {
  starter_1: { gems: 90 }, starter_2: { gems: 220 }, starter_3: { gems: 500 },
  pack_shards_basic: { gems: 80 }, pack_epic_boost: { gems: 220 }, pack_mythic_forge: { gems: 480 }, legend_choice_pack: { gems: 400 },
  pack_keys_5: { gems: 260 }, pack_keys_royal_3: { gems: 450 }, monday_supply: { gems: 160 }, weekend_dice_bundle: { gems: 320 },
  milestone_act_1: { gems: 150 }, milestone_act_2: { gems: 260 }, milestone_act_3: { gems: 380 }, milestone_act_4: { gems: 600 }, milestone_act_5: { gems: 900 },
  deal_shards: { coins: 1200 }, deal_supply: { gems: 90 }, deal_skin: {},
};

export function packPrice(sku: string, today: string): { gems: number; coins: number } {
  const price = PACK_PRICES[sku];
  // Skin lẻ: đúng giá Đá đã giảm của món hôm nay.
  if (sku === 'deal_skin') return { gems: skinGemPrice(dailySkinDeal(today), today), coins: 0 };
  return { gems: price?.gems ?? 0, coins: price?.coins ?? 0 };
}

export type PackBlock = 'closed' | 'funds' | 'choice';

/** Vì sao chưa đổi được; null = được. */
export function packBlock(save: ShopSave, sku: string, today: string, choice?: string): PackBlock | null {
  if (!PACK_PRICES[sku] || !canPurchase(save, sku, today)) return 'closed';
  if (!validChoice(getProduct(sku)!, choice)) return 'choice';
  const price = packPrice(sku, today);
  return save.gems < price.gems || save.coins < price.coins ? 'funds' : null;
}

export function buyPack(save: ShopSave, sku: string, today: string, options: PurchaseOptions = {}): boolean {
  if (packBlock(save, sku, today, options.choice)) return false;
  const price = packPrice(sku, today);
  save.gems -= price.gems;
  save.coins -= price.coins;
  deliverPack(save, sku, today, 0, options);
  return true;
}

// ------------------------------------------------ Quà Hằng Ngày nấc 2 và 3 (quảng cáo)

export const GIFT_STEPS = [{ step: 2, gems: 15, keys: 0 }, { step: 3, gems: 0, keys: 1 }] as const;

/** Nấc n mở sau khi đã nhận nấc n−1 cùng ngày. `firstDay` = ngày nhận nấc 1. */
export function giftStepOpen(save: ShopSave, step: 2 | 3, today: string, firstDay: string): boolean {
  const before = step === 2 ? firstDay : save.claims.gift2 ?? '';
  return before >= today && (save.claims[`gift${step}`] ?? '') < today;
}

export function claimGiftStep(save: ShopSave, step: 2 | 3, today: string, firstDay: string): boolean {
  if (!giftStepOpen(save, step, today, firstDay)) return false;
  const reward = GIFT_STEPS[step - 2]!;
  save.gems += reward.gems;
  save.keys.jade += reward.keys;
  save.claims[`gift${step}`] = today;
  return true;
}

// ------------------------------------------------ Nhánh trả phí (Vé Mùa, Quỹ) bằng Đá

export const GEM_UNLOCKS = { dice_pass: 900, dice_pass_plus: 1400, wave_fund: 1500 } as const;
export type GemUnlock = keyof typeof GEM_UNLOCKS;
/** Đã có Vé thường thì lên Cao Cấp chỉ bù phần chênh. */
export const PLUS_UPGRADE_GEMS = GEM_UNLOCKS.dice_pass_plus - GEM_UNLOCKS.dice_pass;

export const unlockPrice = (save: ShopSave, id: GemUnlock): number => (id === 'dice_pass_plus' && hasPass(save) ? PLUS_UPGRADE_GEMS : GEM_UNLOCKS[id]);

export function canUnlock(save: ShopSave, id: GemUnlock): boolean {
  if (save.purchases.includes(id)) return false;
  return !(id === 'dice_pass' && hasPassPlus(save));
}

export function unlockWithGems(save: ShopSave, id: GemUnlock): boolean {
  if (!getProduct(id) || !canUnlock(save, id)) return false;
  const price = unlockPrice(save, id);
  if (save.gems < price) return false;
  save.gems -= price;
  save.purchases = [...save.purchases, id];
  if (id === 'dice_pass_plus' && !owns(save, 'frame_season')) save.skins = [...save.skins, 'frame_season'];
  return true;
}

// ------------------------------------------------ Tiếp Tế Quảng Cáo

export const SUPPLY = {
  gems: { amount: 50, perDay: 3 },
  coins: { amount: 200, perDay: 3 },
  key: { amount: 1, perDay: 2 },
} as const;
export type SupplyId = keyof typeof SUPPLY;
export const SUPPLY_IDS = Object.keys(SUPPLY) as SupplyId[];
export const SUPPLY_COOLDOWN_MS = 60_000;

/** Vặn lùi đồng hồ không làm mới số lượt. */
export const supplyLeft = (save: ShopSave, id: SupplyId, today: string): number =>
  Math.max(0, SUPPLY[id].perDay - (today > save.supply.day ? 0 : save.supply.counts[id] ?? 0));
export const supplyWait = (save: ShopSave, now: number): number => Math.max(0, save.supply.readyAt - now);

export function claimSupply(save: ShopSave, id: SupplyId, today: string, now: number): RewardBundle | null {
  if (!supplyLeft(save, id, today) || supplyWait(save, now)) return null;
  if (today > save.supply.day) save.supply = { day: today, counts: {}, readyAt: 0 };
  save.supply = { day: save.supply.day, counts: { ...save.supply.counts, [id]: (save.supply.counts[id] ?? 0) + 1 }, readyAt: now + SUPPLY_COOLDOWN_MS };
  const bundle = emptyBundle();
  if (id === 'key') bundle.keys = { jade: SUPPLY.key.amount };
  else bundle[id] = SUPPLY[id].amount;
  grant(save, bundle);
  return bundle;
}

// ------------------------------------------------ Tăng Tốc Phiên

export const BOOST_MS = 20 * 60_000;
export const BOOST_GEMS: Record<2 | 3, number> = { 2: 15, 3: 30 };

/** Tốc độ đang được mượn (0 = không). Còn lại quá 20 phút tức là đồng hồ bị vặn lùi. */
export function boostSpeed(save: ShopSave, now: number): 0 | 2 | 3 {
  const left = save.boost.until - now;
  return left > 0 && left <= BOOST_MS ? save.boost.speed : 0;
}
export const boostLeft = (save: ShopSave, now: number): number => (boostSpeed(save, now) ? save.boost.until - now : 0);

export function boostedSpeeds(save: ShopSave, speeds: (1 | 2 | 3)[], now: number): (1 | 2 | 3)[] {
  const top = boostSpeed(save, now);
  return ([1, 2, 3] as const).filter((s) => speeds.includes(s) || s <= top);
}

/** `free` = đã xem quảng cáo; không thì trả bằng Đá. Không hạ mức đang chạy. */
export function startBoost(save: ShopSave, speed: 2 | 3, now: number, free: boolean): boolean {
  if (speed < boostSpeed(save, now) || (!free && save.gems < BOOST_GEMS[speed])) return false;
  if (!free) save.gems -= BOOST_GEMS[speed];
  save.boost = { speed, until: now + BOOST_MS };
  return true;
}

// ------------------------------------------------ Lặt vặt

export const SPIN_GEMS = 40;
export function buySpin(save: ShopSave): boolean {
  if (save.gems < SPIN_GEMS) return false;
  save.gems -= SPIN_GEMS;
  save.spins += 1;
  return true;
}

/** Dùng thử 1 trận khi không có quảng cáo. */
export const TRIAL_GEMS = 10;

/** Đập ống Bạc sau khi xem quảng cáo. */
export function breakPiggyByAd(save: ShopSave, rng: Rng): boolean {
  if (!piggyFull(save)) return false;
  breakPiggy(save, false, rng);
  return true;
}
