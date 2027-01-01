// Cửa duy nhất giữa cổng thanh toán và save: không qua được đây thì không có hàng trả phí nào được cộng.
import type { AdPlacement, PlatformAdapter, PurchaseResult, RewardedResult } from '../adapters/types.ts';
import { applyPurchase, restoreEntitlements, type PurchaseOptions, type ShopSave } from '../game/shop.ts';

export const paidOk = (adapter: PlatformAdapter, result: PurchaseResult): boolean => result.ok === true && adapter.capabilities.iap === true;

export function applyPaid(
  adapter: PlatformAdapter, result: PurchaseResult, save: ShopSave, today: string, options: PurchaseOptions = {},
): boolean {
  return paidOk(adapter, result) && applyPurchase(save, result.sku, today, options);
}

export function applyRestore(adapter: PlatformAdapter, save: ShopSave, skus: string[]): number {
  return adapter.capabilities.iap === true ? restoreEntitlements(save, skus) : 0;
}

/** Người đã mua Bỏ QC nhận thưởng ngay, không phải xem quảng cáo. */
export function watchAd(adapter: PlatformAdapter, placement: AdPlacement, skip: boolean): Promise<RewardedResult> {
  return skip ? Promise.resolve({ ok: true, rewarded: true }) : adapter.showRewarded(placement);
}

export const adPaid = (result: RewardedResult): boolean => result.ok === true && result.rewarded === true;
