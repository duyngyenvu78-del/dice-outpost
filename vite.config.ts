import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' để cùng một bản build chạy được trên cổng web (iframe, thư mục con) và WebView Android.
export default defineConfig({
  base: './',
  plugins: [react()],
});
