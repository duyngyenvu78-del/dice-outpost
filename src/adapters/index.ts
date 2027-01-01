// Chọn adapter theo biến môi trường VITE_PLATFORM lúc build.
import { createWebPreviewAdapter } from './webPreview.ts';
import type { AdPlacement, PlatformAdapter, PlatformName, RewardedResult } from './types.ts';

export type { PlatformAdapter } from './types.ts';

export function createPlatformAdapter(name: string = import.meta.env?.VITE_PLATFORM ?? 'web_preview'): PlatformAdapter {
  switch (name as PlatformName) {
    // Gắn SDK thật tại đây: case 'crazygames' / 'poki' / 'android_play'.
    case 'web_preview':
      return createWebPreviewAdapter();
    default:
      console.warn(`Chưa có adapter "${name}", dùng web_preview.`);
      return createWebPreviewAdapter();
  }
}

/** Người đã mua Bỏ QC nhận thưởng ngay, không phải xem quảng cáo. */
export function watchAd(adapter: PlatformAdapter, placement: AdPlacement, skip: boolean): Promise<RewardedResult> {
  return skip ? Promise.resolve({ rewarded: true }) : adapter.showRewarded(placement);
}
