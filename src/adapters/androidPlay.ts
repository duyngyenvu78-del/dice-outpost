// Bản Android: Google Play Billing + AdMob qua `window.AndroidBridge` (WebView hoặc plugin Capacitor bọc lại).
// Chưa cắm bridge thì không bán, không có quảng cáo, không cấp gì. Hợp đồng bridge: PLATFORM_MODES.md.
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

const UNAVAILABLE: RewardedResult = { ok: false, rewarded: false, reason: 'ad_unavailable' };

export function createAndroidPlayAdapter(
  getBridge: () => AndroidBridge | undefined = () => (typeof window === 'undefined' ? undefined : (window as { AndroidBridge?: AndroidBridge }).AndroidBridge),
): PlatformAdapter {
  return {
    mode: 'android',
    // Đọc lại mỗi lần: bridge có thể được gắn sau khi app khởi động.
    capabilities: {
      get iap() { return Boolean(getBridge()?.purchase); },
      isMockIap: false,
      get rewardedAds() { return Boolean(getBridge()?.showRewarded); },
      isMockAds: false,
      cloudSave: false,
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
      return getBridge()?.getProductPrice?.(sku) ?? null;
    },
    getLocaleCountryHint: countryHint,
  };
}
