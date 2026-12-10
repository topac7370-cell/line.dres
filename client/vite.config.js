import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// فروشگاه رها استور — پیکربندی Vite
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // اجازه دامنه‌های پیش‌نمایش زنده
    allowedHosts: ['localhost', '127.0.0.1', '.e2b.app'],
    proxy: {
      // اتصال به بک‌اند Express
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
