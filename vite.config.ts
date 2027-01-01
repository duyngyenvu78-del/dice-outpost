import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Dev/preview không có Edge Function: trả quốc gia rỗng để khỏi 404. */
function localGeo(): Plugin {
  const handler = (_req: unknown, res: { setHeader(k: string, v: string): void; end(body: string): void }) => {
    res.setHeader('content-type', 'application/json');
    res.end('{"country":""}');
  };
  return {
    name: 'local-geo',
    configureServer: (server) => void server.middlewares.use('/api/geo', handler),
    configurePreviewServer: (server) => void server.middlewares.use('/api/geo', handler),
  };
}

const PLATFORMS = ['portal', 'preview', 'android'];

/** Dev → preview; build không khai gì (hoặc khai sai) → portal, để không bao giờ lỡ đăng bản mua giả lập. */
function platformFor(command: 'build' | 'serve', mode: string): string {
  const asked = loadEnv(mode, process.cwd(), 'VITE_').VITE_PLATFORM;
  if (!asked) return command === 'serve' ? 'preview' : 'portal';
  if (PLATFORMS.includes(asked)) return asked;
  console.warn(`VITE_PLATFORM="${asked}" không hợp lệ, dùng "portal".`);
  return 'portal';
}

// base './' để cùng một bản build chạy được trên cổng web (iframe, thư mục con) và WebView Android.
export default defineConfig(({ command, mode }) => ({
  base: './',
  define: { 'import.meta.env.VITE_PLATFORM': JSON.stringify(platformFor(command, mode)) },
  plugins: [react(), localGeo()],
}));
