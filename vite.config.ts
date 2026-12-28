import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import path from 'node:path';
import { visualizer } from 'rollup-plugin-visualizer';
import { type PluginOption, defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import cropSource from './api/crop-source';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'local-crop-source',
      configureServer(server) {
        server.middlewares.use('/api/crop-source', async (req, res, next) => {
          try {
            const response = await cropSource(
              new Request(new URL(req.url!, 'http://localhost'), { method: req.method }),
            );
            res.writeHead(response.status, Object.fromEntries(response.headers));
            res.end(Buffer.from(await response.arrayBuffer()));
          } catch (error) {
            next(error);
          }
        });
      },
    },
    react(),
    tailwindcss(),
    visualizer({
      filename: './dist/stats.html',
      open: true,
      gzipSize: true,
      brotliSize: true,
    }) as PluginOption,
    VitePWA({
      registerType: 'autoUpdate', // 업데이트되면 자동으로 새 버전 적용
      workbox: {
        navigateFallbackDenylist: [/^\/mcp\/connect\/?(?:\?|$)/],
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: "Leetaesk's Archive",
        short_name: 'Leetaesk',
        description: '이태석의 개발 블로그',
        theme_color: '#ffffff',
        icons: [
          {
            src: 'pwa-192x192-v2.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        display: 'standalone',
      },
    }),
  ],
  server: {
    port: 3001,
    strictPort: true, // 3001번이 사용 중이면 3002번으로 안 넘어가고 그냥 에러를 띄웁니다.
  },
  resolve: {
    alias: [{ find: '@', replacement: path.resolve(__dirname, 'src') }],
  },
});
