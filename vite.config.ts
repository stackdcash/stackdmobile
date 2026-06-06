import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // We ship a hand-written service worker (public/sw.js) that handles both
      // Workbox-style caching (NetworkFirst for the API, CacheFirst for static
      // assets) and Web Push. `injectManifest` lets the plugin process & register
      // our own SW rather than generating one.
      strategies: 'injectManifest',
      srcDir: 'public',
      filename: 'sw.js',
      injectRegister: 'auto',
      // The PWA manifest lives in public/manifest.json and is linked from
      // index.html, so we tell the plugin not to emit a second one.
      manifest: false,
      injectManifest: {
        // Our SW does its own caching — no precache manifest injection needed.
        injectionPoint: undefined,
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
})
