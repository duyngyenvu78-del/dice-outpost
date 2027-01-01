// Chuỗi nhận diện ngôn ngữ: URL test → lựa chọn đã lưu → /api/geo → múi giờ → navigator → en.
// Không xin quyền GPS. Thuần TS để test được trên Node.
import type { Locale } from './index.ts';

const SUPPORTED: readonly Locale[] = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'es', 'pt', 'fr', 'de'];

const BY_COUNTRY: Record<string, Locale> = {
  VN: 'vi', JP: 'ja', KR: 'ko', CN: 'zh-CN', SG: 'en', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', TH: 'th', ID: 'id',
  ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', VE: 'es', EC: 'es', UY: 'es', PY: 'es', BO: 'es', CR: 'es', DO: 'es', GT: 'es',
  PT: 'pt', BR: 'pt', AO: 'pt', MZ: 'pt', FR: 'fr', BE: 'fr', SN: 'fr', CI: 'fr', DE: 'de', AT: 'de', CH: 'de',
  US: 'en', GB: 'en', AU: 'en', CA: 'en', NZ: 'en', IE: 'en', IN: 'en', PH: 'en',
};

const BY_TIMEZONE: Record<string, Locale> = {
  'Asia/Ho_Chi_Minh': 'vi', 'Asia/Saigon': 'vi', 'Asia/Tokyo': 'ja', 'Asia/Seoul': 'ko', 'Asia/Shanghai': 'zh-CN', 'Asia/Chongqing': 'zh-CN',
  'Asia/Taipei': 'zh-TW', 'Asia/Hong_Kong': 'zh-TW', 'Asia/Macau': 'zh-TW', 'Asia/Bangkok': 'th', 'Asia/Jakarta': 'id', 'Asia/Makassar': 'id',
  'Asia/Jayapura': 'id', 'Asia/Pontianak': 'id', 'Europe/Berlin': 'de', 'Europe/Vienna': 'de', 'Europe/Zurich': 'de', 'Europe/Paris': 'fr',
  'Europe/Brussels': 'fr', 'Europe/Madrid': 'es', 'America/Mexico_City': 'es', 'America/Argentina/Buenos_Aires': 'es', 'America/Bogota': 'es',
  'America/Santiago': 'es', 'America/Lima': 'es', 'Europe/Lisbon': 'pt', 'America/Sao_Paulo': 'pt',
};

export const countryToLocale = (country: string | null | undefined): Locale | null => BY_COUNTRY[(country ?? '').toUpperCase()] ?? null;
export const timezoneToLocale = (zone: string | null | undefined): Locale | null => BY_TIMEZONE[zone ?? ''] ?? null;

/** Nhận "vi-VN", "zh-Hant-HK", "pt_BR"... Trả null nếu không hỗ trợ (kể cả "ru"). */
export function tagToLocale(tag: string | null | undefined): Locale | null {
  const [language, ...rest] = (tag ?? '').replace('_', '-').split('-');
  const base = language!.toLowerCase();
  if (base === 'zh') return rest.some((part) => /^(hant|tw|hk|mo)$/i.test(part)) ? 'zh-TW' : 'zh-CN';
  return SUPPORTED.find((l) => l === base) ?? null;
}

/** `?lang=` / `?country=`: ưu tiên cao nhất, không bao giờ được lưu lại. */
export function urlLocale(search: string): Locale | null {
  const params = new URLSearchParams(search);
  const lang = params.get('lang');
  if (lang) return tagToLocale(lang) ?? 'en';
  const country = params.get('country');
  if (country) return countryToLocale(country) ?? 'en';
  return null;
}

export interface LocaleSources {
  search: string;
  saved: string | null;
  /** Mã quốc gia từ /api/geo, chuỗi rỗng nếu không có. */
  geo: string;
  timezone: string;
  languages: readonly string[];
}

export function resolveLocale(s: LocaleSources): Locale {
  return urlLocale(s.search)
    ?? SUPPORTED.find((l) => l === s.saved)
    ?? countryToLocale(s.geo)
    ?? timezoneToLocale(s.timezone)
    ?? s.languages.map(tagToLocale).find((l) => l !== null)
    ?? 'en';
}

async function fetchCountry(timeoutMs = 900): Promise<string> {
  // Bản portal và android là file tĩnh (itch.io, WebView): không có Edge Function, gọi vào chỉ tổ in 404.
  if (import.meta.env.VITE_PLATFORM !== 'preview') return '';
  try {
    const response = await fetch('/api/geo', { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return '';
    const data = (await response.json()) as { country?: unknown };
    return typeof data.country === 'string' ? data.country : '';
  } catch {
    return '';
  }
}

export async function detectLocale(search: string, saved: string | null): Promise<Locale> {
  const needsGeo = !urlLocale(search) && !saved;
  return resolveLocale({
    search,
    saved,
    geo: needsGeo ? await fetchCountry() : '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    languages: navigator.languages ?? [navigator.language],
  });
}
