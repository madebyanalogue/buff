// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  ssr: false,
  css: ['~/assets/css/main.css'],
  modules: ['@pinia/nuxt', '@vite-pwa/nuxt'],
  /**
   * Hash history keeps the document path at `/` during in-app navigation.
   * iOS standalone PWAs show Safari chrome when the path changes; hash routes
   * stay inside the installed scope without a full document load.
   */
  router: {
    options: {
      hashMode: true,
    },
  },
  app: {
    head: {
      title: 'BUFF',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#101110' },
        { name: 'description', content: 'Offline-first personal gym instrument' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'BUFF' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      ],
      link: [
        // Must be in static HTML so iOS Add to Home Screen reads the web manifest.
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'apple-touch-icon', href: '/icons/icon-192.png' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/ibm-plex-mono-400.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/ibm-plex-mono-500.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/ibm-plex-mono-600.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/ibm-plex-mono-700.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/bitcount-prop-single-100.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/bitcount-prop-single-200.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/bitcount-prop-single-300.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/bitcount-prop-single-400.woff2', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'font', type: 'font/woff2', href: '/fonts/jacquard-12-latin.woff2', crossorigin: 'anonymous' },
      ],
    },
  },
  nitro: {
    preset: 'static',
  },
  pwa: {
    registerType: 'prompt',
    manifest: {
      id: '/',
      name: 'BUFF',
      short_name: 'BUFF',
      description: 'Personal gym training instrument',
      theme_color: '#101110',
      background_color: '#101110',
      display: 'standalone',
      orientation: 'portrait',
      scope: '/',
      start_url: '/',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    generateSW: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,png,ico,svg,woff2,json}'],
    },
    client: {
      installPrompt: true,
      periodicSyncForUpdates: 3600,
    },
    devOptions: {
      enabled: true,
      type: 'module',
    },
  },
})
