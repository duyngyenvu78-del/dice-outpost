// CHỈ cho VITE_PLATFORM=preview (dev và bản test nội bộ): mua và xem quảng cáo đều giả lập, không trừ tiền.
// Không import file này ở đâu khác ngoài `platform.ts` — bản portal/android phải cắt được toàn bộ.
import { getProduct } from '../game/shop.ts';
import { onVisibility } from './lifecycle.ts';
import { countryHint } from './locale.ts';
import type { AdPlacement, PlatformAdapter } from './types.ts';

// Ghi chú thử nghiệm nằm ở đây (không ở src/i18n) để không lọt vào bundle phát hành.
const TEST_NOTES: Record<string, string> = {
  vi: 'Bản thử nghiệm nội bộ — chưa trừ tiền thật',
  en: 'Internal test build — no real money is charged',
  ja: '社内テスト版 — 実際の請求はありません',
  ko: '내부 테스트 버전 — 실제 결제되지 않습니다',
  'zh-CN': '内部测试版——不会真实扣款',
  'zh-TW': '內部測試版——不會實際扣款',
  th: 'รุ่นทดสอบภายใน — ไม่มีการตัดเงินจริง',
  id: 'Versi uji internal — tidak ada uang yang ditarik',
  es: 'Versión de prueba interna: no se cobra dinero real',
  pt: 'Versão de teste interna — nada é cobrado',
  fr: 'Version de test interne — aucun débit réel',
  de: 'Interner Testbuild – es wird kein echtes Geld berechnet',
};

/** SKU đăng ký với nền tảng; `npm test` kiểm khớp với bảng giá trong `game/shop.ts`. */
export const WEB_SKUS: readonly string[] = [
  'weekly_pass', 'monthly_vip', 'no_ads_vip', 'lifetime_charter', 'dice_pass', 'dice_pass_plus',
  'starter_1', 'starter_2', 'starter_3',
  'wave_fund', 'piggy_silver', 'piggy_royal', 'wheel_pack_10', 'wheel_pack_30', 'relic_bundle', 'legend_choice_pack', 'key_pack_5', 'key_pack_15',
  'weekend_dice_bundle', 'flash_wave15', 'flash_mythic', 'flash_piggy', 'flash_weekend',
  'pack_shards_basic', 'pack_epic_boost', 'pack_mythic_forge', 'pack_keys_5', 'pack_keys_royal_3', 'monday_supply',
  'milestone_act_1', 'milestone_act_2', 'milestone_act_3', 'milestone_act_4', 'milestone_act_5', 'deal_shards', 'deal_supply', 'deal_skin',
  'gems_xs', 'gems_s', 'gems_m', 'gems_l', 'gems_xl', 'gems_xxl',
  'bundle_brass', 'bundle_frost', 'bundle_sky', 'bundle_astral', 'bundle_royal',
  'bundle_sakura', 'bundle_forge', 'bundle_galaxy', 'bundle_lantern', 'bundle_detective',
  'bundle_sun_temple', 'bundle_silver_thunder', 'bundle_windsong',
];

export function createWebPreviewAdapter(log: (message: string) => void = (m) => console.info(m)): PlatformAdapter {
  return {
    mode: 'preview',
    capabilities: { iap: true, isMockIap: true, rewardedAds: true, isMockAds: true, cloudSave: false },
    isAdsAvailable: () => true,
    isBillingAvailable: () => true,
    onAppPause: (handler) => onVisibility(true, handler),
    onAppResume: (handler) => onVisibility(false, handler),
    onBackButton: () => () => {},
    async showRewarded(placement: AdPlacement) {
      log(`[web_preview] rewarded "${placement}" → giả lập xem xong`);
      return { ok: true, rewarded: true };
    },
    async showInterstitial(placement: AdPlacement) {
      log(`[web_preview] interstitial "${placement}" → bỏ qua`);
      return { ok: true, rewarded: false };
    },
    async purchase(sku: string) {
      if (!WEB_SKUS.includes(sku)) return { ok: false, sku, simulated: true, reason: 'unknown_sku' };
      log(`[web_preview] purchase "${sku}" → giả lập, KHÔNG trừ tiền`);
      return { ok: true, sku, simulated: true };
    },
    async restorePurchases() {
      log('[web_preview] restorePurchases → không có giao dịch');
      return [];
    },
    getProductPrice(sku: string, amount?: number) {
      const value = amount ?? getProduct(sku)?.price;
      return value ? { label: `${new Intl.NumberFormat('vi-VN').format(value)}₫`, currency: 'VND' } : null;
    },
    testNote: (locale: string) => TEST_NOTES[locale] ?? TEST_NOTES.en!,
    getLocaleCountryHint: countryHint,
  };
}
