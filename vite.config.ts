import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

const APP_BUILD_ID = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');

export default defineConfig({
  define: {
    __APP_BUILD_ID__: JSON.stringify(APP_BUILD_ID),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      disable: false,
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'pwa-install.js'],
      manifest: {
        id: '/',
        name: 'مركب العناية للتعليم الخاص',
        short_name: 'العناية',
        description: 'بوابة مركب العناية للتعليم الخاص بسيدي بوزيد — متابعة الأبناء للأولياء والمعلمين والإدارة',
        theme_color: '#c42e75',
        background_color: '#ffffff',
        display: 'standalone',
        display_override: ['standalone', 'fullscreen', 'minimal-ui'],
        launch_handler: { client_mode: 'navigate-existing' },
        categories: ['education'],
        orientation: 'portrait',
        dir: 'rtl',
        lang: 'ar',
        start_url: '/',
        share_target: {
          action: '/share-target',
          method: 'POST',
          enctype: 'multipart/form-data',
          params: {
            title: 'title',
            text: 'text',
            files: [
              {
                name: 'pdf',
                accept: ['application/pdf', '.pdf'],
              },
            ],
          },
        },
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/icon-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/apple-touch-icon-180x180.png',
            sizes: '180x180',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        importScripts: ['/share-target-sw.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: [
          'assets/*.{js,css}',
          'index.html',
          'fonts/*.woff2',
          'brand/school-logo-v2.png',
          'icons/favicon-16x16.png',
          'icons/favicon-32x32.png',
          'images/hero-school.svg',
          'images/children-uniforms.svg',
        ],
        globIgnores: [
          '**/node_modules/**/*',
          'assets/exportPdf-*.js',
          'assets/exportXlsx-*.js',
          'assets/index.es-*.js',
          'assets/purify.es-*.js',
          'assets/html2canvas-*.js',
          'assets/pwaDb-*.js',
        ],
        runtimeCaching: [
          {
            // Workbox teste la regex contre l'URL complète (url.href) — pas de `^/`.
            // CacheFirst: service depuis le cache d'abord, réseau seulement au 1er appel.
            urlPattern: /\/audio\/holiday-book\/questions\/[^/]+\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              // Bump on every audio batch so clients with the old cached MP3s
              // fetch the regenerated files instead of serving stale cache.
              cacheName: 'holiday-book-audio-cache-v2',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
              rangeRequests: true,
              plugins: [
                {
                  // Only real audio responses may enter the cache. A 200 text/html
                  // SPA fallback for a missing q_*.mp3 must never be cached as audio.
                  cacheWillUpdate: async ({ response }) => {
                    if (!response || response.status !== 200) return null;
                    const contentType = (response.headers.get('content-type') || '').toLowerCase();
                    return contentType.startsWith('audio/') ? response : null;
                  },
                },
              ],
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router') || id.includes('/react/') || id.includes('\\react\\') || id.includes('react-dom')) {
              return 'vendor-react';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('axios') || id.includes('zustand')) {
              return 'vendor-core';
            }
          }
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'https://laprovidencemfondationmnrh.cloud/api',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
