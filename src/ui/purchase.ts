// Cửa duy nhất giữa cổng thanh toán và save: không qua được đây thì không có hàng trả phí nào được cộng.
import { setAudioHold } from '../audio/engine.ts';
import type { AdPlacement, PlatformAdapter, PurchaseResult, RewardedResult } from '../adapters/types.ts';
import { applyPurchase, restoreEntitlements, type PurchaseOptions, type ShopSave } from '../game/shop.ts';

export const paidOk = (adapter: PlatformAdapter, result: PurchaseResult): boolean =>
  result.ok === true && adapter.capabilities.iap === true && adapter.isBillingAvailable();

export function applyPaid(
  adapter: PlatformAdapter, result: PurchaseResult, save: ShopSave, today: string, options: PurchaseOptions = {},
): boolean {
  return paidOk(adapter, result) && applyPurchase(save, result.sku, today, options);
}

export function applyRestore(adapter: PlatformAdapter, save: ShopSave, skus: string[]): number {
  return adapter.capabilities.iap === true && adapter.isBillingAvailable() ? restoreEntitlements(save, skus) : 0;
}

/** Người đã mua Bỏ QC nhận thưởng ngay, không phải xem quảng cáo. */
export function watchAd(adapter: PlatformAdapter, placement: AdPlacement, skip: boolean): Promise<RewardedResult> {
  if (skip) return Promise.resolve({ ok: true, rewarded: true });
  setAudioHold('ad', true);
  return adapter.showRewarded(placement).finally(() => setAudioHold('ad', false));
}

/** Câu báo khi không xem được quảng cáo: bản Android chưa nối cửa hàng thì nói rõ là đang chờ kết nối. */
export const adNotice = (adapter: PlatformAdapter): 'store.pending' | 'adUnavailable' =>
  (adapter.mode === 'android' && !adapter.isAdsAvailable() ? 'store.pending' : 'adUnavailable');

export const INTERSTITIAL_COOLDOWN_MS = 180_000;
// Tính từ lúc mở app, nên 3 phút đầu không chen quảng cáo.
let lastInterstitial = Date.now();

/** Quảng cáo xen kẽ giữa 2 trận. Người đã Bỏ QC và nơi không có quảng cáo thì bỏ qua. */
export function betweenMatches(adapter: PlatformAdapter, noAds: boolean, now = Date.now()): boolean {
  if (noAds || !adapter.isAdsAvailable() || now - lastInterstitial < INTERSTITIAL_COOLDOWN_MS) return false;
  lastInterstitial = now;
  setAudioHold('ad', true);
  void adapter.showInterstitial('between_matches').finally(() => setAudioHold('ad', false));
  return true;
}

export const adPaid = (result: RewardedResult): boolean => result.ok === true && result.rewarded === true;
