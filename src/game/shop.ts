// Lõi Cửa Hàng, Đặc Quyền và Skin. Thuần TS: không DOM, không đồng hồ máy.
// PRNG, `now` (ms) và `today` (YYYY-MM-DD) đều truyền từ ngoài vào để test xác định.
// Nguyên tắc: skin và đặc quyền chỉ đổi ngoại hình, tiện ích và tốc độ tiến độ, KHÔNG cộng sát thương/máu.
import {
  addChest, addShards, bumpQuests, chestState, emptyBundle, grant, rollChestRewards, weekKey, CHESTS,
  type MatchRewards, type MetaSave, type QuestScope, type RewardBundle, type Rng,
} from './meta.ts';
import { mulberry32 } from './rng.ts';
import { unitsOfRarity } from './units.ts';
import type { UnitRarity } from './types.ts';

// ---------------------------------------------------------------- Danh mục Skin

export type SkinSlot = 'dice' | 'board' | 'mascot' | 'fx' | 'mythic' | 'frame';
/** Ô chỉ mặc 1 món; `mythic` mặc riêng cho từng Thần Thoại. */
export type SingleSlot = Exclude<SkinSlot, 'mythic'>;
export type SkinRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type UnlockSource = 'default' | 'gems' | 'pass' | 'badge' | 'pass_or_gems' | 'vip_or_gems' | 'collector';

export interface SkinDef {
  id: string;
  slot: SkinSlot;
  rarity: SkinRarity;
  /** Giá Đá Phép; 0 = không bán bằng Đá. */
  price: number;
  unlockSource: UnlockSource;
  collectorPoints: number;
}

export const COLLECTOR_POINTS: Record<SkinRarity, number> = { common: 1, rare: 2, epic: 4, legendary: 7 };
export const SKIN_SLOTS: readonly SkinSlot[] = ['dice', 'board', 'mascot', 'fx', 'mythic', 'frame'];
export const SINGLE_SLOTS: readonly SingleSlot[] = ['dice', 'board', 'mascot', 'fx', 'frame'];
export const MYTHIC_IDS = ['myth_tempest_rook', 'myth_glacier_king', 'myth_solar_alchemist', 'myth_dice_sovereign'] as const;
/** Thần Thoại mà skin `mythic` này thay ngoại hình (id mặc định = id đơn vị). */
export const mythicUnitOf = (skinId: string): string => MYTHIC_IDS.find((id) => skinId === id || skinId.startsWith(`${id}_`)) ?? '';

const skin = (slot: SkinSlot, id: string, rarity: SkinRarity, price: number, unlockSource: UnlockSource = price ? 'gems' : 'default'): SkinDef =>
  ({ id, slot, rarity, price, unlockSource, collectorPoints: COLLECTOR_POINTS[rarity] });

export const SKINS: readonly SkinDef[] = [
  skin('dice', 'dice_ivory', 'common', 0),
  skin('dice', 'dice_cobalt', 'rare', 220),
  skin('dice', 'dice_amber', 'rare', 300),
  skin('dice', 'dice_glacier', 'epic', 380),
  skin('dice', 'dice_brass', 'epic', 440),
  skin('dice', 'dice_obsidian', 'legendary', 520),
  skin('dice', 'dice_royal_crown', 'legendary', 0, 'pass'),
  skin('dice', 'dice_sand_master', 'legendary', 0, 'badge'),
  skin('dice', 'dice_emerald', 'epic', 420),
  skin('dice', 'dice_sakura', 'epic', 460),
  skin('dice', 'dice_magma', 'legendary', 540),
  skin('dice', 'dice_galaxy', 'legendary', 600),
  skin('board', 'board_sandstone', 'common', 0),
  skin('board', 'board_slate', 'rare', 280),
  skin('board', 'board_jade', 'epic', 360),
  skin('board', 'board_amber_hall', 'epic', 440),
  skin('board', 'board_astral', 'legendary', 580),
  skin('board', 'board_marble', 'epic', 420),
  skin('board', 'board_steam', 'epic', 480),
  skin('board', 'board_sakura', 'legendary', 560),
  skin('mascot', 'pip_explorer', 'common', 0),
  skin('mascot', 'pip_sailor', 'rare', 240),
  skin('mascot', 'pip_alchemist', 'epic', 320),
  skin('mascot', 'pip_scholar', 'epic', 360),
  skin('mascot', 'pip_frost', 'epic', 400),
  skin('mascot', 'pip_aviator', 'epic', 420),
  skin('mascot', 'pip_moon_knight', 'legendary', 540),
  skin('mascot', 'pip_emperor', 'legendary', 560, 'vip_or_gems'),
  skin('mascot', 'pip_lantern', 'epic', 400),
  skin('mascot', 'pip_smith', 'epic', 420),
  skin('mascot', 'pip_detective', 'epic', 440),
  skin('mascot', 'pip_ninja', 'legendary', 520),
  skin('mascot', 'pip_star_mage', 'legendary', 560),
  skin('mascot', 'pip_bean_king', 'legendary', 620),
  skin('fx', 'fx_classic', 'common', 0),
  skin('fx', 'fx_spark', 'rare', 180),
  skin('fx', 'fx_snowflake', 'rare', 240),
  skin('fx', 'fx_petal', 'epic', 280),
  skin('fx', 'fx_comet', 'epic', 340),
  skin('fx', 'fx_stardust', 'legendary', 420, 'pass_or_gems'),
  skin('fx', 'fx_maple', 'rare', 260),
  skin('fx', 'fx_ripple', 'epic', 320),
  skin('fx', 'fx_arcane', 'epic', 380),
  skin('fx', 'fx_firework', 'legendary', 480),
  // Ngoại hình mặc định của Thần Thoại / khung không cộng Điểm Sưu Tập (ai cũng có sẵn).
  ...MYTHIC_IDS.map((id) => ({ ...skin('mythic', id, 'common', 0), collectorPoints: 0 })),
  skin('mythic', 'myth_tempest_rook_blood', 'legendary', 640),
  skin('mythic', 'myth_glacier_king_aurora', 'legendary', 640),
  skin('mythic', 'myth_solar_alchemist_moon', 'legendary', 640),
  skin('mythic', 'myth_dice_sovereign_dragon', 'legendary', 720),
  { ...skin('frame', 'frame_sandstone', 'common', 0), collectorPoints: 0 },
  skin('frame', 'frame_jade', 'rare', 200),
  skin('frame', 'frame_silver', 'rare', 240),
  skin('frame', 'frame_aurora', 'epic', 360),
  skin('frame', 'frame_dragon', 'legendary', 500),
  skin('frame', 'frame_galaxy', 'legendary', 0, 'collector'),
];

const SKIN_BY_ID = new Map(SKINS.map((s) => [s.id, s]));
export const getSkin = (id: string): SkinDef | undefined => SKIN_BY_ID.get(id);
export const DEFAULT_SKINS: Record<SingleSlot, string> = { dice: 'dice_ivory', board: 'board_sandstone', mascot: 'pip_explorer', fx: 'fx_classic', frame: 'frame_sandstone' };
export const VIP_MASCOT = 'pip_emperor';
export const BADGE_SKIN = 'dice_sand_master';

// ---------------------------------------------------------------- Bộ Đồ

export interface BundleDef {
  id: string;
  /** Giá VNĐ khi chưa sở hữu món nào trong bộ (đã giảm). */
  price: number;
  /** % giảm ghi trên thẻ (30–40). */
  discount: number;
  skins: string[];
  keys: number;
}

export const BUNDLES: readonly BundleDef[] = [
  { id: 'bundle_brass', price: 69000, discount: 30, skins: ['dice_brass', 'board_amber_hall', 'fx_spark'], keys: 0 },
  { id: 'bundle_frost', price: 89000, discount: 30, skins: ['dice_glacier', 'pip_frost', 'fx_snowflake'], keys: 0 },
  { id: 'bundle_sky', price: 99000, discount: 30, skins: ['dice_amber', 'pip_aviator', 'fx_petal'], keys: 0 },
  { id: 'bundle_astral', price: 119000, discount: 30, skins: ['dice_obsidian', 'board_astral', 'pip_moon_knight', 'fx_comet'], keys: 0 },
  { id: 'bundle_royal', price: 149000, discount: 30, skins: ['pip_emperor', 'fx_stardust', 'board_jade'], keys: 3 },
  { id: 'bundle_sakura', price: 99000, discount: 35, skins: ['dice_sakura', 'board_sakura', 'fx_maple', 'frame_jade'], keys: 0 },
  { id: 'bundle_forge', price: 129000, discount: 35, skins: ['dice_magma', 'pip_smith', 'myth_tempest_rook_blood', 'fx_spark'], keys: 1 },
  { id: 'bundle_galaxy', price: 139000, discount: 40, skins: ['dice_galaxy', 'pip_star_mage', 'fx_arcane', 'frame_aurora'], keys: 2 },
  { id: 'bundle_lantern', price: 119000, discount: 35, skins: ['pip_lantern', 'myth_solar_alchemist_moon', 'board_steam', 'fx_firework'], keys: 1 },
  { id: 'bundle_detective', price: 99000, discount: 35, skins: ['pip_detective', 'dice_emerald', 'board_marble', 'fx_ripple'], keys: 0 },
];
export const getBundle = (id: string): BundleDef | undefined => BUNDLES.find((b) => b.id === id);

// ---------------------------------------------------------------- Save

export interface MarketState {
  day: string;
  /** Số lần đã làm mới trong ngày (đổi luôn bộ hàng). */
  refresh: number;
  bought: number[];
}

export interface ShopSave extends MetaSave {
  goldenKeys: number;
  /** Skin đã sở hữu (không cần ghi 4 món mặc định). */
  skins: string[];
  equippedDiceSkin: string;
  equippedBoardSkin: string;
  equippedMascotSkin: string;
  equippedFxSkin: string;
  /** Thần Thoại → id skin biến thể đang mặc (vắng = ngoại hình mặc định). */
  equippedMythicSkin: Record<string, string>;
  equippedFrameSkin: string;
  /** Skin đang dùng thử cho 1 trận, '' = không. Không bao giờ ghi đè đồ đang mặc. */
  trialSkin: string;
  /** SKU đã mua (gói một lần, gói Đá đã ăn thưởng ×2 lần đầu). */
  purchases: string[];
  /** Ngày cuối còn hiệu lực của Thẻ Tháng, '' = chưa mua. */
  monthlyUntil: string;
  /** Mốc đã nhận theo ngày/tuần: monthly, noads, keys, weekly, insurance. */
  claims: Record<string, string>;
  /** Số lượt bảo hiểm Gamble đã dùng trong ngày `claims.insurance`. */
  insuranceUsed: number;
  perkPoints: number;
  passXp: number;
  /** "f5" = mốc 5 nhánh Miễn Phí, "g5" = nhánh Vàng. */
  passClaimed: string[];
  pityLegend: number;
  pityMythic: number;
  market: MarketState;
  collectorClaimed: number[];
}

export const emptyShop = (): Omit<ShopSave, keyof MetaSave> => ({
  goldenKeys: 0, skins: [],
  equippedDiceSkin: DEFAULT_SKINS.dice, equippedBoardSkin: DEFAULT_SKINS.board,
  equippedMascotSkin: DEFAULT_SKINS.mascot, equippedFxSkin: DEFAULT_SKINS.fx,
  equippedMythicSkin: {}, equippedFrameSkin: DEFAULT_SKINS.frame,
  trialSkin: '', purchases: [], monthlyUntil: '', claims: {}, insuranceUsed: 0, perkPoints: 0, passXp: 0, passClaimed: [],
  pityLegend: 0, pityMythic: 0, market: { day: '', refresh: 0, bought: [] }, collectorClaimed: [],
});

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / 86_400_000;

// ---------------------------------------------------------------- Đặc Quyền

export const hasNoAds = (save: ShopSave): boolean => save.purchases.includes('no_ads_vip');
export const hasPass = (save: ShopSave): boolean => save.purchases.includes('dice_pass');
export const monthlyActive = (save: ShopSave, today: string): boolean => save.monthlyUntil >= today;
export const monthlyDaysLeft = (save: ShopSave, today: string): number =>
  (monthlyActive(save, today) ? dayNumber(save.monthlyUntil) - dayNumber(today) + 1 : 0);

export const BADGE_POINTS = [50, 150, 350, 700, 1200, 2200] as const;
export const badgeLevel = (points: number): number => BADGE_POINTS.filter((p) => points >= p).length;
/** Điểm huy hiệu nhỏ cho người chơi miễn phí. */
export const FREE_POINTS = { quest: 1, login: 2 };

export const CHEST_TIME_FLOOR = 0.6;

export interface Perks {
  level: number;
  monthly: boolean;
  noAds: boolean;
  pass: boolean;
  speeds: (1 | 2 | 3)[];
  /** Hệ số thời gian mở rương (1 = gốc, sàn 0.6). */
  chestFactor: number;
  /** % Xu thưởng thêm cuối trận. */
  coinBonus: number;
  autoQueue: boolean;
  /** Số lượt bảo hiểm Gamble mỗi ngày. */
  insurance: number;
  dailyKeys: number;
  freeRefreshes: number;
  refreshCost: number;
  marketDiscount: number;
}

export function perksOf(save: ShopSave, today: string): Perks {
  const level = badgeLevel(save.perkPoints);
  const monthly = monthlyActive(save, today);
  const noAds = hasNoAds(save);
  const pass = hasPass(save);
  const triple = monthly || level >= 4;
  const speeds: (1 | 2 | 3)[] = triple ? [1, 2, 3] : noAds ? [1, 2] : [1];
  const cut = (noAds ? 0.15 : 0) + (level >= 3 ? 0.1 : 0);
  return {
    level, monthly, noAds, pass, speeds,
    chestFactor: Math.max(CHEST_TIME_FLOOR, Math.round((1 - cut) * 100) / 100),
    coinBonus: (level >= 4 ? 20 : level >= 1 ? 10 : 0) + (monthly ? 20 : 0),
    autoQueue: monthly,
    insurance: (monthly ? 1 : 0) + (level >= 5 ? 1 : 0),
    dailyKeys: level >= 6 ? 2 : level >= 5 ? 1 : 0,
    freeRefreshes: 1 + (pass ? 1 : 0) + (level >= 2 ? 1 : 0),
    refreshCost: noAds ? 16 : 20,
    marketDiscount: level >= 6 ? 0.1 : 0,
  };
}

function addPerkPoints(save: ShopSave, points: number): void {
  save.perkPoints += points;
  if (badgeLevel(save.perkPoints) >= 6) own(save, BADGE_SKIN);
}

export function clampSpeed(speed: 1 | 2 | 3, perks: Perks): 1 | 2 | 3 {
  return perks.speeds.filter((s) => s <= speed).at(-1) ?? 1;
}

/** Cộng % Xu đặc quyền vào thưởng trận (hiện rõ trên bảng kết quả). */
export function boostRewards(rewards: MatchRewards, percent: number): MatchRewards {
  const extra = Math.round(((rewards.baseCoins + rewards.bonusCoins) * percent) / 100);
  return { ...rewards, bonusCoins: rewards.bonusCoins + extra };
}

// ------------------------------------------------ Quà ngày của đặc quyền

export type DailyKind = 'monthly' | 'noads' | 'keys' | 'weekly';
export const MONTHLY = { days: 30, gemsNow: 300, keysNow: 2, dailyGems: 60, dailyCoins: 250 };
export const NOADS_DAILY_GEMS = 40;

export function canClaimPerk(save: ShopSave, kind: DailyKind, today: string): boolean {
  const perks = perksOf(save, today);
  const open = kind === 'monthly' ? perks.monthly : kind === 'noads' ? perks.noAds : kind === 'keys' ? perks.dailyKeys > 0 : perks.level >= 2;
  const stamp = kind === 'weekly' ? weekKey(today) : today;
  // So chuỗi ngày: vặn lùi đồng hồ không nhận lại được.
  return open && (save.claims[kind] ?? '') < stamp;
}

export const anyPerkClaimable = (save: ShopSave, today: string): boolean =>
  (['monthly', 'noads', 'keys', 'weekly'] as const).some((kind) => canClaimPerk(save, kind, today));

export function claimPerk(save: ShopSave, kind: DailyKind, today: string, rng: Rng): (RewardBundle & { keys: number }) | null {
  if (!canClaimPerk(save, kind, today)) return null;
  const bundle = { ...emptyBundle(), keys: 0 };
  if (kind === 'monthly') Object.assign(bundle, { gems: MONTHLY.dailyGems, coins: MONTHLY.dailyCoins });
  else if (kind === 'noads') bundle.gems = NOADS_DAILY_GEMS;
  else if (kind === 'keys') bundle.keys = perksOf(save, today).dailyKeys;
  else {
    // Rương Đá quà tuần: kho đầy thì mở thẳng để không mất quà.
    if (addChest(save, 'stone').trayFull) Object.assign(bundle, rollChestRewards('stone', rng));
  }
  grant(save, bundle);
  save.goldenKeys += bundle.keys;
  save.claims[kind] = kind === 'weekly' ? weekKey(today) : today;
  return bundle;
}

// ------------------------------------------------ Bảo hiểm Gamble

export function insuranceLeft(save: ShopSave, today: string): number {
  const used = (save.claims.insurance ?? '') >= today ? save.insuranceUsed : 0;
  return Math.max(0, perksOf(save, today).insurance - used);
}

export function spendInsurance(save: ShopSave, today: string): void {
  if ((save.claims.insurance ?? '') < today) {
    save.claims.insurance = today;
    save.insuranceUsed = 0;
  }
  save.insuranceUsed += 1;
}

// ---------------------------------------------------------------- Rương & Chìa Khóa

/** Thẻ Tháng: tự kích hoạt rương kế tiếp. Rương trước xong lúc nào thì rương sau tính từ lúc đó. */
export function autoQueue(save: ShopSave, now: number, today: string): boolean {
  const perks = perksOf(save, today);
  if (!perks.autoQueue) return false;
  let changed = false;
  let cursor = now;
  for (;;) {
    if (save.chests.some((c) => c && chestState(c, now) === 'unlocking')) return changed;
    save.chests.forEach((c, i) => {
      if (c?.state === 'unlocking') {
        cursor = Math.min(cursor, c.unlockAt);
        save.chests[i] = { tier: c.tier, state: 'ready', unlockAt: 0 };
        changed = true;
      }
    });
    const next = save.chests.findIndex((c) => c?.state === 'locked');
    if (next < 0) return changed;
    const tier = save.chests[next]!.tier;
    save.chests[next] = { tier, state: 'unlocking', unlockAt: cursor + CHESTS[tier].duration * perks.chestFactor };
    changed = true;
  }
}

export function spendKey(save: ShopSave, index: number, now: number): boolean {
  const chest = save.chests[index];
  if (save.goldenKeys < 1 || !chest || chestState(chest, now) === 'ready') return false;
  save.goldenKeys -= 1;
  save.chests[index] = { tier: chest.tier, state: 'ready', unlockAt: 0 };
  return true;
}

// ---------------------------------------------------------------- Sở hữu & Tủ Đồ

export const owns = (save: ShopSave, id: string): boolean => getSkin(id)?.unlockSource === 'default' || save.skins.includes(id);
/** Dùng được = đã sở hữu, hoặc đang mượn theo Thẻ Tháng. */
export const canUse = (save: ShopSave, id: string, today: string): boolean => owns(save, id) || (id === VIP_MASCOT && monthlyActive(save, today));
export const ownedCount = (save: ShopSave): number => SKINS.filter((s) => owns(save, s.id)).length;

function own(save: ShopSave, id: string): void {
  if (!owns(save, id)) save.skins = [...save.skins, id];
}

const FIELD = { dice: 'equippedDiceSkin', board: 'equippedBoardSkin', mascot: 'equippedMascotSkin', fx: 'equippedFxSkin', frame: 'equippedFrameSkin' } as const;
export type Loadout = Record<SingleSlot, string> & { mythic: Record<string, string> };

/** Khoác một món lên bộ đồ (dùng cho xem trước và dùng thử). */
export function wear(loadout: Loadout, id: string): void {
  const def = getSkin(id);
  if (!def) return;
  if (def.slot !== 'mythic') loadout[def.slot] = id;
  else if (def.unlockSource === 'default') delete loadout.mythic[mythicUnitOf(id)];
  else loadout.mythic[mythicUnitOf(id)] = id;
}

export function isWorn(loadout: Loadout, id: string): boolean {
  const def = getSkin(id);
  if (!def) return false;
  if (def.slot !== 'mythic') return loadout[def.slot] === id;
  const unit = mythicUnitOf(id);
  return (loadout.mythic[unit] ?? unit) === id;
}

/** Bộ đang hiển thị: đồ đang mặc (mất quyền mượn thì về mặc định), phủ thêm món dùng thử. */
export function activeLoadout(save: ShopSave, today: string): Loadout {
  const out: Loadout = { ...DEFAULT_SKINS, mythic: {} };
  for (const slot of SINGLE_SLOTS) if (canUse(save, save[FIELD[slot]], today)) out[slot] = save[FIELD[slot]];
  for (const id of Object.values(save.equippedMythicSkin)) if (canUse(save, id, today)) wear(out, id);
  wear(out, save.trialSkin);
  return out;
}

export function equip(save: ShopSave, id: string, today: string): boolean {
  const def = getSkin(id);
  if (!def || !canUse(save, id, today)) return false;
  const trial = getSkin(save.trialSkin);
  if (def.slot === 'mythic') {
    const unit = mythicUnitOf(id);
    const next = { ...save.equippedMythicSkin };
    if (def.unlockSource === 'default') delete next[unit];
    else next[unit] = id;
    save.equippedMythicSkin = next;
    // Mặc đồ thật thì bỏ món dùng thử cùng Thần Thoại.
    if (trial?.slot === 'mythic' && mythicUnitOf(trial.id) === unit) save.trialSkin = '';
  } else {
    save[FIELD[def.slot]] = id;
    if (trial?.slot === def.slot) save.trialSkin = '';
  }
  return true;
}

export const isComboFullyOwned = (save: ShopSave, bundleId: string): boolean => getBundle(bundleId)?.skins.every((id) => owns(save, id)) ?? false;
export const isComboUsable = (save: ShopSave, bundleId: string, today: string): boolean =>
  getBundle(bundleId)?.skins.every((id) => canUse(save, id, today)) ?? false;
export function isComboFullyEquipped(save: ShopSave, bundleId: string, today: string): boolean {
  const loadout = activeLoadout(save, today);
  return getBundle(bundleId)?.skins.every((id) => isWorn(loadout, id)) ?? false;
}

export function equipCombo(save: ShopSave, bundleId: string, today: string): boolean {
  if (!isComboUsable(save, bundleId, today)) return false;
  for (const id of getBundle(bundleId)!.skins) equip(save, id, today);
  return true;
}

export function randomizeEquipped(save: ShopSave, rng: Rng, today: string): void {
  const pick = (filter: (s: SkinDef) => boolean) => {
    const pool = SKINS.filter((s) => filter(s) && canUse(save, s.id, today));
    equip(save, pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!.id, today);
  };
  for (const slot of SINGLE_SLOTS) pick((s) => s.slot === slot);
  for (const unit of MYTHIC_IDS) pick((s) => s.slot === 'mythic' && mythicUnitOf(s.id) === unit);
  save.trialSkin = '';
}

export function resetDefaultSkins(save: ShopSave): void {
  for (const slot of SINGLE_SLOTS) save[FIELD[slot]] = DEFAULT_SKINS[slot];
  save.equippedMythicSkin = {};
  save.trialSkin = '';
}

export function startTrial(save: ShopSave, id: string, today: string): boolean {
  if (!getSkin(id) || canUse(save, id, today)) return false;
  save.trialSkin = id;
  return true;
}

/** Gọi khi một trận kết thúc hoặc người chơi rời trận. */
export function endTrial(save: ShopSave): void {
  save.trialSkin = '';
}

export function buySkin(save: ShopSave, id: string): boolean {
  const def = getSkin(id);
  if (!def || !def.price || owns(save, id) || save.gems < def.price) return false;
  save.gems -= def.price;
  own(save, id);
  if (save.trialSkin === id) save.trialSkin = '';
  return true;
}

// ---------------------------------------------------------------- Điểm Sưu Tập

export const collectorPoints = (save: ShopSave): number => SKINS.reduce((sum, s) => sum + (owns(save, s.id) ? s.collectorPoints : 0), 0);

export const COLLECTOR_TRACK: readonly { points: number; gems: number; keys: number; skin?: string }[] = [
  { points: 6, gems: 30, keys: 0 },
  { points: 14, gems: 50, keys: 1 },
  { points: 24, gems: 80, keys: 1 },
  { points: 38, gems: 120, keys: 2 },
  { points: 55, gems: 180, keys: 2 },
  { points: 75, gems: 300, keys: 3 },
  { points: 95, gems: 350, keys: 3 },
  { points: 120, gems: 450, keys: 4 },
  { points: 150, gems: 600, keys: 5, skin: 'frame_galaxy' },
];
/** Bậc khung viền TopBar: 0 = chưa có, 1 = đồng, 2 = bạc, 3 = vàng. */
export const collectorFrame = (save: ShopSave): number => Math.min(3, Math.floor(save.collectorClaimed.length / 2));

export function claimCollector(save: ShopSave, points: number): boolean {
  const step = COLLECTOR_TRACK.find((s) => s.points === points);
  if (!step || collectorPoints(save) < points || save.collectorClaimed.includes(points)) return false;
  save.gems += step.gems;
  save.goldenKeys += step.keys;
  if (step.skin) own(save, step.skin);
  save.collectorClaimed = [...save.collectorClaimed, points];
  return true;
}

// ---------------------------------------------------------------- Gói nạp (SKU)

export interface Product {
  sku: string;
  /** VNĐ. */
  price: number;
  gems?: number;
  coins?: number;
  keys?: number;
  once?: boolean;
  /** Phải mua gói này trước. */
  after?: string;
}

export const PRODUCTS: readonly Product[] = [
  { sku: 'monthly_vip', price: 79000 },
  { sku: 'no_ads_vip', price: 119000, once: true },
  { sku: 'dice_pass', price: 199000, once: true },
  { sku: 'starter_1', price: 29000, gems: 200, coins: 1500, keys: 1, once: true },
  { sku: 'starter_2', price: 59000, gems: 450, coins: 4000, keys: 2, once: true, after: 'starter_1' },
  { sku: 'keys_3', price: 39000, keys: 3 },
  { sku: 'gems_s', price: 22000, gems: 120 },
  { sku: 'gems_m', price: 59000, gems: 360 },
  { sku: 'gems_l', price: 119000, gems: 800 },
  { sku: 'gems_xl', price: 249000, gems: 1800 },
  ...BUNDLES.map((b) => ({ sku: b.id, price: b.price })),
];
export const getProduct = (sku: string): Product | undefined => PRODUCTS.find((p) => p.sku === sku);
export const firstBuyDoubles = (save: ShopSave, sku: string): boolean => sku.startsWith('gems_') && !save.purchases.includes(sku);

/** Giá bộ sau khi trừ phần đã sở hữu; 0 = đã có đủ. */
export function bundlePrice(save: ShopSave, bundleId: string): number {
  const bundle = getBundle(bundleId);
  if (!bundle) return 0;
  const value = (ids: string[]) => ids.reduce((sum, id) => sum + getSkin(id)!.price + 1, 0);
  const missing = bundle.skins.filter((id) => !owns(save, id));
  if (!missing.length) return 0;
  return Math.max(1000, Math.round((bundle.price * value(missing)) / value(bundle.skins) / 1000) * 1000);
}

export function canPurchase(save: ShopSave, sku: string): boolean {
  const product = getProduct(sku);
  if (!product) return false;
  if (getBundle(sku)) return !isComboFullyOwned(save, sku);
  if (product.once && save.purchases.includes(sku)) return false;
  return !product.after || save.purchases.includes(product.after);
}

/** Trao hàng sau khi cổng thanh toán báo thành công. */
export function applyPurchase(save: ShopSave, sku: string, today: string): boolean {
  if (!canPurchase(save, sku)) return false;
  const product = getProduct(sku)!;
  const bundle = getBundle(sku);
  const paid = bundle ? bundlePrice(save, sku) : product.price;
  const double = firstBuyDoubles(save, sku) ? 2 : 1;
  save.gems += (product.gems ?? 0) * double;
  save.coins += product.coins ?? 0;
  save.goldenKeys += product.keys ?? 0;
  if (bundle) {
    for (const id of bundle.skins) own(save, id);
    save.goldenKeys += bundle.keys;
  }
  if (sku === 'monthly_vip') {
    const from = monthlyActive(save, today) ? save.monthlyUntil : addDays(today, -1);
    save.monthlyUntil = addDays(from, MONTHLY.days);
    save.gems += MONTHLY.gemsNow;
    save.goldenKeys += MONTHLY.keysNow;
  }
  if (!save.purchases.includes(sku)) save.purchases = [...save.purchases, sku];
  addPerkPoints(save, Math.round(paid / 1000));
  return true;
}

export const KEY_PRICE_GEMS = 80;
export const COIN_TRADES: readonly { gems: number; coins: number }[] = [{ gems: 1, coins: 40 }, { gems: 10, coins: 420 }, { gems: 50, coins: 2300 }];

export function buyKey(save: ShopSave): boolean {
  if (save.gems < KEY_PRICE_GEMS) return false;
  save.gems -= KEY_PRICE_GEMS;
  save.goldenKeys += 1;
  return true;
}

export function buyCoins(save: ShopSave, index: number): boolean {
  const trade = COIN_TRADES[index];
  if (!trade || save.gems < trade.gems) return false;
  save.gems -= trade.gems;
  save.coins += trade.coins;
  return true;
}

// ---------------------------------------------------------------- Rương Gacha (Pity)

export type GachaId = 'silver' | 'jade' | 'mythic';
export const PITY_LEGEND = 10;
export const PITY_MYTHIC = 20;

export interface GachaDef {
  id: GachaId;
  price: number;
  coins: [number, number];
  /** Gói mảnh luôn có. */
  sure: { rarity: UnitRarity; amount: number }[];
  /** % ra thêm gói mảnh hiếm. */
  bonus: { rarity: UnitRarity; percent: number; amount: number }[];
}

export const GACHA: readonly GachaDef[] = [
  { id: 'silver', price: 60, coins: [80, 140], sure: [{ rarity: 'common', amount: 10 }, { rarity: 'rare', amount: 4 }], bonus: [{ rarity: 'epic', percent: 15, amount: 2 }] },
  {
    id: 'jade', price: 180, coins: [250, 400], sure: [{ rarity: 'rare', amount: 12 }, { rarity: 'epic', amount: 6 }],
    bonus: [{ rarity: 'legendary', percent: 20, amount: 3 }, { rarity: 'mythic', percent: 4, amount: 2 }],
  },
  {
    id: 'mythic', price: 380, coins: [600, 900], sure: [{ rarity: 'rare', amount: 18 }, { rarity: 'epic', amount: 10 }],
    bonus: [{ rarity: 'legendary', percent: 35, amount: 5 }, { rarity: 'mythic', percent: 12, amount: 3 }],
  },
];

/** Mở 1 rương mua bằng Đá. Bảo hiểm chỉ tính ở Rương Thần Thoại. */
export function buyGacha(save: ShopSave, id: GachaId, today: string, rng: Rng): RewardBundle | null {
  const def = GACHA.find((g) => g.id === id);
  if (!def || save.gems < def.price) return null;
  save.gems -= def.price;
  const pick = (rarity: UnitRarity) => {
    const pool = unitsOfRarity(rarity);
    return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!.id;
  };
  const bundle: RewardBundle = { ...emptyBundle(), coins: def.coins[0] + Math.floor(rng() * (def.coins[1] - def.coins[0] + 1)) };
  for (const p of def.sure) addShards(bundle.shards, pick(p.rarity), p.amount);
  const counts = id === 'mythic';
  for (const p of def.bonus) {
    const legend = p.rarity === 'legendary';
    const forced = counts && (legend ? save.pityLegend + 1 >= PITY_LEGEND : save.pityMythic + 1 >= PITY_MYTHIC);
    const hit = rng() * 100 < p.percent || forced;
    if (hit) addShards(bundle.shards, pick(p.rarity), p.amount);
    if (!counts) continue;
    if (legend) save.pityLegend = hit ? 0 : save.pityLegend + 1;
    else save.pityMythic = hit ? 0 : save.pityMythic + 1;
  }
  grant(save, bundle);
  bumpQuests(save, today, { chests: 1, cardOrChest: 1 });
  return bundle;
}

// ---------------------------------------------------------------- Chợ Ngày

export interface MarketOffer {
  slot: number;
  kind: 'coins' | 'shard' | 'key';
  unitId?: string;
  amount: number;
  price: number;
  currency: 'coins' | 'gems';
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

const SHARD_OFFERS: Partial<Record<UnitRarity, { amount: number; price: number; currency: 'coins' | 'gems' }>> = {
  common: { amount: 10, price: 150, currency: 'coins' },
  rare: { amount: 8, price: 320, currency: 'coins' },
  epic: { amount: 5, price: 40, currency: 'gems' },
  legendary: { amount: 3, price: 90, currency: 'gems' },
};

export function marketState(save: ShopSave, today: string): MarketState {
  return today > save.market.day ? { day: today, refresh: 0, bought: [] } : save.market;
}

export function marketOffers(save: ShopSave, today: string): MarketOffer[] {
  const state = marketState(save, today);
  const rng = mulberry32(hash(`${state.day}#${state.refresh}`));
  const off = 1 - perksOf(save, today).marketDiscount;
  const pick = (rarity: UnitRarity) => {
    const pool = unitsOfRarity(rarity);
    return pool[Math.floor(rng() * pool.length)]!.id;
  };
  // 6 ô cố định vai trò: Xu · Thường · Hiếm · Sử Thi · Huyền Thoại (hoặc Sử Thi) · Chìa Khóa.
  const roles: (UnitRarity | 'coins' | 'key')[] = ['coins', 'common', 'rare', 'epic', rng() < 0.5 ? 'legendary' : 'epic', 'key'];
  const used = new Set<string>();
  return roles.map((role, slot): MarketOffer => {
    if (role === 'coins') return { slot, kind: 'coins', amount: 600, price: Math.round(12 * off), currency: 'gems' };
    if (role === 'key') return { slot, kind: 'key', amount: 1, price: Math.round(70 * off), currency: 'gems' };
    const deal = SHARD_OFFERS[role]!;
    let unitId = pick(role);
    while (used.has(unitId)) unitId = pick(role);
    used.add(unitId);
    return { slot, kind: 'shard', unitId, amount: deal.amount, price: Math.round(deal.price * off), currency: deal.currency };
  });
}

export function buyOffer(save: ShopSave, slot: number, today: string): boolean {
  const state = marketState(save, today);
  const offer = marketOffers(save, today)[slot];
  if (!offer || state.bought.includes(slot) || save[offer.currency] < offer.price) return false;
  save[offer.currency] -= offer.price;
  if (offer.kind === 'coins') save.coins += offer.amount;
  else if (offer.kind === 'key') save.goldenKeys += offer.amount;
  else addShards(save.cardShards, offer.unitId!, offer.amount);
  save.market = { ...state, bought: [...state.bought, slot] };
  return true;
}

export const freeRefreshLeft = (save: ShopSave, today: string): number =>
  Math.max(0, perksOf(save, today).freeRefreshes - marketState(save, today).refresh);

export function refreshMarket(save: ShopSave, today: string): boolean {
  const state = marketState(save, today);
  if (freeRefreshLeft(save, today) === 0) {
    const cost = perksOf(save, today).refreshCost;
    if (save.gems < cost) return false;
    save.gems -= cost;
  }
  save.market = { day: state.day, refresh: state.refresh + 1, bought: [] };
  return true;
}

// ---------------------------------------------------------------- Vé Mùa Đồng Hồ

export const PASS_TIERS = 20;
export const PASS_STEP = 100;
export const PASS_XP = { win: 60, wave: 2, daily: 20, weekly: 60 };

export interface PassReward {
  coins?: number;
  gems?: number;
  keys?: number;
  shards?: { rarity: UnitRarity; amount: number };
  skin?: string;
}

export function passReward(tier: number, gold: boolean): PassReward {
  if (gold) {
    if (tier === 5 || tier === 15) return { keys: 2 };
    if (tier === 10) return { skin: 'fx_stardust' };
    if (tier === 20) return { skin: 'dice_royal_crown' };
    const cycle: PassReward[] = [{ gems: 40 }, { shards: { rarity: 'legendary', amount: 5 } }, { coins: 800 }, { shards: { rarity: 'mythic', amount: 3 } }];
    return cycle[tier % cycle.length]!;
  }
  if (tier === 5 || tier === 15) return { keys: 1 };
  const cycle: PassReward[] = [{ coins: 200 }, { shards: { rarity: 'rare', amount: 6 } }, { gems: 10 }, { shards: { rarity: 'epic', amount: 3 } }];
  return cycle[tier % cycle.length]!;
}

export const passTier = (xp: number): number => Math.min(PASS_TIERS, Math.floor(xp / PASS_STEP));

export function addPassXp(save: ShopSave, xp: number): void {
  const gain = Math.round(xp * (hasPass(save) ? 1.15 : 1));
  save.passXp = Math.min(PASS_TIERS * PASS_STEP, save.passXp + gain);
}
export const matchPassXp = (wave: number, won: boolean): number => wave * PASS_XP.wave + (won ? PASS_XP.win : 0);

export function onQuestClaimed(save: ShopSave, scope: QuestScope): void {
  addPassXp(save, PASS_XP[scope]);
  addPerkPoints(save, FREE_POINTS.quest);
}

export function onLoginClaimed(save: ShopSave): void {
  addPerkPoints(save, FREE_POINTS.login);
}

export const passKey = (tier: number, gold: boolean): string => `${gold ? 'g' : 'f'}${tier}`;

export function canClaimPass(save: ShopSave, tier: number, gold: boolean): boolean {
  return tier >= 1 && tier <= passTier(save.passXp) && (!gold || hasPass(save)) && !save.passClaimed.includes(passKey(tier, gold));
}

export type PassGain = RewardBundle & { keys: number; skins: string[] };

function grantPass(save: ShopSave, tier: number, gold: boolean, rng: Rng, into: PassGain): void {
  const reward = passReward(tier, gold);
  const bundle: RewardBundle = { coins: reward.coins ?? 0, gems: reward.gems ?? 0, shards: {} };
  if (reward.shards) {
    const pool = unitsOfRarity(reward.shards.rarity);
    addShards(bundle.shards, pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!.id, reward.shards.amount);
  }
  if (reward.skin) {
    // Đã mua trước bằng Đá thì hoàn lại giá trị bằng Đá.
    if (owns(save, reward.skin)) bundle.gems += getSkin(reward.skin)!.price || 300;
    else {
      own(save, reward.skin);
      into.skins.push(reward.skin);
    }
  }
  grant(save, bundle);
  save.goldenKeys += reward.keys ?? 0;
  save.passClaimed = [...save.passClaimed, passKey(tier, gold)];
  into.coins += bundle.coins;
  into.gems += bundle.gems;
  into.keys += reward.keys ?? 0;
  for (const [id, n] of Object.entries(bundle.shards)) addShards(into.shards, id, n);
}

/** Nhận một mốc, hoặc mọi mốc đang chờ khi không truyền `only`. */
export function claimPass(save: ShopSave, rng: Rng, only?: { tier: number; gold: boolean }): PassGain | null {
  const gain: PassGain = { ...emptyBundle(), keys: 0, skins: [] };
  let any = false;
  for (let tier = 1; tier <= PASS_TIERS; tier++) {
    for (const gold of [false, true]) {
      if ((only && (only.tier !== tier || only.gold !== gold)) || !canClaimPass(save, tier, gold)) continue;
      grantPass(save, tier, gold, rng, gain);
      any = true;
    }
  }
  return any ? gain : null;
}

export const anyPassClaimable = (save: ShopSave): boolean =>
  Array.from({ length: passTier(save.passXp) }, (_, i) => i + 1).some((tier) => canClaimPass(save, tier, false) || canClaimPass(save, tier, true));
