// Ranh giới giữa game và nền tảng phát hành. Lõi game không biết mình đang chạy ở đâu.

export type PlatformMode = 'portal' | 'preview' | 'android';
export type AdPlacement =
  | 'revive' | 'revive_knockback' | 'double_reward' | 'free_summon' | 'between_matches' | 'match_x3_coins'
  | 'supply_gems' | 'supply_coins' | 'supply_key' | 'speed_boost' | 'skin_trial' | 'break_piggy'
  | 'daily_double' | 'event_double';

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
  /** true = nơi không được chạy quảng cáo: quà gắn quảng cáo được phát miễn phí (vẫn giữ giới hạn ngày) hoặc ẩn. */
  freeRewards?: boolean;
  isMockAds: boolean;
  cloudSave: boolean;
}

export interface ProductPrice {
  label: string;
  currency?: string;
}

export interface PlatformAdapter {
  readonly mode: PlatformMode;
  /** `iap` = bản này bày hàng bán bằng tiền thật; còn bán được ngay hay không là `isBillingAvailable()`. */
  readonly capabilities: Capabilities;
  isAdsAvailable(): boolean;
  isBillingAvailable(): boolean;
  /** Trả hàm hủy đăng ký. */
  onAppPause(handler: () => void): () => void;
  onAppResume(handler: () => void): () => void;
  /** `handler` trả true nếu đã xử lý (đóng modal, mở tạm dừng); false thì được thoát app. */
  onBackButton(handler: () => boolean): () => void;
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
