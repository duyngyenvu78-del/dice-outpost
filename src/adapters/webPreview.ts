// Adapter giả lập khi chạy web: chỉ ghi log, không quảng cáo thật, không trừ tiền, không pop alert.
import type { AdPlacement, PlatformAdapter } from './types.ts';

/** SKU đăng ký với nền tảng; `npm test` kiểm khớp với bảng giá trong `game/shop.ts`. */
export const WEB_SKUS: readonly string[] = [
  'monthly_vip', 'no_ads_vip', 'dice_pass',
  'starter_1', 'starter_2', 'keys_3',
  'gems_s', 'gems_m', 'gems_l', 'gems_xl',
  'bundle_brass', 'bundle_frost', 'bundle_sky', 'bundle_astral', 'bundle_royal',
  'bundle_sakura', 'bundle_forge', 'bundle_galaxy', 'bundle_lantern', 'bundle_detective',
];

export function createWebPreviewAdapter(log: (message: string) => void = (m) => console.info(m)): PlatformAdapter {
  return {
    platformName: 'web_preview',
    skus: WEB_SKUS,
    async showRewarded(placement: AdPlacement) {
      log(`[web_preview] rewarded "${placement}" → giả lập xem xong`);
      return { rewarded: true };
    },
    async showInterstitial(placement: AdPlacement) {
      log(`[web_preview] interstitial "${placement}" → bỏ qua`);
    },
    async purchase(sku: string) {
      if (!WEB_SKUS.includes(sku)) return { ok: false, sku, simulated: true };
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
