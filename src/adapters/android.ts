// Bản Android: Google Play Billing + AdMob qua `window.AndroidBridge` (WebView hoặc plugin Capacitor bọc lại).
// Cửa Hàng và nút quảng cáo luôn hiện đủ; chưa cắm bridge thì mọi lệnh mua / xem đều thất bại, không cấp gì.
// Hợp đồng bridge: PLATFORM_MODES.md. Back cứng và pause/resume dùng plugin @capacitor/app nếu có.
import { getProduct } from '../game/shop.ts';
import { onVisibility } from './lifecycle.ts';
import { countryHint } from './locale.ts';
import type { AdPlacement, PlatformAdapter, RewardedResult } from './types.ts';

export interface AndroidBridge {
  /** `ok` chỉ true khi Play đã xác nhận (và acknowledge/consume) giao dịch. */
  purchase(sku: string): Promise<{ ok: boolean }>;
  restorePurchases(): Promise<string[]>;
  getProductPrice(sku: string): { label: string; currency?: string } | null;
  showRewarded(placement: string): Promise<{ rewarded: boolean }>;
  showInterstitial(placement: string): Promise<void>;
}

/** Phần dùng tới của plugin `@capacitor/app`. */
interface CapacitorApp {
  addListener(event: string, handler: (data: { isActive?: boolean }) => void): unknown;
  exitApp?(): unknown;
}
interface AndroidWindow {
  AndroidBridge?: AndroidBridge;
  Capacitor?: { Plugins?: { App?: CapacitorApp } };
  /** WebView thuần gọi từ `onBackPressed`; true = game đã xử lý. */
  __outpostBack?: () => boolean;
}
const host = (): AndroidWindow => (typeof window === 'undefined' ? {} : (window as AndroidWindow));

function listen(event: string, handler: (data: { isActive?: boolean }) => void): () => void {
  let handle: unknown;
  try {
    handle = host().Capacitor?.Plugins?.App?.addListener(event, handler);
  } catch {
    return () => {};
  }
  return () => { void Promise.resolve(handle).then((h) => (h as { remove?: () => void } | undefined)?.remove?.()).catch(() => {}); };
}

const UNAVAILABLE: RewardedResult = { ok: false, rewarded: false, reason: 'ad_unavailable' };

export function createAndroidPlayAdapter(
  getBridge: () => AndroidBridge | undefined = () => host().AndroidBridge,
): PlatformAdapter {
  const billing = () => Boolean(getBridge()?.purchase);
  const ads = () => Boolean(getBridge()?.showRewarded);
  const money = new Intl.NumberFormat('vi-VN');
  return {
    mode: 'android',
    // Đọc lại mỗi lần: bridge có thể được gắn sau khi app khởi động.
    capabilities: {
      iap: true,
      isMockIap: false,
      get rewardedAds() { return ads(); },
      isMockAds: false,
      cloudSave: false,
    },
    isAdsAvailable: ads,
    isBillingAvailable: billing,
    onAppPause(handler) {
      const web = onVisibility(true, handler);
      const native = listen('appStateChange', (state) => { if (state.isActive === false) handler(); });
      return () => { web(); native(); };
    },
    onAppResume(handler) {
      const web = onVisibility(false, handler);
      const native = listen('appStateChange', (state) => { if (state.isActive === true) handler(); });
      return () => { web(); native(); };
    },
    onBackButton(handler) {
      if (typeof window === 'undefined') return () => {};
      host().__outpostBack = handler;
      const native = listen('backButton', () => { if (!handler()) void host().Capacitor?.Plugins?.App?.exitApp?.(); });
      return () => { delete host().__outpostBack; native(); };
    },
    async showRewarded(placement: AdPlacement) {
      try {
        const result = await getBridge()?.showRewarded(placement);
        if (!result) return UNAVAILABLE;
        return result.rewarded === true ? { ok: true, rewarded: true } : { ok: false, rewarded: false, reason: 'ad_skipped' };
      } catch {
        return UNAVAILABLE;
      }
    },
    async showInterstitial(placement: AdPlacement) {
      try {
        const bridge = getBridge();
        if (!bridge?.showInterstitial) return UNAVAILABLE;
        await bridge.showInterstitial(placement);
        return { ok: true, rewarded: false };
      } catch {
        return UNAVAILABLE;
      }
    },
    async purchase(sku: string) {
      const closed = { ok: false, sku, simulated: false } as const;
      try {
        const result = await getBridge()?.purchase(sku);
        if (!result) return { ...closed, reason: 'store_unavailable' };
        return result.ok === true ? { ok: true, sku, simulated: false } : { ...closed, reason: 'cancelled' };
      } catch {
        return { ...closed, reason: 'store_unavailable' };
      }
    },
    async restorePurchases() {
      try {
        return (await getBridge()?.restorePurchases()) ?? [];
      } catch {
        return [];
      }
    },
    getProductPrice(sku: string) {
      const bridge = getBridge();
      if (bridge?.getProductPrice) return bridge.getProductPrice(sku);
      // Chưa nối cửa hàng: hiện giá tham chiếu để duyệt giao diện; bấm mua vẫn thất bại.
      const value = getProduct(sku)?.price;
      return value ? { label: `${money.format(value)}₫`, currency: 'VND' } : null;
    },
    getLocaleCountryHint: countryHint,
  };
}
