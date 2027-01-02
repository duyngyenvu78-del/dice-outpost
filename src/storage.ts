// Save có schema + migration. Mọi link test (TEST_FLAGS) chỉ đọc, không bao giờ ghi đè.

import { emptyShop, getSkin, mythicUnitOf, DEFAULT_SKINS, type ShopSave, type SingleSlot } from './game/shop.ts';
import { CARD_MAX_LEVEL, emptyKeys, emptyQuests, type ChestTier, type LoginStreak, type QuestEntry, type QuestState } from './game/meta.ts';
import type { AiProfileId } from './game/types.ts';
import { RELIC_MAX_LEVEL, RELIC_SLOTS, getRelic } from './game/relics.ts';
import { emptyDaily, type DailySave } from './meta/daily.ts';

export const SAVE_KEY = 'dice-outpost/save';
/** Số schema dùng để migration; `version` là phiên bản app hiển thị cho người chơi. */
export const SAVE_SCHEMA = 10;
export const APP_VERSION = '0.1.0';
const TEST_FLAGS = ['debug', 'play', 'seed', 'demoBoard', 'wave', 'entry', 'intro', 'mapDemo', 'chestDemo', 'lang', 'country',
  'cardsDemo', 'loginDemo', 'questsDemo', 'chestOpenDemo', 'winDemo', 'loseDemo', 'pauseDemo',
  'shopTab', 'vipDemo', 'passDemo', 'wardrobe', 'loadout', 'artGallery',
  'wheelDemo', 'vaultDemo', 'relicsDemo', 'fundDemo', 'eventDemo', 'fxDemo', 'mapTab', 'splash'];

export type { ChestTier };

export interface LastMatch {
  wave: number;
  won: boolean;
  coins: number;
  stars: number;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  /** Nút loa: tắt nhanh tất cả, không đổi hai công tắc riêng. */
  muted: boolean;
  vibration: boolean;
  speed: 1 | 2 | 3;
  reducedMotion: boolean;
  /** null = tự nhận theo Geo-IP / thiết bị. */
  languageOverride: string | null;
}

export interface SaveData extends ShopSave, DailySave {
  version: string;
  schema: number;
  coins: number;
  gems: number;
  cards: Record<string, number>;
  seenIntro: boolean;
  settings: Settings;
  bestWave: number;
  totalClears: number;
  lastMatchSummary: LastMatch | null;
  /** Ngày (YYYY-MM-DD, giờ máy) đã nhận quà miễn phí. */
  dailyGiftDay: string;
  /** Tính cách Bot AI mang vào trận. */
  selectedAiProfile: AiProfileId;
  /** Đã xem thẻ hướng dẫn Co-op ở trận đầu. */
  seenCoopTip: boolean;
}

/** Tập con của Web Storage để test được trên Node. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return {
    version: APP_VERSION,
    schema: SAVE_SCHEMA,
    coins: 0,
    gems: 0,
    cards: {},
    ...emptyShop(),
    ...emptyDaily(),
    seenIntro: false,
    settings: { sound: true, music: true, muted: false, vibration: true, speed: 1, reducedMotion: false, languageOverride: null },
    bestWave: 0,
    totalClears: 0,
    // Quà mồi: 1 Chìa Đá và 2 Vé Quay.
    keys: { ...emptyKeys(), stone: 1 },
    spins: 2,
    dailyGiftDay: '',
    selectedAiProfile: 'balanced',
    seenCoopTip: false,
    cardLevels: {},
    cardShards: {},
    loginStreak: { day: 0, lastClaimDate: '', cycle: 0 },
    quests: emptyQuests(),
    lastMatchSummary: null,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

const TIERS: readonly string[] = ['stone', 'jade', 'royal'];

/** Đổi rương trong 3 ô cũ (bất kể đang đếm giờ) và Chìa Khóa Vàng thành Chìa Ấn. */
function toKeys(raw: Record<string, unknown>): { keys: Record<ChestTier, number>; moved: number } {
  const keys = emptyKeys();
  if (isObject(raw.keys)) for (const tier of Object.keys(keys) as ChestTier[]) keys[tier] = count(raw.keys[tier]);
  let moved = 0;
  if (Array.isArray(raw.chests)) {
    for (const chest of raw.chests) {
      if (!isObject(chest) || !TIERS.includes(chest.tier as string)) continue;
      keys[chest.tier as ChestTier] += 1;
      moved += 1;
    }
  }
  // Chìa Khóa Vàng cũ → Chìa Ngọc.
  keys.jade += count(raw.goldenKeys);
  moved += count(raw.goldenKeys);
  return { keys, moved };
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

function toCounts(v: unknown, max = Infinity): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObject(v)) for (const [id, n] of Object.entries(v)) if (count(n) > 0) out[id] = Math.min(max, count(n));
  return out;
}

function toStreak(v: unknown): LoginStreak {
  const raw = isObject(v) ? v : {};
  return { day: Math.min(7, count(raw.day)), lastClaimDate: text(raw.lastClaimDate), cycle: count(raw.cycle) };
}

function toEntries(v: unknown): Record<string, QuestEntry> {
  const out: Record<string, QuestEntry> = {};
  if (isObject(v)) for (const [id, e] of Object.entries(v)) if (isObject(e)) out[id] = { value: count(e.value), claimed: flag(e.claimed, false) };
  return out;
}

function toQuests(v: unknown): QuestState {
  const raw = isObject(v) ? v : {};
  return {
    dailyDate: text(raw.dailyDate),
    weekKey: text(raw.weekKey),
    daily: toEntries(raw.daily),
    weekly: toEntries(raw.weekly),
    dailyPoints: count(raw.dailyPoints),
    claimedDailyMilestones: Array.isArray(raw.claimedDailyMilestones) ? raw.claimedDailyMilestones.filter((n): n is number => typeof n === 'number') : [],
  };
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string'))] : []);
const numbers = (v: unknown): number[] => (Array.isArray(v) ? [...new Set(v.filter((n): n is number => typeof n === 'number'))] : []);

/** Chỉ giữ biến thể hợp lệ, đúng Thần Thoại. */
function toMythic(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (isObject(v)) {
    for (const [unit, id] of Object.entries(v)) {
      const def = typeof id === 'string' ? getSkin(id) : undefined;
      if (def?.slot === 'mythic' && def.unlockSource !== 'default' && mythicUnitOf(def.id) === unit) out[unit] = def.id;
    }
  }
  return out;
}

function toRelics(raw: Record<string, unknown>): Pick<SaveData, 'relicLevels' | 'relicShards' | 'equippedRelics'> {
  const known = (map: Record<string, number>) => Object.fromEntries(Object.entries(map).filter(([id]) => getRelic(id)));
  const relicLevels = known(toCounts(raw.relicLevels, RELIC_MAX_LEVEL));
  return {
    relicLevels,
    relicShards: known(toCounts(raw.relicShards)),
    equippedRelics: strings(raw.equippedRelics).filter((id) => relicLevels[id]).slice(0, RELIC_SLOTS),
  };
}

function toShop(raw: Record<string, unknown>): ReturnType<typeof emptyShop> {
  const equipped = (v: unknown, slot: SingleSlot): string => (typeof v === 'string' && getSkin(v)?.slot === slot ? v : DEFAULT_SKINS[slot]);
  const claims: Record<string, string> = {};
  if (isObject(raw.claims)) for (const [k, v] of Object.entries(raw.claims)) if (typeof v === 'string') claims[k] = v;
  const market = isObject(raw.market) ? raw.market : {};
  const { keys, moved } = toKeys(raw);
  const piggy = isObject(raw.piggy) ? raw.piggy : {};
  const flash = isObject(raw.flash) ? raw.flash : {};
  const supply = isObject(raw.supply) ? raw.supply : {};
  const boost = isObject(raw.boost) ? raw.boost : {};
  const exchange = isObject(raw.exchange) ? raw.exchange : {};
  return {
    claimedStageMilestones: numbers(raw.claimedStageMilestones),
    pityRecipe: Math.min(99, count(raw.pityRecipe)),
    exchange: { week: text(exchange.week), counts: toCounts(exchange.counts) },
    supply: { day: text(supply.day), counts: toCounts(supply.counts), readyAt: count(supply.readyAt) },
    boost: { speed: boost.speed === 3 ? 3 : 2, until: count(boost.until) },
    keys,
    notice: count(raw.notice) + moved,
    spins: count(raw.spins),
    ...toRelics(raw),
    luck: Math.min(9, count(raw.luck)),
    piggy: { gems: count(piggy.gems), coins: count(piggy.coins) },
    piggyWeek: text(raw.piggyWeek),
    patronClaimed: numbers(raw.patronClaimed),
    fundClaimed: strings(raw.fundClaimed),
    winStreak: count(raw.winStreak),
    bestStreak: count(raw.bestStreak),
    streakHeld: count(raw.streakHeld),
    eventWeek: text(raw.eventWeek),
    eventClaimed: numbers(raw.eventClaimed),
    flash: { id: text(flash.id), until: count(flash.until) },
    flashSeen: strings(raw.flashSeen),
    mythicForged: flag(raw.mythicForged, false),
    weeklyUntil: text(raw.weeklyUntil),
    skins: strings(raw.skins),
    equippedDiceSkin: equipped(raw.equippedDiceSkin, 'dice'),
    equippedBoardSkin: equipped(raw.equippedBoardSkin, 'board'),
    equippedMascotSkin: equipped(raw.equippedMascotSkin, 'mascot'),
    equippedFxSkin: equipped(raw.equippedFxSkin, 'fx'),
    equippedMythicSkin: toMythic(raw.equippedMythicSkin),
    equippedFrameSkin: equipped(raw.equippedFrameSkin, 'frame'),
    trialSkin: getSkin(text(raw.trialSkin))?.id ?? '',
    purchases: strings(raw.purchases),
    monthlyUntil: text(raw.monthlyUntil),
    claims,
    insuranceUsed: count(raw.insuranceUsed),
    perkPoints: count(raw.perkPoints),
    passXp: count(raw.passXp),
    passClaimed: strings(raw.passClaimed),
    pityLegend: count(raw.pityLegend),
    pityMythic: count(raw.pityMythic),
    market: { day: text(market.day), refresh: count(market.refresh), bought: numbers(market.bought) },
    collectorClaimed: numbers(raw.collectorClaimed),
  };
}

function toSummary(v: unknown): LastMatch | null {
  return isObject(v) ? { wave: count(v.wave), won: flag(v.won, false), coins: count(v.coins), stars: Math.min(3, count(v.stars)) } : null;
}

function toDaily(raw: Record<string, unknown>): ReturnType<typeof emptyDaily> {
  const event = isObject(raw.eventDay) ? raw.eventDay : {};
  const deal = isObject(raw.dealDay) ? raw.dealDay : {};
  return {
    skinShards: count(raw.skinShards),
    eventDay: { day: text(event.day), progress: toCounts(event.progress), claimed: numbers(event.claimed), doubled: numbers(event.doubled) },
    dealDay: { day: text(deal.day), bought: numbers(deal.bought), doubled: flag(deal.doubled, false) },
  };
}

/** Nhận bất kỳ dữ liệu cũ/hỏng nào và trả về save hợp lệ theo schema hiện tại. */
export function migrate(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isObject(raw)) return base;
  const settings = isObject(raw.settings) ? raw.settings : {};
  const cards = toCounts(raw.cards);
  const speed = settings.speed;
  return {
    version: APP_VERSION,
    schema: SAVE_SCHEMA,
    coins: count(raw.coins),
    gems: count(raw.gems),
    cards,
    ...toShop(raw),
    ...toDaily(raw),
    // Save chưa từng có Vé Quay nhận 2 vé chào mừng; chưa có cả rương lẫn Chìa thì nhận Chìa quà.
    ...(raw.spins === undefined ? { spins: base.spins } : {}),
    ...(raw.keys === undefined && raw.chests === undefined && raw.goldenKeys === undefined ? { keys: base.keys } : {}),
    seenIntro: flag(raw.seenIntro, false),
    settings: {
      sound: flag(settings.sound, true),
      music: flag(settings.music, true),
      muted: flag(settings.muted, false),
      vibration: flag(settings.vibration, true),
      speed: speed === 2 || speed === 3 ? speed : 1,
      reducedMotion: flag(settings.reducedMotion, false),
      languageOverride: typeof settings.languageOverride === 'string' ? settings.languageOverride : null,
    },
    bestWave: count(raw.bestWave),
    totalClears: count(raw.totalClears),
    dailyGiftDay: text(raw.dailyGiftDay),
    selectedAiProfile: raw.selectedAiProfile === 'miner' || raw.selectedAiProfile === 'support' ? raw.selectedAiProfile : 'balanced',
    seenCoopTip: flag(raw.seenCoopTip, false),
    // Bản cũ lưu cấp thẻ ở `cards`.
    cardLevels: toCounts(raw.cardLevels ?? cards, CARD_MAX_LEVEL),
    cardShards: toCounts(raw.cardShards),
    loginStreak: toStreak(raw.loginStreak),
    quests: toQuests(raw.quests),
    lastMatchSummary: toSummary(raw.lastMatchSummary),
  };
}

export function isReadOnlySession(search: string): boolean {
  const params = new URLSearchParams(search);
  return TEST_FLAGS.some((name) => params.has(name));
}

export function loadSave(store: KeyValueStore | null): SaveData {
  try {
    const text = store?.getItem(SAVE_KEY);
    return text ? migrate(JSON.parse(text)) : defaultSave();
  } catch {
    return defaultSave();
  }
}

/** Trả false nếu không ghi (link test, save của bản mới hơn, hoặc trình duyệt chặn lưu trữ). */
export function writeSave(store: KeyValueStore | null, save: SaveData, search: string): boolean {
  if (!store || isReadOnlySession(search)) return false;
  try {
    const existing = store.getItem(SAVE_KEY);
    if (existing && isNewer(existing)) return false;
    store.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

function isNewer(text: string): boolean {
  try {
    const parsed: unknown = JSON.parse(text);
    return isObject(parsed) && count(parsed.schema ?? parsed.version) > SAVE_SCHEMA;
  } catch {
    return false;
  }
}

export function browserStore(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
