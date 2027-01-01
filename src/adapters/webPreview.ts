// Adapter giả lập khi chạy web: chỉ ghi log, không quảng cáo thật, không trừ tiền, không pop alert.
import type { AdPlacement, PlatformAdapter } from './types.ts';

export function createWebPreviewAdapter(log: (message: string) => void = (m) => console.info(m)): PlatformAdapter {
  return {
    platformName: 'web_preview',
    async showRewarded(placement: AdPlacement) {
      log(`[web_preview] rewarded "${placement}" → giả lập xem xong`);
      return { rewarded: true };
    },
    async showInterstitial(placement: AdPlacement) {
      log(`[web_preview] interstitial "${placement}" → bỏ qua`);
    },
    async purchase(sku: string) {
      log(`[web_preview] purchase "${sku}" → giả lập, KHÔNG trừ tiền`);
      return { ok: true, sku, simulated: true };
    },
    async restorePurchases() {
      log('[web_preview] restorePurchases → không có giao dịch');
      return [];
    },
    getLocaleCountryHint() {
      const language = typeof navigator === 'undefined' ? '' : navigator.language;
      return language.split('-')[1]?.toUpperCase() ?? null;
    },
  };
}
