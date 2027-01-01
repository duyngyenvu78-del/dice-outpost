// Ranh giới giữa game và nền tảng phát hành. Lõi game không biết mình đang chạy ở đâu.

export type PlatformName = 'web_preview' | 'crazygames' | 'poki' | 'android_play';
export type AdPlacement = 'revive' | 'revive_knockback' | 'double_reward' | 'free_summon' | 'between_matches' | 'chest_speedup' | 'match_x3_coins';

export interface RewardedResult {
  /** Chỉ trao thưởng khi true. */
  rewarded: boolean;
}

export interface PurchaseResult {
  ok: boolean;
  sku: string;
  /** true = giả lập, không có tiền thật. */
  simulated: boolean;
}

export interface PlatformAdapter {
  readonly platformName: PlatformName;
  showRewarded(placement: AdPlacement): Promise<RewardedResult>;
  showInterstitial(placement: AdPlacement): Promise<void>;
  purchase(sku: string): Promise<PurchaseResult>;
  restorePurchases(): Promise<string[]>;
  /** Mọi SKU cửa hàng đã đăng ký với nền tảng. */
  readonly skus: readonly string[];
  saveCloud?(data: string): Promise<void>;
  /** Mã quốc gia 2 chữ (vd "VN") nếu đoán được. */
  getLocaleCountryHint(): string | null;
}
