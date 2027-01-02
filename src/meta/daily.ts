// Sự Kiện xoay vòng theo ngày và kệ Ưu Đãi Hôm Nay. Thuần TS: ngày (YYYY-MM-DD) truyền từ ngoài vào, không đồng hồ, không ngẫu nhiên.
// Nằm ngoài `src/game/`: tiến độ được gom từ SimEvent, lõi trận không biết có sự kiện.
import { questDelta, type RewardBundle, type ChestTier } from '../game/meta.ts';
import { grant } from '../game/meta.ts';
import type { EventId } from '../game/events.ts';
import { SKINS, getSkin, owns, type ShopSave } from '../game/shop.ts';
import type { SimEvent } from '../game/types.ts';

export const THEME_IDS = ['lucky', 'merge', 'boss', 'gold', 'forge', 'coop', 'festival'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

/** `wave` giữ mốc cao nhất trong ngày; các chỉ số còn lại cộng dồn. */
export type Metric = 'summons' | 'gambles' | 'spins' | 'merges' | 'forged' | 'bosses' | 'wave' | 'matches' | 'coins' | 'upgrades' | 'cardUps';

export interface Mission {
  metric: Metric;
  target: number;
  /** Mảnh Skin (đổi skin giới hạn). */
  shards: number;
  coins?: number;
  gems?: number;
  spins?: number;
  keys?: Partial<Record<ChestTier, number>>;
}

export interface Theme {
  id: ThemeId;
  /** Luật trận "Xuất trận sự kiện" (dùng lại 3 biến thể có sẵn). */
  battle: EventId;
  /** Dễ → khó. */
  missions: readonly Mission[];
}

const m = (metric: Metric, target: number, shards: number, extra: Partial<Mission> = {}): Mission => ({ metric, target, shards, ...extra });

/** Thứ Hai → Chủ Nhật. */
export const THEMES: readonly Theme[] = [
  { id: 'lucky', battle: 'dice_rain', missions: [m('summons', 10, 5, { coins: 150 }), m('gambles', 3, 8, { spins: 1 }), m('summons', 60, 12, { gems: 15 }), m('spins', 3, 15, { spins: 2 })] },
  { id: 'merge', battle: 'golden_fair', missions: [m('merges', 3, 5, { coins: 150 }), m('merges', 10, 8, { coins: 300 }), m('forged', 1, 12, { gems: 15 }), m('merges', 25, 15, { keys: { jade: 1 } })] },
  { id: 'boss', battle: 'boss_rush', missions: [m('wave', 10, 5, { coins: 200 }), m('bosses', 2, 8, { gems: 10 }), m('wave', 30, 12, { keys: { jade: 1 } }), m('bosses', 5, 15, { gems: 25 })] },
  { id: 'gold', battle: 'golden_fair', missions: [m('matches', 1, 5, { coins: 200 }), m('coins', 300, 8, { coins: 300 }), m('matches', 3, 12, { coins: 500 }), m('coins', 1200, 15, { gems: 20 })] },
  { id: 'forge', battle: 'dice_rain', missions: [m('upgrades', 2, 5, { coins: 150 }), m('cardUps', 1, 8, { coins: 300 }), m('upgrades', 10, 12, { gems: 15 }), m('forged', 2, 15, { keys: { jade: 1 } })] },
  { id: 'coop', battle: 'boss_rush', missions: [m('wave', 10, 5, { coins: 150 }), m('wave', 20, 8, { spins: 1 }), m('wave', 30, 12, { gems: 20 }), m('wave', 40, 15, { keys: { royal: 1 } })] },
  { id: 'festival', battle: 'golden_fair', missions: [m('matches', 1, 10, { coins: 300 }), m('summons', 40, 12, { spins: 2 }), m('wave', 25, 15, { gems: 25 }), m('bosses', 4, 20, { keys: { royal: 1 } })] },
];

/** 0 = Thứ Hai … 6 = Chủ Nhật. */
export const weekday = (day: string): number => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
export const themeFor = (day: string): Theme => THEMES[weekday(day)]!;
export const eventKey = (day: string): string => `${themeFor(day).id}:${day}`;

// ---------------------------------------------------------------- Tiến độ

export interface DayState {
  day: string;
  progress: Partial<Record<Metric, number>>;
  /** Chỉ số mốc đã nhận. */
  claimed: number[];
  /** Mốc đã nhân đôi Mảnh bằng quảng cáo (chỉ nơi có quảng cáo). */
  doubled: number[];
}
export interface DealState {
  day: string;
  bought: number[];
  /** Ô miễn phí đã nhân đôi. */
  doubled: boolean;
}
export interface DailySave extends ShopSave {
  skinShards: number;
  eventDay: DayState;
  dealDay: DealState;
}

export const emptyDaily = (): Pick<DailySave, 'skinShards' | 'eventDay' | 'dealDay'> => ({
  skinShards: 0,
  eventDay: { day: '', progress: {}, claimed: [], doubled: [] },
  dealDay: { day: '', bought: [], doubled: false },
});

/** Trạng thái của `today`. Sang ngày mới thì trắng lại; vặn lùi đồng hồ thì trả null (không ghi, không nhận). */
export function dayState(save: DailySave, today: string): DayState | null {
  if (today > save.eventDay.day) return { day: today, progress: {}, claimed: [], doubled: [] };
  return today === save.eventDay.day ? save.eventDay : null;
}

export function bumpDaily(save: DailySave, today: string, delta: Partial<Record<Metric, number>>): void {
  const state = dayState(save, today);
  if (!state) return;
  const progress = { ...state.progress };
  for (const [key, n] of Object.entries(delta) as [Metric, number][]) {
    if (!(n > 0)) continue;
    progress[key] = key === 'wave' ? Math.max(progress[key] ?? 0, n) : (progress[key] ?? 0) + n;
  }
  save.eventDay = { ...state, progress };
}

/** Đổi sự kiện trận thành tiến độ; cùng luật với Nhiệm Vụ, thêm lượt nâng bậc trong trận. */
export function dailyDelta(events: readonly SimEvent[], countMatch = true): Partial<Record<Metric, number>> {
  const { summons, merges, gambles, forged, bosses, wave, matches } = questDelta(events, countMatch);
  const upgrades = events.filter((e) => e.type === 'upgrade' && e.side === 'player').length;
  const out: Partial<Record<Metric, number>> = { summons, merges, gambles, forged, bosses, wave, matches, upgrades };
  for (const key of Object.keys(out) as Metric[]) if (!out[key]) delete out[key];
  return out;
}

export interface MissionView extends Mission {
  index: number;
  value: number;
  claimed: boolean;
  ready: boolean;
  doubled: boolean;
}

export function missionsFor(save: DailySave, today: string): MissionView[] {
  const state = dayState(save, today);
  return themeFor(today).missions.map((mission, index) => {
    const value = Math.min(mission.target, state?.progress[mission.metric] ?? 0);
    const claimed = state ? state.claimed.includes(index) : false;
    return { ...mission, index, value, claimed, ready: Boolean(state) && !claimed && value >= mission.target, doubled: state?.doubled.includes(index) ?? false };
  });
}

export const claimableCount = (save: DailySave, today: string): number => missionsFor(save, today).filter((v) => v.ready).length;

/** Nhận một mốc, hoặc mọi mốc đang chờ khi không truyền `only`. */
export function claimMissions(save: DailySave, today: string, only?: number): boolean {
  const due = missionsFor(save, today).filter((v) => v.ready && (only === undefined || v.index === only));
  if (!due.length) return false;
  for (const v of due) {
    grant(save, { coins: v.coins ?? 0, gems: v.gems ?? 0, shards: {}, spins: v.spins, keys: v.keys });
    save.skinShards += v.shards;
  }
  const state = dayState(save, today)!;
  save.eventDay = { ...state, claimed: [...state.claimed, ...due.map((v) => v.index)] };
  return true;
}

/** Thưởng quảng cáo: cộng thêm đúng số Mảnh của mốc đã nhận, mỗi mốc 1 lần. */
export function doubleMission(save: DailySave, today: string, index: number): boolean {
  const view = missionsFor(save, today)[index];
  if (!view?.claimed || view.doubled) return false;
  const state = dayState(save, today)!;
  save.skinShards += view.shards;
  save.eventDay = { ...state, doubled: [...state.doubled, index] };
  return true;
}

// ---------------------------------------------------------------- Skin sự kiện

export const EVENT_SKINS: Record<string, number> = { fx_clover: 90, dice_clover: 130, frame_festival: 180, pip_festival: 320 };
export const eventPrice = (id: string): number => EVENT_SKINS[id] ?? 0;

export function buyEventSkin(save: DailySave, id: string): boolean {
  const price = eventPrice(id);
  if (!price || !getSkin(id) || owns(save, id) || save.skinShards < price) return false;
  save.skinShards -= price;
  save.skins = [...save.skins, id];
  return true;
}

// ---------------------------------------------------------------- Ưu Đãi Hôm Nay

export interface Deal {
  slot: number;
  kind: 'free' | 'skin' | 'key' | 'shards';
  coins?: number;
  gems?: number;
  spins?: number;
  keys?: Partial<Record<ChestTier, number>>;
  shards?: number;
  skin?: string;
  price: number;
  /** Giá gốc, để gạch ngang. */
  was: number;
  currency: 'gems' | 'coins' | 'free';
  off: number;
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
const pick = <T>(list: readonly T[], seed: string): T => list[hash(seed) % list.length]!;
const discounted = (was: number, off: number) => Math.round((was * (100 - off)) / 100);

/** Quà miễn phí đổi theo thứ trong tuần. */
const FREE: readonly Partial<Deal>[] = [
  { spins: 1 }, { coins: 250 }, { keys: { stone: 1 } }, { coins: 400 }, { keys: { stone: 1 } }, { spins: 1 }, { shards: 8 },
];

/** 4 ô: miễn phí · skin giảm giá · Chìa giảm giá · Mảnh Skin bằng Xu. Skin đổi theo ngày, ưu tiên món chưa có. */
export function dealsFor(save: ShopSave, today: string): Deal[] {
  const sold = SKINS.filter((s) => s.price > 0);
  // Thứ tự gốc chỉ phụ thuộc ngày; đã có món đầu thì nhích sang món kế, mua xong ô vẫn giữ nguyên trong ngày.
  const start = hash(`skin#${today}`) % sold.length;
  const bought = (save as DailySave).dealDay;
  const held = bought?.day === today && bought.bought.includes(1);
  const skin = sold.map((_, i) => sold[(start + i) % sold.length]!).find((s) => held || !owns(save, s.id)) ?? sold[start]!;
  const tier = pick(['jade', 'jade', 'royal'] as const, `key#${today}`);
  const keyWas = tier === 'royal' ? 200 : 80;
  const keyOff = pick([25, 30, 40], `keyoff#${today}`);
  const skinOff = pick([25, 30, 35], `skinoff#${today}`);
  return [
    { slot: 0, kind: 'free', ...FREE[weekday(today)], price: 0, was: 0, currency: 'free', off: 0 },
    { slot: 1, kind: 'skin', skin: skin.id, price: discounted(skin.price, skinOff), was: skin.price, currency: 'gems', off: skinOff },
    { slot: 2, kind: 'key', keys: { [tier]: 1 }, price: discounted(keyWas, keyOff), was: keyWas, currency: 'gems', off: keyOff },
    { slot: 3, kind: 'shards', shards: 20, price: 420, was: 600, currency: 'coins', off: 30 },
  ];
}

export function dealState(save: DailySave, today: string): DealState | null {
  if (today > save.dealDay.day) return { day: today, bought: [], doubled: false };
  return today === save.dealDay.day ? save.dealDay : null;
}

function give(save: DailySave, deal: Deal): void {
  const bundle: RewardBundle = { coins: deal.coins ?? 0, gems: deal.gems ?? 0, shards: {}, spins: deal.spins, keys: deal.keys };
  grant(save, bundle);
  save.skinShards += deal.shards ?? 0;
  if (deal.skin && !owns(save, deal.skin)) save.skins = [...save.skins, deal.skin];
}

export function canBuyDeal(save: DailySave, today: string, slot: number): boolean {
  const state = dealState(save, today);
  const deal = dealsFor(save, today)[slot];
  if (!state || !deal || state.bought.includes(slot) || (deal.skin && owns(save, deal.skin))) return false;
  return deal.currency === 'free' || save[deal.currency] >= deal.price;
}

export function buyDeal(save: DailySave, today: string, slot: number): boolean {
  if (!canBuyDeal(save, today, slot)) return false;
  const deal = dealsFor(save, today)[slot]!;
  const state = dealState(save, today)!;
  if (deal.currency !== 'free') save[deal.currency] -= deal.price;
  give(save, deal);
  save.dealDay = { ...state, bought: [...state.bought, slot] };
  return true;
}

/** ×2 ô miễn phí sau khi xem quảng cáo. */
export function doubleFreeDeal(save: DailySave, today: string): boolean {
  const state = dealState(save, today);
  if (!state || !state.bought.includes(0) || state.doubled) return false;
  give(save, dealsFor(save, today)[0]!);
  save.dealDay = { ...state, doubled: true };
  return true;
}
