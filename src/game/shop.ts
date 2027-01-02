// Lõi Cửa Hàng, Đặc Quyền và Skin. Thuần TS: không DOM, không đồng hồ máy.
// PRNG, `now` (ms) và `today` (YYYY-MM-DD) đều truyền từ ngoài vào để test xác định.
// Nguyên tắc: skin và đặc quyền chỉ đổi ngoại hình, tiện ích và tốc độ tiến độ, KHÔNG cộng sát thương/máu.
import {
  addShards, bumpQuests, emptyBundle, grant, mergeBundle, weekKey,
  type ChestTier, type MatchRewards, type MetaSave, type QuestScope, type RewardBundle, type Rng,
} from './meta.ts';
import { breakPiggy, feedPiggy, piggyFull, piggyGain, randomRelic, type PiggySave, type WheelSave } from './outpost.ts';
import type { FundSave } from './fund.ts';
import { EVENT_GOALS, isWeekend, type EventId } from './events.ts';
import { RECIPES } from './recipes.ts';
import { mulberry32 } from './rng.ts';
import { getUnit, unitsOfRarity } from './units.ts';
import type { UnitRarity } from './types.ts';

// ---------------------------------------------------------------- Danh mục Skin

export type SkinSlot = 'dice' | 'board' | 'mascot' | 'fx' | 'mythic' | 'frame';
/** Ô chỉ mặc 1 món; `mythic` mặc riêng cho từng Thần Thoại. */
export type SingleSlot = Exclude<SkinSlot, 'mythic'>;
export type SkinRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type UnlockSource = 'default' | 'gems' | 'pass' | 'badge' | 'pass_or_gems' | 'vip_or_gems' | 'collector' | 'charter' | 'season' | 'patron' | 'event';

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
/** Biến thể có id không bắt đầu bằng id đơn vị. */
const MYTHIC_ALIAS: Record<string, string> = { myth_rook_silver: 'myth_tempest_rook', myth_alch_azure: 'myth_solar_alchemist' };
/** Thần Thoại mà skin `mythic` này thay ngoại hình (id mặc định = id đơn vị). */
export const mythicUnitOf = (skinId: string): string => MYTHIC_ALIAS[skinId] ?? MYTHIC_IDS.find((id) => skinId === id || skinId.startsWith(`${id}_`)) ?? '';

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
  skin('dice', 'dice_marble', 'epic', 440),
  skin('dice', 'dice_phoenix', 'legendary', 580),
  skin('board', 'board_sandstone', 'common', 0),
  skin('board', 'board_slate', 'rare', 280),
  skin('board', 'board_jade', 'epic', 360),
  skin('board', 'board_amber_hall', 'epic', 440),
  skin('board', 'board_astral', 'legendary', 580),
  skin('board', 'board_marble', 'epic', 420),
  skin('board', 'board_steam', 'epic', 480),
  skin('board', 'board_sakura', 'legendary', 560),
  skin('board', 'board_sun_temple', 'legendary', 560),
  skin('dice', 'dice_clover', 'epic', 0, 'event'),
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
  skin('mascot', 'pip_pharaoh', 'legendary', 560),
  skin('mascot', 'pip_bard', 'epic', 420),
  skin('mascot', 'pip_festival', 'legendary', 0, 'event'),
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
  skin('fx', 'fx_clover', 'rare', 0, 'event'),
  // Ngoại hình mặc định của Thần Thoại / khung không cộng Điểm Sưu Tập (ai cũng có sẵn).
  ...MYTHIC_IDS.map((id) => ({ ...skin('mythic', id, 'common', 0), collectorPoints: 0 })),
  skin('mythic', 'myth_tempest_rook_blood', 'legendary', 640),
  skin('mythic', 'myth_glacier_king_aurora', 'legendary', 640),
  skin('mythic', 'myth_solar_alchemist_moon', 'legendary', 640),
  skin('mythic', 'myth_dice_sovereign_dragon', 'legendary', 720),
  skin('mythic', 'myth_rook_silver', 'legendary', 660),
  skin('mythic', 'myth_alch_azure', 'legendary', 660),
  { ...skin('frame', 'frame_sandstone', 'common', 0), collectorPoints: 0 },
  skin('frame', 'frame_jade', 'rare', 200),
  skin('frame', 'frame_silver', 'rare', 240),
  skin('frame', 'frame_aurora', 'epic', 360),
  skin('frame', 'frame_dragon', 'legendary', 500),
  skin('frame', 'frame_citadel_royal', 'legendary', 520),
  skin('frame', 'frame_galaxy', 'legendary', 0, 'collector'),
  skin('frame', 'frame_charter', 'legendary', 0, 'charter'),
  skin('frame', 'frame_season', 'legendary', 0, 'season'),
  skin('frame', 'frame_patron', 'legendary', 0, 'patron'),
  skin('frame', 'frame_festival', 'epic', 0, 'event'),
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
  // `keys` = số Chìa Ngọc tặng kèm.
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
  { id: 'bundle_sun_temple', price: 139000, discount: 35, skins: ['pip_pharaoh', 'dice_phoenix', 'board_sun_temple'], keys: 2 },
  { id: 'bundle_silver_thunder', price: 129000, discount: 35, skins: ['myth_rook_silver', 'dice_marble', 'frame_citadel_royal'], keys: 1 },
  { id: 'bundle_windsong', price: 99000, discount: 35, skins: ['pip_bard', 'myth_alch_azure', 'fx_petal'], keys: 0 },
];
export const getBundle = (id: string): BundleDef | undefined => BUNDLES.find((b) => b.id === id);

// ---------------------------------------------------------------- Save

export interface MarketState {
  day: string;
  /** Số lần đã làm mới trong ngày (đổi luôn bộ hàng). */
  refresh: number;
  bought: number[];
}

export interface ShopSave extends MetaSave, WheelSave, PiggySave, FundSave {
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
  /** Ngày cuối còn hiệu lực của Thẻ Tuần / Thẻ Tháng, '' = chưa mua. */
  weeklyUntil: string;
  monthlyUntil: string;
  /** Mốc đã nhận theo ngày/tuần: weekly, monthly, noads, charter, patron, chest, insurance, weekend, trial.<skin>. */
  claims: Record<string, string>;
  /** Số lượt bảo hiểm Gamble đã dùng trong ngày `claims.insurance`. */
  insuranceUsed: number;
  /** Điểm Bậc Hội Viên. */
  perkPoints: number;
  /** Bậc đã nhận thưởng. */
  patronClaimed: number[];
  passXp: number;
  /** "f5" = mốc 5 nhánh Miễn Phí, "g5" = nhánh Vàng. */
  passClaimed: string[];
  pityLegend: number;
  pityMythic: number;
  market: MarketState;
  collectorClaimed: number[];
  winStreak: number;
  /** Chuỗi trước trận đang kết toán (để hồi sinh rồi thắng không mất chuỗi). */
  streakHeld: number;
  eventWeek: string;
  eventClaimed: number[];
  /** Ưu đãi chớp nhoáng đang chạy; id '' = không có. */
  flash: { id: string; until: number };
  flashSeen: string[];
  mythicForged: boolean;
  /** Lượt Tiếp Tế Quảng Cáo trong ngày; `readyAt` = lúc hết hồi (ms). */
  supply: { day: string; counts: Record<string, number>; readyAt: number };
  /** Tăng Tốc Phiên đang mượn; speed 2/3, `until` = ms. */
  boost: { speed: 2 | 3; until: number };
  /** Số rương/chìa cũ vừa đổi thành Chìa Ấn, chờ báo 1 lần. */
  notice: number;
  /** Chặng đã nhận quà Vượt Chặng lần đầu. */
  claimedStageMilestones: number[];
  /** Số Rương Công Thức đã mở kể từ lần bảo hiểm trước. */
  pityRecipe: number;
  /** Quầy Đổi Mảnh Dư: số lần đã đổi mỗi ô trong tuần. */
  exchange: { week: string; counts: Record<string, number> };
}

type MetaOnly = Exclude<keyof MetaSave, 'keys' | 'spins' | 'relicLevels' | 'relicShards' | 'equippedRelics'>;
/** Trường do Cửa Hàng quản lý. `bestWave`/`totalClears` thuộc hồ sơ nên không nằm ở đây. */
export const emptyShop = (): Omit<ShopSave, MetaOnly | 'bestWave' | 'totalClears'> => ({
  skins: [],
  equippedDiceSkin: DEFAULT_SKINS.dice, equippedBoardSkin: DEFAULT_SKINS.board,
  equippedMascotSkin: DEFAULT_SKINS.mascot, equippedFxSkin: DEFAULT_SKINS.fx,
  equippedMythicSkin: {}, equippedFrameSkin: DEFAULT_SKINS.frame,
  trialSkin: '', purchases: [], weeklyUntil: '', monthlyUntil: '', claims: {}, insuranceUsed: 0, perkPoints: 0, patronClaimed: [],
  passXp: 0, passClaimed: [], pityLegend: 0, pityMythic: 0, market: { day: '', refresh: 0, bought: [] }, collectorClaimed: [],
  keys: { stone: 0, jade: 0, royal: 0 }, spins: 0, relicLevels: {}, relicShards: {}, equippedRelics: [],
  luck: 0, piggy: { gems: 0, coins: 0 }, piggyWeek: '', fundClaimed: [], bestStreak: 0, winStreak: 0, streakHeld: 0,
  eventWeek: '', eventClaimed: [], supply: { day: '', counts: {}, readyAt: 0 }, boost: { speed: 2, until: 0 }, flash: { id: '', until: 0 }, flashSeen: [], mythicForged: false, notice: 0,
  claimedStageMilestones: [], pityRecipe: 0, exchange: { week: '', counts: {} },
});

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / 86_400_000;

// ---------------------------------------------------------------- Đặc Quyền

export const hasNoAds = (save: ShopSave): boolean => save.purchases.includes('no_ads_vip');
export const hasCharter = (save: ShopSave): boolean => save.purchases.includes('lifetime_charter');
export const hasPassPlus = (save: ShopSave): boolean => save.purchases.includes('dice_pass_plus');
export const hasPass = (save: ShopSave): boolean => save.purchases.includes('dice_pass') || hasPassPlus(save);
export const monthlyActive = (save: ShopSave, today: string): boolean => save.monthlyUntil >= today;
export const weeklyActive = (save: ShopSave, today: string): boolean => save.weeklyUntil >= today;
const daysLeft = (until: string, today: string): number => (until >= today ? dayNumber(until) - dayNumber(today) + 1 : 0);
export const monthlyDaysLeft = (save: ShopSave, today: string): number => daysLeft(save.monthlyUntil, today);
export const weeklyDaysLeft = (save: ShopSave, today: string): number => daysLeft(save.weeklyUntil, today);

// ---------------------------------------------------------------- Bậc Hội Viên 1–8

export const PATRON_POINTS = [30, 100, 250, 500, 900, 1500, 2400, 3600] as const;
export const patronRank = (points: number): number => PATRON_POINTS.filter((p) => points >= p).length;
/** Điểm cho người chơi miễn phí; mỗi lượt quay Cổ Vật +1. */
export const FREE_POINTS = { daily: 1, weekly: 3, login: 2 };
export const PATRON_SKIN = 'frame_patron';

export interface PatronReward {
  spins?: number;
  gems?: number;
  keys?: Partial<Record<ChestTier, number>>;
  relics?: Record<string, number>;
  skin?: string;
}

/** Thưởng nhận 1 lần khi đạt bậc. */
export const PATRON_REWARDS: readonly PatronReward[] = [
  { spins: 3 },
  { relics: { relic_rust_coin: 2 } },
  { spins: 3, keys: { jade: 1 } },
  { relics: { relic_silver_die: 3 }, gems: 100 },
  { spins: 5, keys: { royal: 1 } },
  { skin: BADGE_SKIN, relics: { relic_ally_gear: 3 } },
  { spins: 10, keys: { royal: 2 }, gems: 300 },
  { skin: PATRON_SKIN, relics: { relic_ivory_crown: 5 }, gems: 600 },
];

export const canClaimPatron = (save: ShopSave, rank: number): boolean =>
  rank >= 1 && rank <= patronRank(save.perkPoints) && !save.patronClaimed.includes(rank);
export const anyPatronClaimable = (save: ShopSave): boolean => PATRON_REWARDS.some((_, i) => canClaimPatron(save, i + 1));

export function claimPatron(save: ShopSave, rank: number): RewardBundle | null {
  const reward = PATRON_REWARDS[rank - 1];
  if (!reward || !canClaimPatron(save, rank)) return null;
  const bundle: RewardBundle = { coins: 0, gems: reward.gems ?? 0, shards: {}, spins: reward.spins, keys: reward.keys, relics: reward.relics };
  if (reward.skin) {
    if (owns(save, reward.skin)) bundle.gems += getSkin(reward.skin)!.price || 300;
    else own(save, reward.skin);
  }
  grant(save, bundle);
  save.patronClaimed = [...save.patronClaimed, rank];
  return bundle;
}

export interface Perks {
  level: number;
  weekly: boolean;
  monthly: boolean;
  charter: boolean;
  noAds: boolean;
  pass: boolean;
  speeds: (1 | 2 | 3)[];
  /** % Xu thưởng thêm cuối trận. */
  coinBonus: number;
  /** Số lượt bảo hiểm Gamble mỗi ngày. */
  insurance: number;
  /** Vé Quay/ngày theo Bậc Hội Viên. */
  patronSpins: number;
  freeRefreshes: number;
  refreshCost: number;
  marketDiscount: number;
}

export function perksOf(save: ShopSave, today: string): Perks {
  const level = patronRank(save.perkPoints);
  const weekly = weeklyActive(save, today);
  const monthly = monthlyActive(save, today);
  const charter = hasCharter(save);
  const noAds = hasNoAds(save);
  const pass = hasPass(save);
  const speeds: (1 | 2 | 3)[] = monthly || charter || level >= 4 ? [1, 2, 3] : noAds ? [1, 2] : [1];
  return {
    level, weekly, monthly, charter, noAds, pass, speeds,
    coinBonus: (weekly ? 10 : 0) + (monthly ? 20 : 0) + (level >= 3 ? 10 : 0) + (level >= 7 ? 10 : 0),
    insurance: (monthly ? 1 : 0) + (level >= 6 ? 1 : 0),
    patronSpins: level >= 7 ? 2 : level >= 5 ? 1 : 0,
    freeRefreshes: 1 + (pass ? 1 : 0) + (level >= 2 ? 1 : 0),
    refreshCost: noAds ? 16 : 20,
    marketDiscount: Math.round(((charter ? 0.15 : 0) + (level >= 8 ? 0.1 : 0)) * 100) / 100,
  };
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

export type DailyKind = 'weekly' | 'monthly' | 'noads' | 'charter' | 'patron' | 'chest';
export const DAILY_KINDS: readonly DailyKind[] = ['weekly', 'monthly', 'noads', 'charter', 'patron', 'chest'];
export const WEEKLY = { days: 7, gemsNow: 100, dailyGems: 30, dailySpins: 1, coins: 10 };
export const MONTHLY = { days: 30, gemsNow: 300, dailyGems: 60, dailyKeys: 1, coins: 20 };
export const CHARTER = { gemsNow: 800, dailySpins: 2 };
export const NOADS_DAILY_GEMS = 40;

/** `chest` = Chìa Đá quà tuần của Bậc Hội Viên 2 trở lên. */
export function canClaimPerk(save: ShopSave, kind: DailyKind, today: string): boolean {
  const perks = perksOf(save, today);
  const open = { weekly: perks.weekly, monthly: perks.monthly, noads: perks.noAds, charter: perks.charter, patron: perks.patronSpins > 0, chest: perks.level >= 2 }[kind];
  const stamp = kind === 'chest' ? weekKey(today) : today;
  // So chuỗi ngày: vặn lùi đồng hồ không nhận lại được.
  return open && (save.claims[kind] ?? '') < stamp;
}

export const anyPerkClaimable = (save: ShopSave, today: string): boolean => DAILY_KINDS.some((kind) => canClaimPerk(save, kind, today));

export function claimPerk(save: ShopSave, kind: DailyKind, today: string): RewardBundle | null {
  if (!canClaimPerk(save, kind, today)) return null;
  const bundle = emptyBundle();
  if (kind === 'weekly') Object.assign(bundle, { gems: WEEKLY.dailyGems, spins: WEEKLY.dailySpins });
  else if (kind === 'monthly') Object.assign(bundle, { gems: MONTHLY.dailyGems, keys: { stone: MONTHLY.dailyKeys } });
  else if (kind === 'noads') bundle.gems = NOADS_DAILY_GEMS;
  else if (kind === 'charter') bundle.spins = CHARTER.dailySpins;
  else if (kind === 'patron') bundle.spins = perksOf(save, today).patronSpins;
  else bundle.keys = { stone: 1 };
  grant(save, bundle);
  save.claims[kind] = kind === 'chest' ? weekKey(today) : today;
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

/** Thẻ Hoàng Gia: mỗi skin được dùng thử không quảng cáo 1 lần/ngày. */
export const freeTrial = (save: ShopSave, id: string, today: string): boolean => hasCharter(save) && (save.claims[`trial.${id}`] ?? '') < today;

export function startTrial(save: ShopSave, id: string, today: string): boolean {
  if (!getSkin(id) || canUse(save, id, today)) return false;
  if (freeTrial(save, id, today)) save.claims[`trial.${id}`] = today;
  save.trialSkin = id;
  return true;
}

/** Gọi khi một trận kết thúc hoặc người chơi rời trận. */
export function endTrial(save: ShopSave): void {
  save.trialSkin = '';
}

export function buySkin(save: ShopSave, id: string, today = ''): boolean {
  const def = getSkin(id);
  const price = skinGemPrice(id, today);
  if (!def || !def.price || owns(save, id) || save.gems < price) return false;
  save.gems -= price;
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
  save.keys.jade += step.keys;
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
  spins?: number;
  keys?: Partial<Record<ChestTier, number>>;
  passXp?: number;
  /** Mảnh Bùa ngẫu nhiên thuộc bậc này. */
  relic?: { rarity: 'rare' | 'epic'; shards: number };
  /** Nhãn giá trị ×3 / ×4 / ×5. */
  value?: 3 | 4 | 5;
  once?: boolean;
  /** Phải mua gói này trước. */
  after?: string;
  /** Mảnh Thẻ ngẫu nhiên theo bậc. */
  shards?: { rarities: UnitRarity[]; amount: number };
  /** Người mua phải chọn: Huyền Thoại hoặc Công Thức. */
  choice?: 'legend' | 'recipe';
  /** Chỉ mở khi đã đi tới Wave này. */
  unlockWave?: number;
}

/** Gói Tướng Huyền Thoại: chọn 1 trong 3. */
export const LEGEND_CHOICES = ['magma_anvil', 'silver_gambit', 'chronos_owl'] as const;
export const LEGEND_SHARDS = 10;
/** Gói Rèn Thần Thoại: số mảnh mỗi nguyên liệu, theo bậc. */
export const FORGE_SHARDS: Record<UnitRarity, number> = { common: 20, rare: 12, epic: 8, legendary: 5, mythic: 0 };
export const recipeShards = (recipeId: string): Record<string, number> =>
  Object.fromEntries((RECIPES.find((r) => r.id === recipeId)?.ingredients ?? []).map((id) => [id, FORGE_SHARDS[getUnit(id).rarity]]));

const milestonePack = (act: number, price: number, gems: number, coins: number, keys: Partial<Record<ChestTier, number>>, value: 4 | 5): Product =>
  ({ sku: `milestone_act_${act}`, price, gems, coins, keys, once: true, unlockWave: act * 10, value });

export const PRODUCTS: readonly Product[] = [
  { sku: 'weekly_pass', price: 29000, gems: WEEKLY.gemsNow, value: 4 },
  { sku: 'monthly_vip', price: 79000, gems: MONTHLY.gemsNow, value: 5 },
  { sku: 'no_ads_vip', price: 119000, once: true },
  { sku: 'lifetime_charter', price: 249000, gems: CHARTER.gemsNow, once: true, value: 5 },
  { sku: 'dice_pass', price: 199000, once: true, value: 4 },
  { sku: 'dice_pass_plus', price: 299000, once: true, value: 4 },
  { sku: 'starter_1', price: 19000, gems: 150, coins: 1500, spins: 3, keys: { stone: 2 }, once: true, value: 3 },
  { sku: 'starter_2', price: 49000, gems: 400, coins: 4000, spins: 6, keys: { jade: 2 }, once: true, after: 'starter_1', value: 4 },
  { sku: 'starter_3', price: 99000, gems: 900, coins: 9000, spins: 10, keys: { royal: 2 }, relic: { rarity: 'epic', shards: 4 }, once: true, after: 'starter_2', value: 5 },
  { sku: 'wave_fund', price: 99000, once: true, value: 5 },
  { sku: 'piggy_silver', price: 29000, value: 3 },
  { sku: 'piggy_royal', price: 69000, value: 4 },
  { sku: 'wheel_pack_10', price: 49000, spins: 10, value: 3 },
  { sku: 'wheel_pack_30', price: 119000, spins: 30, value: 4 },
  { sku: 'relic_bundle', price: 79000, coins: 1000, relic: { rarity: 'epic', shards: 4 }, value: 3 },
  { sku: 'legend_choice_pack', price: 129000, gems: 200, choice: 'legend', value: 3 },
  { sku: 'key_pack_5', price: 39000, keys: { stone: 2, jade: 2, royal: 1 }, value: 3 },
  { sku: 'key_pack_15', price: 99000, keys: { stone: 6, jade: 6, royal: 3 }, value: 4 },
  { sku: 'weekend_dice_bundle', price: 89000, gems: 300, coins: 1500, spins: 8, keys: { jade: 2 }, passXp: 300, value: 4 },
  { sku: 'flash_wave15', price: 19000, gems: 100, spins: 8, value: 5 },
  { sku: 'flash_mythic', price: 49000, gems: 200, keys: { jade: 2, royal: 1 }, value: 4 },
  { sku: 'flash_piggy', price: 39000, gems: 400, spins: 5, value: 3 },
  { sku: 'flash_weekend', price: 29000, gems: 150, spins: 6, keys: { stone: 2 }, value: 4 },
  { sku: 'pack_shards_basic', price: 29000, coins: 600, shards: { rarities: ['common', 'common', 'rare'], amount: 10 }, value: 3 },
  { sku: 'pack_epic_boost', price: 69000, gems: 150, shards: { rarities: ['epic', 'epic'], amount: 6 }, value: 3 },
  { sku: 'pack_mythic_forge', price: 149000, gems: 100, choice: 'recipe', value: 4 },
  { sku: 'pack_keys_5', price: 39000, keys: { stone: 5 }, value: 3 },
  { sku: 'pack_keys_royal_3', price: 79000, keys: { royal: 3 }, value: 3 },
  { sku: 'monday_supply', price: 49000, gems: 150, coins: 800, keys: { stone: 2, jade: 1 }, value: 4 },
  milestonePack(1, 29000, 250, 2000, { stone: 2 }, 4),
  milestonePack(2, 49000, 450, 3500, { jade: 2 }, 4),
  milestonePack(3, 69000, 700, 5000, { jade: 3 }, 4),
  milestonePack(4, 99000, 1100, 8000, { royal: 2 }, 5),
  milestonePack(5, 149000, 1800, 12000, { royal: 4 }, 5),
  // Ưu Đãi Nhanh: ruột đổi theo ngày (xem `dealShards`, `dailySkinDeal`), mỗi gói 1 lần/ngày.
  { sku: 'deal_shards', price: 19000, value: 3 },
  { sku: 'deal_supply', price: 19000, gems: 60, coins: 500, keys: { jade: 1 }, value: 3 },
  { sku: 'deal_skin', price: 25000 },
  { sku: 'gems_xs', price: 12000, gems: 60 },
  { sku: 'gems_s', price: 22000, gems: 120 },
  { sku: 'gems_m', price: 59000, gems: 360 },
  { sku: 'gems_l', price: 119000, gems: 800 },
  { sku: 'gems_xl', price: 249000, gems: 1800 },
  { sku: 'gems_xxl', price: 499000, gems: 4000 },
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

// ------------------------------------------------ Ưu Đãi Nhanh theo ngày, khuyến mãi skin theo tuần

export const DEAL_SKUS = ['deal_shards', 'deal_supply', 'deal_skin'] as const;
export const SKIN_OFF = 20;

const seeded = <T>(list: readonly T[], seed: string, n: number): T[] => {
  const rng = mulberry32(hash(seed));
  const pool = [...list];
  return Array.from({ length: Math.min(n, pool.length) }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
};
const soldSkins = (): SkinDef[] => SKINS.filter((s) => s.price > 0);

/** Skin lẻ của Ưu Đãi Nhanh hôm nay. */
export const dailySkinDeal = (today: string): string => seeded(soldSkins(), `deal#${today}`, 1)[0]!.id;
/** 2 skin lẻ giảm giá của tuần. */
export const weeklySkinDeals = (today: string): string[] => seeded(soldSkins(), `week#${weekKey(today)}`, 2).map((s) => s.id);
/** Bộ Skin Tiêu Điểm của tuần. */
export const weeklySpotlight = (today: string): string => seeded(BUNDLES, `spot#${weekKey(today)}`, 1)[0]!.id;

/** Gói Mảnh của Ưu Đãi Nhanh: Hiếm hoặc Sử Thi, đổi theo ngày. */
export function dealShards(today: string): Record<string, number> {
  const rng = mulberry32(hash(`shards#${today}`));
  const rarity: UnitRarity = rng() < 0.5 ? 'rare' : 'epic';
  const pool = unitsOfRarity(rarity);
  return { [pool[Math.floor(rng() * pool.length)]!.id]: rarity === 'rare' ? 15 : 8 };
}

/** Giá Đá của 1 skin, đã trừ khuyến mãi đang chạy; `today` rỗng = giá gốc. */
export function skinGemPrice(id: string, today = ''): number {
  const price = getSkin(id)?.price ?? 0;
  const off = today && (weeklySkinDeals(today).includes(id) || dailySkinDeal(today) === id);
  return off ? Math.round((price * (100 - SKIN_OFF)) / 1000) * 10 : price;
}

// ------------------------------------------------ Flash Deal 24 giờ

export const FLASH_MS = 24 * 60 * 60 * 1000;
export const FLASH_SKUS = ['flash_wave15', 'flash_mythic', 'flash_piggy', 'flash_weekend'] as const;

export const flashActive = (save: ShopSave, now: number): string => (save.flash.id && save.flash.until > now ? save.flash.id : '');

/** Bật ưu đãi đúng cột mốc: mỗi mốc 1 lần (cuối tuần: mỗi tuần 1 lần), mỗi lúc 1 ưu đãi. */
export function refreshFlash(save: ShopSave, today: string, now: number): boolean {
  if (flashActive(save, now)) return false;
  const triggers: [string, string, boolean][] = [
    ['flash_wave15', 'flash_wave15', save.bestWave >= 15],
    ['flash_mythic', 'flash_mythic', save.mythicForged],
    ['flash_piggy', 'flash_piggy', piggyFull(save)],
    ['flash_weekend', `flash_weekend:${weekKey(today)}`, isWeekend(today)],
  ];
  const next = triggers.find(([, seen, ready]) => ready && !save.flashSeen.includes(seen));
  if (!next) return false;
  save.flash = { id: next[0], until: now + FLASH_MS };
  save.flashSeen = [...save.flashSeen, next[1]];
  return true;
}

// ------------------------------------------------ Mua

export interface PurchaseOptions {
  /** Đồng hồ máy (ms) để kiểm Flash Deal. */
  now?: number;
  rng?: Rng;
  /** Tướng chọn trong Gói Huyền Thoại. */
  choice?: string;
}

export function canPurchase(save: ShopSave, sku: string, today: string, now = 0): boolean {
  const product = getProduct(sku);
  if (!product) return false;
  if (getBundle(sku)) return !isComboFullyOwned(save, sku);
  if (product.once && save.purchases.includes(sku)) return false;
  // Đã có Cao Cấp thì không bán lại Vé thường.
  if (sku === 'dice_pass' && hasPassPlus(save)) return false;
  if (sku.startsWith('piggy_')) return piggyFull(save);
  if (sku.startsWith('flash_')) return flashActive(save, now) === sku;
  if (sku === 'weekend_dice_bundle') return isWeekend(today) && (save.claims.weekend ?? '') < weekKey(today);
  if (sku === 'monday_supply') return (save.claims.monday ?? '') < weekKey(today);
  if (sku.startsWith('deal_')) return (save.claims[sku] ?? '') < today && !(sku === 'deal_skin' && owns(save, dailySkinDeal(today)));
  if (product.unlockWave && save.bestWave < product.unlockWave) return false;
  return !product.after || save.purchases.includes(product.after);
}

export const validChoice = (product: Product, choice?: string): boolean =>
  !product.choice || (product.choice === 'legend' ? LEGEND_CHOICES.some((id) => id === choice) : RECIPES.some((r) => r.id === choice));

/** Mảnh Thẻ trong ruột gói (ngẫu nhiên, tự chọn hoặc theo ngày). */
function packShards(product: Product, today: string, choice: string | undefined, rng: Rng): Record<string, number> {
  const out: Record<string, number> = {};
  for (const rarity of product.shards?.rarities ?? []) {
    const pool = unitsOfRarity(rarity);
    addShards(out, pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!.id, product.shards!.amount);
  }
  if (product.choice === 'legend') addShards(out, choice!, LEGEND_SHARDS);
  if (product.choice === 'recipe') for (const [id, n] of Object.entries(recipeShards(choice!))) addShards(out, id, n);
  if (product.sku === 'deal_shards') for (const [id, n] of Object.entries(dealShards(today))) addShards(out, id, n);
  return out;
}

/** Giao ruột một gói và đánh dấu giới hạn. `gems` = số Đá được cộng (đổi bằng Đá thì 0). Không kiểm giá. */
export function deliverPack(save: ShopSave, sku: string, today: string, gems: number, options: PurchaseOptions = {}): void {
  const { choice } = options;
  const rng = options.rng ?? mulberry32(hash(`${today}#${sku}#${save.purchases.length}#${save.gems}`));
  const product = getProduct(sku)!;
  grant(save, {
    gems, coins: product.coins ?? 0, shards: packShards(product, today, choice, rng),
    spins: product.spins, keys: product.keys,
    relics: product.relic ? randomRelic(product.relic.rarity, product.relic.shards, rng) : undefined,
  });
  if (product.passXp) addPassXp(save, product.passXp);
  if (sku === 'deal_skin') own(save, dailySkinDeal(today));
  if (sku === 'lifetime_charter') own(save, 'frame_charter');
  if (sku === 'dice_pass_plus') own(save, 'frame_season');
  if (sku === 'weekend_dice_bundle') save.claims.weekend = weekKey(today);
  if (sku === 'monday_supply') save.claims.monday = weekKey(today);
  if (sku.startsWith('deal_')) save.claims[sku] = today;
  if (!save.purchases.includes(sku)) save.purchases = [...save.purchases, sku];
}

/** Trao hàng sau khi cổng thanh toán báo thành công. */
export function applyPurchase(save: ShopSave, sku: string, today: string, options: PurchaseOptions = {}): boolean {
  const { now = 0, choice } = options;
  if (!canPurchase(save, sku, today, now)) return false;
  const product = getProduct(sku)!;
  if (!validChoice(product, choice)) return false;
  const rng = options.rng ?? mulberry32(hash(`${today}#${sku}#${save.purchases.length}#${save.gems}`));
  const bundle = getBundle(sku);
  const paid = bundle ? bundlePrice(save, sku) : product.price;
  const double = firstBuyDoubles(save, sku) ? 2 : 1;
  if (bundle) {
    for (const id of bundle.skins) own(save, id);
    save.keys.jade += bundle.keys;
  }
  if (sku === 'monthly_vip') {
    const from = monthlyActive(save, today) ? save.monthlyUntil : addDays(today, -1);
    save.monthlyUntil = addDays(from, MONTHLY.days);
  }
  if (sku === 'weekly_pass') {
    const from = weeklyActive(save, today) ? save.weeklyUntil : addDays(today, -1);
    save.weeklyUntil = addDays(from, WEEKLY.days);
  }
  if (sku === 'piggy_silver' || sku === 'piggy_royal') breakPiggy(save, sku === 'piggy_royal', rng);
  if (sku.startsWith('flash_')) save.flash = { id: '', until: 0 };
  deliverPack(save, sku, today, (product.gems ?? 0) * double, { ...options, rng });
  save.perkPoints += Math.round(paid / 1000);
  return true;
}

/** Khôi phục quyền sở hữu gói mua 1 lần và Bộ Đồ; không phát lại Đá/Xu/Vé. Gói có hạn cần cửa hàng trả ngày hết hạn. */
export function restoreEntitlements(save: ShopSave, skus: readonly string[]): number {
  let restored = 0;
  for (const sku of skus) {
    const bundle = getBundle(sku);
    if ((!bundle && !getProduct(sku)?.once) || save.purchases.includes(sku)) continue;
    save.purchases = [...save.purchases, sku];
    for (const id of bundle?.skins ?? []) own(save, id);
    if (sku === 'lifetime_charter') own(save, 'frame_charter');
    if (sku === 'dice_pass_plus') own(save, 'frame_season');
    restored += 1;
  }
  return restored;
}

export const KEY_PRICE_GEMS = 80;
export const COIN_TRADES: readonly { gems: number; coins: number }[] = [{ gems: 1, coins: 40 }, { gems: 10, coins: 420 }, { gems: 50, coins: 2300 }];

export function buyKey(save: ShopSave): boolean {
  if (save.gems < KEY_PRICE_GEMS) return false;
  save.gems -= KEY_PRICE_GEMS;
  save.keys.jade += 1;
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
  /** Nhãn khuyến mãi của ô. */
  tag?: 'hot' | 20 | 50;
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
  // 8 ô cố định vai trò: Xu · Thường · Hiếm · Sử Thi · Huyền Thoại (hoặc Sử Thi) · Chìa Khóa · Thường · Hiếm.
  const roles: (UnitRarity | 'coins' | 'key')[] = ['coins', 'common', 'rare', 'epic', rng() < 0.5 ? 'legendary' : 'epic', 'key', 'common', 'rare'];
  const used = new Set<string>();
  // Mỗi lượt hàng có 1 ô -50%, 1 ô -20% và 1 ô HOT (không rơi vào ô Xu và Chìa).
  const [half, fifth, hot] = seeded([1, 2, 3, 4, 6, 7], `tag#${state.day}#${state.refresh}`, 3);
  const offers = roles.map((role, slot): MarketOffer => {
    if (role === 'coins') return { slot, kind: 'coins', amount: 600, price: Math.round(12 * off), currency: 'gems' };
    if (role === 'key') return { slot, kind: 'key', amount: 1, price: Math.round(70 * off), currency: 'gems' };
    const deal = SHARD_OFFERS[role]!;
    let unitId = pick(role);
    while (used.has(unitId)) unitId = pick(role);
    used.add(unitId);
    return { slot, kind: 'shard', unitId, amount: deal.amount, price: Math.round(deal.price * off), currency: deal.currency };
  });
  for (const offer of offers) {
    if (offer.slot === half) Object.assign(offer, { tag: 50, price: Math.round(offer.price * 0.5) });
    else if (offer.slot === fifth) Object.assign(offer, { tag: 20, price: Math.round(offer.price * 0.8) });
    else if (offer.slot === hot) offer.tag = 'hot';
  }
  return offers;
}

export function buyOffer(save: ShopSave, slot: number, today: string): boolean {
  const state = marketState(save, today);
  const offer = marketOffers(save, today)[slot];
  if (!offer || state.bought.includes(slot) || save[offer.currency] < offer.price) return false;
  save[offer.currency] -= offer.price;
  if (offer.kind === 'coins') save.coins += offer.amount;
  else if (offer.kind === 'key') save.keys.jade += offer.amount;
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

export const PASS_TIERS = 30;
export const PASS_PLUS_TIERS = 10;
export const PASS_STEP = 100;
export const PASS_XP = { win: 60, wave: 2, daily: 20, weekly: 60 };

export interface PassReward {
  coins?: number;
  gems?: number;
  spins?: number;
  keys?: Partial<Record<ChestTier, number>>;
  shards?: { rarity: UnitRarity; amount: number };
  skin?: string;
}

export function passReward(tier: number, gold: boolean): PassReward {
  if (gold) {
    if (tier === 5 || tier === 15 || tier === 25) return { keys: { jade: 2 } };
    if (tier === 10) return { skin: 'fx_stardust' };
    if (tier === 20) return { skin: 'dice_royal_crown' };
    if (tier === 30) return { keys: { royal: 3 } };
    if (tier === 40) return { spins: 10 };
    const cycle: PassReward[] = [{ gems: 40 }, { shards: { rarity: 'legendary', amount: 5 } }, { spins: 2 }, { shards: { rarity: 'mythic', amount: 3 } }];
    return cycle[tier % cycle.length]!;
  }
  if (tier === 5 || tier === 15 || tier === 25) return { keys: { stone: 1 } };
  const cycle: PassReward[] = [{ coins: 200 }, { shards: { rarity: 'rare', amount: 6 } }, { gems: 10 }, { spins: 1 }];
  return cycle[tier % cycle.length]!;
}

export const passMax = (save: ShopSave): number => PASS_TIERS + (hasPassPlus(save) ? PASS_PLUS_TIERS : 0);
export const passTier = (save: ShopSave): number => Math.min(passMax(save), Math.floor(save.passXp / PASS_STEP));

export function addPassXp(save: ShopSave, xp: number): void {
  const gain = Math.round(xp * (hasPass(save) ? 1.15 : 1));
  // Điểm vượt 30 mốc vẫn được giữ cho người nâng lên Cao Cấp sau.
  save.passXp = Math.min((PASS_TIERS + PASS_PLUS_TIERS) * PASS_STEP, save.passXp + gain);
}
export const matchPassXp = (wave: number, won: boolean): number => wave * PASS_XP.wave + (won ? PASS_XP.win : 0);

export function onQuestClaimed(save: ShopSave, scope: QuestScope): void {
  addPassXp(save, PASS_XP[scope]);
  save.perkPoints += FREE_POINTS[scope];
}

export function onLoginClaimed(save: ShopSave): void {
  save.perkPoints += FREE_POINTS.login;
}

export const passKey = (tier: number, gold: boolean): string => `${gold ? 'g' : 'f'}${tier}`;

export function canClaimPass(save: ShopSave, tier: number, gold: boolean): boolean {
  return tier >= 1 && tier <= passTier(save) && (!gold || hasPass(save)) && !save.passClaimed.includes(passKey(tier, gold));
}

export type PassGain = RewardBundle & { skins: string[] };

function grantPass(save: ShopSave, tier: number, gold: boolean, rng: Rng, into: PassGain): void {
  const reward = passReward(tier, gold);
  const bundle: RewardBundle = { coins: reward.coins ?? 0, gems: reward.gems ?? 0, shards: {}, spins: reward.spins, keys: reward.keys };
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
  save.passClaimed = [...save.passClaimed, passKey(tier, gold)];
  mergeBundle(into, bundle);
}

/** Nhận một mốc, hoặc mọi mốc đang chờ khi không truyền `only`. */
export function claimPass(save: ShopSave, rng: Rng, only?: { tier: number; gold: boolean }): PassGain | null {
  const gain: PassGain = { ...emptyBundle(), skins: [] };
  let any = false;
  for (let tier = 1; tier <= passMax(save); tier++) {
    for (const gold of [false, true]) {
      if ((only && (only.tier !== tier || only.gold !== gold)) || !canClaimPass(save, tier, gold)) continue;
      grantPass(save, tier, gold, rng, gain);
      any = true;
    }
  }
  return any ? gain : null;
}

export const anyPassClaimable = (save: ShopSave): boolean =>
  Array.from({ length: passTier(save) }, (_, i) => i + 1).some((tier) => canClaimPass(save, tier, false) || canClaimPass(save, tier, true));

// ---------------------------------------------------------------- Kết toán thêm sau trận

export interface MatchTally {
  wave: number;
  won: boolean;
}

/** Ống Tiết Kiệm, Chuỗi Thắng và điểm Vé Mùa; sau hồi sinh chỉ bù phần chênh so với `previous`. */
export function settleExtras(save: ShopSave, now: MatchTally, previous: MatchTally | null): void {
  const gain = piggyGain(now.wave, now.won);
  const held = previous ? piggyGain(previous.wave, previous.won) : { gems: 0, coins: 0 };
  feedPiggy(save, gain.gems - held.gems, gain.coins - held.coins);
  addPassXp(save, Math.max(0, matchPassXp(now.wave, now.won) - (previous ? matchPassXp(previous.wave, previous.won) : 0)));
  if (!previous) save.streakHeld = save.winStreak;
  save.winStreak = now.won ? save.streakHeld + 1 : 0;
  save.bestStreak = Math.max(save.bestStreak, save.winStreak);
}

// ---------------------------------------------------------------- Sự Kiện Tuần

export const eventGoalsClaimed = (save: ShopSave, today: string): number[] => (weekKey(today) > save.eventWeek ? [] : save.eventClaimed);

/** Trao mọi mốc sự kiện vừa đạt; mỗi mốc 1 lần/tuần. */
export function claimEventGoals(save: ShopSave, today: string, event: EventId, wave: number): RewardBundle | null {
  const claimed = eventGoalsClaimed(save, today);
  const due = EVENT_GOALS[event].filter((g) => wave >= g.wave && !claimed.includes(g.wave));
  if (!due.length) return null;
  const gain = emptyBundle();
  for (const g of due) mergeBundle(gain, { coins: g.coins, gems: 0, shards: {}, spins: g.spins, keys: { jade: g.jadeKeys } });
  grant(save, gain);
  save.eventWeek = weekKey(today);
  save.eventClaimed = [...claimed, ...due.map((g) => g.wave)];
  return gain;
}
