// Save có schema + migration. Mọi link test (TEST_FLAGS) chỉ đọc, không bao giờ ghi đè.

export const SAVE_KEY = 'dice-outpost/save';
/** Số schema dùng để migration; `version` là phiên bản app hiển thị cho người chơi. */
export const SAVE_SCHEMA = 2;
export const APP_VERSION = '0.1.0';
const TEST_FLAGS = ['debug', 'play', 'seed', 'demoBoard', 'wave', 'entry', 'intro', 'mapDemo', 'chestDemo', 'lang', 'country'];
export const CHEST_SLOTS = 3;

export type ChestTier = 'stone' | 'jade' | 'royal';
export interface Chest {
  tier: ChestTier;
  state: 'locked' | 'unlocking' | 'ready';
  /** Mốc mở xong (ms epoch), chỉ dùng khi `unlocking`. */
  unlockAt: number;
}

export interface Settings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  speed: 1 | 2 | 3;
  reducedMotion: boolean;
  /** null = tự nhận theo Geo-IP / thiết bị. */
  languageOverride: string | null;
}

export interface SaveData {
  version: string;
  schema: number;
  coins: number;
  gems: number;
  cards: Record<string, number>;
  skins: string[];
  seenIntro: boolean;
  settings: Settings;
  bestWave: number;
  totalClears: number;
  chests: (Chest | null)[];
  /** Ngày (YYYY-MM-DD, giờ máy) đã nhận quà miễn phí. */
  dailyGiftDay: string;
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
    skins: [],
    seenIntro: false,
    settings: { sound: true, music: true, vibration: true, speed: 1, reducedMotion: false, languageOverride: null },
    bestWave: 0,
    totalClears: 0,
    // Quà mồi: 1 Rương Đá sẵn mở + 2 ô trống.
    chests: [{ tier: 'stone', state: 'ready', unlockAt: 0 }, null, null],
    dailyGiftDay: '',
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

function toChest(v: unknown): Chest | null {
  if (!isObject(v)) return null;
  const { tier, state } = v;
  if (tier !== 'stone' && tier !== 'jade' && tier !== 'royal') return null;
  if (state !== 'locked' && state !== 'unlocking' && state !== 'ready') return null;
  return { tier, state, unlockAt: count(v.unlockAt) };
}

/** Nhận bất kỳ dữ liệu cũ/hỏng nào và trả về save hợp lệ theo schema hiện tại. */
export function migrate(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isObject(raw)) return base;
  const settings = isObject(raw.settings) ? raw.settings : {};
  const cards: Record<string, number> = {};
  if (isObject(raw.cards)) for (const [id, n] of Object.entries(raw.cards)) if (count(n) > 0) cards[id] = count(n);
  const speed = settings.speed;
  return {
    version: APP_VERSION,
    schema: SAVE_SCHEMA,
    coins: count(raw.coins),
    gems: count(raw.gems),
    cards,
    skins: Array.isArray(raw.skins) ? [...new Set(raw.skins.filter((s): s is string => typeof s === 'string'))] : [],
    seenIntro: flag(raw.seenIntro, false),
    settings: {
      sound: flag(settings.sound, true),
      music: flag(settings.music, true),
      vibration: flag(settings.vibration, true),
      speed: speed === 2 || speed === 3 ? speed : 1,
      reducedMotion: flag(settings.reducedMotion, false),
      languageOverride: typeof settings.languageOverride === 'string' ? settings.languageOverride : null,
    },
    bestWave: count(raw.bestWave),
    totalClears: count(raw.totalClears),
    // Save cũ chưa có rương thì nhận quà mồi; đã có thì giữ nguyên (kể cả khi đã mở hết).
    chests: Array.isArray(raw.chests) ? Array.from({ length: CHEST_SLOTS }, (_, i) => toChest((raw.chests as unknown[])[i])) : base.chests,
    dailyGiftDay: typeof raw.dailyGiftDay === 'string' ? raw.dailyGiftDay : '',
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
