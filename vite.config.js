import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Dev: FE gọi /api/... → Vite proxy sang nginx/api-gateway (mặc định http://localhost:80)
// => không bị lỗi CORS khi chạy local.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_PROXY_TARGET || 'http://localhost';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target, changeOrigin: true },
      },
    },
  };
});
