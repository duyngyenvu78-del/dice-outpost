// Ranh giới giữa game và nền tảng phát hành. Lõi game không biết mình đang chạy ở đâu.

export type PlatformMode = 'portal' | 'preview' | 'android';
export type AdPlacement =
  | 'revive' | 'revive_knockback' | 'double_reward' | 'free_summon' | 'between_matches' | 'match_x3_coins'
  | 'supply_gems' | 'supply_coins' | 'supply_key' | 'speed_boost' | 'skin_trial' | 'break_piggy';

export interface RewardedResult {
  ok: boolean;
  /** Chỉ trao thưởng khi `ok` và `rewarded` cùng true. */
  rewarded: boolean;
  reason?: 'ad_unavailable' | 'ad_skipped';
}

export interface PurchaseResult {
  ok: boolean;
  sku: string;
  /** true = giả lập, không có tiền thật. */
  simulated: boolean;
  reason?: 'iap_disabled' | 'store_unavailable' | 'unknown_sku' | 'cancelled';
}

export interface Capabilities {
  iap: boolean;
  isMockIap: boolean;
  rewardedAds: boolean;
  isMockAds: boolean;
  cloudSave: boolean;
}

export interface ProductPrice {
  label: string;
  currency?: string;
}

export interface PlatformAdapter {
  readonly mode: PlatformMode;
  readonly capabilities: Capabilities;
  showRewarded(placement: AdPlacement): Promise<RewardedResult>;
  showInterstitial(placement: AdPlacement): Promise<RewardedResult>;
  purchase(sku: string): Promise<PurchaseResult>;
  /** SKU người chơi còn quyền sở hữu theo cửa hàng. */
  restorePurchases(): Promise<string[]>;
  /** null = không bán được. `amount` là giá đã trừ phần sở hữu (chỉ bản giả lập dùng). */
  getProductPrice(sku: string, amount?: number): ProductPrice | null;
  /** Dòng ghi chú cạnh nút xác nhận mua; chỉ bản thử nghiệm có. */
  testNote?(locale: string): string;
  saveCloud?(data: string): Promise<void>;
  /** Mã quốc gia 2 chữ (vd "VN") nếu đoán được. */
  getLocaleCountryHint(): string | null;
}
