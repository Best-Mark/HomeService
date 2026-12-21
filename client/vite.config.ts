import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [vue()],
    resolve: {
      alias: { '@': resolve(__dirname, 'src') },
    },
    define: {
      // 构建期注入 API 域名，源码零写死（VITE_API_BASE 未配置时走同源 /api）
      __API_BASE__: JSON.stringify(env.VITE_API_BASE || '/api'),
    },
    server: {
      port: 5173,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: env.VITE_API_BASE || 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
    build: {
      target: 'es2018',
      cssTarget: 'chrome61',
      outDir: 'dist',
    },
  };
});
