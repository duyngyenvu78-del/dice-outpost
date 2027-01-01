// Bản đăng cổng HTML5 (mặc định của `npm run build`): KHÔNG bán bằng tiền thật, quảng cáo chỉ qua SDK của cổng.
// Quảng cáo ngoài đang KHÓA (`ads: false`) cho itch.io và CrazyGames Basic Launch: SDK có sẵn cũng không gọi.
// Khi cổng cho chạy quảng cáo, bật `PORTAL_ADS`. Fail-closed: thiếu SDK hoặc SDK lỗi thì không có thưởng.
import { onVisibility } from './lifecycle.ts';
import { countryHint } from './locale.ts';
import type { AdPlacement, PlatformAdapter, RewardedResult } from './types.ts';

interface CrazyAdCallbacks {
  adStarted?: () => void;
  adFinished: () => void;
  adError: (error: unknown) => void;
}
interface PortalHost {
  CrazyGames?: { SDK?: { ad?: { requestAd?: (type: 'rewarded' | 'midgame', callbacks: CrazyAdCallbacks) => void } } };
  PokiSDK?: { rewardedBreak?: () => Promise<boolean>; commercialBreak?: () => Promise<unknown> };
}

export const PORTAL_ADS = false;

/** SDK im lặng quá lâu thì coi như không có quảng cáo. */
const AD_TIMEOUT_MS = 180_000;
const SHOWN: RewardedResult = { ok: true, rewarded: true };
const SKIPPED: RewardedResult = { ok: false, rewarded: false, reason: 'ad_skipped' };
const UNAVAILABLE: RewardedResult = { ok: false, rewarded: false, reason: 'ad_unavailable' };

function play(host: PortalHost, rewarded: boolean): Promise<RewardedResult> {
  const crazy = host.CrazyGames?.SDK?.ad;
  const poki = host.PokiSDK;
  const pokiBreak = rewarded ? poki?.rewardedBreak : poki?.commercialBreak;
  if (!crazy?.requestAd && !pokiBreak) return Promise.resolve(UNAVAILABLE);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(UNAVAILABLE), AD_TIMEOUT_MS);
    const done = (result: RewardedResult) => { clearTimeout(timer); resolve(result); };
    try {
      if (crazy?.requestAd) {
        crazy.requestAd(rewarded ? 'rewarded' : 'midgame', { adFinished: () => done(SHOWN), adError: () => done(UNAVAILABLE) });
      } else {
        // commercialBreak không trả giá trị: xong là xong. rewardedBreak phải trả đúng `true`.
        pokiBreak!.call(poki).then((success) => done(!rewarded || success === true ? SHOWN : SKIPPED), () => done(UNAVAILABLE));
      }
    } catch {
      done(UNAVAILABLE);
    }
  });
}

export function createHtml5PortalAdapter(
  host: PortalHost = typeof window === 'undefined' ? {} : (window as PortalHost), { ads = PORTAL_ADS }: { ads?: boolean } = {},
): PlatformAdapter {
  const available = () => ads && Boolean(host.CrazyGames?.SDK?.ad?.requestAd || host.PokiSDK?.rewardedBreak);
  return {
    mode: 'portal',
    capabilities: {
      iap: false,
      isMockIap: false,
      get rewardedAds() { return available(); },
      freeRewards: !ads,
      isMockAds: false,
      cloudSave: false,
    },
    isAdsAvailable: available,
    isBillingAvailable: () => false,
    onAppPause: (handler) => onVisibility(true, handler),
    onAppResume: (handler) => onVisibility(false, handler),
    onBackButton: () => () => {},
    showRewarded: (_placement: AdPlacement) => (ads ? play(host, true) : Promise.resolve(UNAVAILABLE)),
    showInterstitial: (_placement: AdPlacement) => (ads ? play(host, false) : Promise.resolve(UNAVAILABLE)),
    async purchase(sku: string) {
      return { ok: false, sku, simulated: false, reason: 'iap_disabled' };
    },
    async restorePurchases() {
      return [];
    },
    getProductPrice: () => null,
    getLocaleCountryHint: countryHint,
  };
}
