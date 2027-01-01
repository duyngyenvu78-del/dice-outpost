// Save có version + migration. Link test (?debug= / ?play= / ?seed= / ?demoBoard= / ?wave=) chỉ đọc, không bao giờ ghi đè.

export const SAVE_KEY = 'dice-outpost/save';
export const SAVE_VERSION = 1;
const TEST_FLAGS = ['debug', 'play', 'seed', 'demoBoard', 'wave'];

export interface Settings {
  sound: boolean;
  music: boolean;
  vibration: boolean;
  speed: 1 | 2 | 3;
}

export interface SaveData {
  version: number;
  coins: number;
  gems: number;
  cards: Record<string, number>;
  skins: string[];
  seenIntro: boolean;
  settings: Settings;
  bestWave: number;
  totalClears: number;
}

/** Tập con của Web Storage để test được trên Node. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    coins: 0,
    gems: 0,
    cards: {},
    skins: [],
    seenIntro: false,
    settings: { sound: true, music: true, vibration: true, speed: 1 },
    bestWave: 0,
    totalClears: 0,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const flag = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

/** Nhận bất kỳ dữ liệu cũ/hỏng nào và trả về save hợp lệ theo schema hiện tại. */
export function migrate(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isObject(raw)) return base;
  const settings = isObject(raw.settings) ? raw.settings : {};
  const cards: Record<string, number> = {};
  if (isObject(raw.cards)) for (const [id, n] of Object.entries(raw.cards)) if (count(n) > 0) cards[id] = count(n);
  const speed = settings.speed;
  return {
    version: SAVE_VERSION,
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
    },
    bestWave: count(raw.bestWave),
    totalClears: count(raw.totalClears),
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
    return isObject(parsed) && count(parsed.version) > SAVE_VERSION;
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
