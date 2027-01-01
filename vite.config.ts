import { defineConfig, type Plugin } from 'vite';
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

// base './' để cùng một bản build chạy được trên cổng web (iframe, thư mục con) và WebView Android.
export default defineConfig({
  base: './',
  plugins: [react(), localGeo()],
});
