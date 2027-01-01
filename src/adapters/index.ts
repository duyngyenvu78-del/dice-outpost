// Chọn adapter theo biến môi trường VITE_PLATFORM lúc build.
import { createWebPreviewAdapter } from './webPreview.ts';
import type { PlatformAdapter, PlatformName } from './types.ts';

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
