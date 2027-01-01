// Chọn adapter LÚC BUILD theo VITE_PLATFORM (vite.config.ts điền sẵn). Nhánh không chọn bị cắt khỏi bundle.
// Không đọc URL, không đọc localStorage: người chơi không thể bật mua giả lập.
import { createAndroidPlayAdapter } from './androidPlay.ts';
import { createHtml5PortalAdapter } from './html5Portal.ts';
import { createWebPreviewAdapter } from './webPreview.ts';
import type { PlatformAdapter } from './types.ts';

export const adapter: PlatformAdapter =
  import.meta.env.VITE_PLATFORM === 'preview' ? createWebPreviewAdapter()
    : import.meta.env.VITE_PLATFORM === 'android' ? createAndroidPlayAdapter()
      : createHtml5PortalAdapter();
