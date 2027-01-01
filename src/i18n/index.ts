// 12 ngôn ngữ, mỗi locale là một chunk riêng nạp bằng import() động.
import type vi from './locales/vi.ts';

export const LOCALES = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'es', 'pt', 'fr', 'de'] as const;
export type Locale = (typeof LOCALES)[number];
export type MessageKey = keyof typeof vi;
export type Messages = Record<MessageKey, string>;

const LOADERS: Record<Locale, () => Promise<{ default: Messages }>> = {
  vi: () => import('./locales/vi.ts'),
  en: () => import('./locales/en.ts'),
  ja: () => import('./locales/ja.ts'),
  ko: () => import('./locales/ko.ts'),
  'zh-CN': () => import('./locales/zh-CN.ts'),
  'zh-TW': () => import('./locales/zh-TW.ts'),
  th: () => import('./locales/th.ts'),
  id: () => import('./locales/id.ts'),
  es: () => import('./locales/es.ts'),
  pt: () => import('./locales/pt.ts'),
  fr: () => import('./locales/fr.ts'),
  de: () => import('./locales/de.ts'),
};

/** Tên ngôn ngữ viết bằng chính ngôn ngữ đó, và mã ngắn cho badge trên bìa. */
export const LOCALE_INFO: Record<Locale, { label: string; badge: string }> = {
  vi: { label: 'Tiếng Việt', badge: 'VN' }, en: { label: 'English', badge: 'EN' }, ja: { label: '日本語', badge: 'JP' },
  ko: { label: '한국어', badge: 'KR' }, 'zh-CN': { label: '简体中文', badge: 'CN' }, 'zh-TW': { label: '繁體中文', badge: 'TW' },
  th: { label: 'ไทย', badge: 'TH' }, id: { label: 'Indonesia', badge: 'ID' }, es: { label: 'Español', badge: 'ES' },
  pt: { label: 'Português', badge: 'PT' }, fr: { label: 'Français', badge: 'FR' }, de: { label: 'Deutsch', badge: 'DE' },
};

let messages: Partial<Messages> = {};

export async function loadLocale(locale: Locale): Promise<void> {
  messages = (await LOADERS[locale]()).default;
  document.documentElement.lang = locale;
  document.title = t('app.title');
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  let text = messages[key] ?? '';
  if (params) for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value));
  return text;
}
