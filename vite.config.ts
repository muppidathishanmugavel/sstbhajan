import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['sri-bhakti-logo.png', 'trust-logo.png', 'logo.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'sw-push.js'],
      manifest: {
        name: 'Sri Bhakti – தமிழ் பக்திப் பாடல்கள்',
        short_name: 'Sri Bhakti',
        description:
          'அனைத்து இறை பக்தர்களுக்கான பாரம்பரிய தமிழ் பக்திப் பாடல்கள் மற்றும் பஜனைப் பாடல்கள் டிஜிட்டல் புத்தகம்',
        theme_color: '#5B1A18',
        background_color: '#FBF6EC',
        display: 'standalone',
        orientation: 'any',
        lang: 'ta',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        importScripts: ['/sw-push.js'],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,mjs}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/_vercel\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  optimizeDeps: {
    include: ['page-flip', 'idb', 'mammoth'],
  },
  build: {
    chunkSizeWarningLimit: 1800,
  },
});
