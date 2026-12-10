import { createRequire } from 'node:module'
import { syncMediaManifest } from './scripts/sync-media-manifest.mjs'

const require = createRequire(import.meta.url)

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  future: {
    compatibilityVersion: 4,
  },
  devtools: { enabled: false },

  modules: [
    '@nuxtjs/tailwindcss',
    (_opts, nuxt) => {
      nuxt.hook('modules:done', () => {
        nuxt.hook('prepare:types', ({ tsConfig }) => {
          const plugins = tsConfig?.vueCompilerOptions?.plugins
          if (!Array.isArray(plugins)) return
          const resolved = require.resolve('vue-router/volar/sfc-route-blocks', {
            paths: [`${nuxt.options.rootDir}/node_modules/nuxt/node_modules`, `${nuxt.options.rootDir}/node_modules`],
          })
          tsConfig.vueCompilerOptions!.plugins = plugins.map(p =>
            p === 'vue-router/volar/sfc-route-blocks' ? resolved : p,
          )
        })
      })
    },
  ],

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
  },

  nitro: {
    preset: process.env.NITRO_PRESET || 'vercel',
    routeRules: {
      '/media/**': {
        headers: {
          'cache-control': 'public, max-age=31536000, immutable',
        },
      },
    },
  },

  hooks: {
    'build:before': () => {
      syncMediaManifest()
    },
  },

  runtimeConfig: {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    groqApiKey: process.env.GROQ_API_KEY || '',
    openrouterApiKey: process.env.OPENROUTER_API_KEY || '',
    firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY || '',
    hmacSecretKey: process.env.HMAC_SECRET_KEY || '',
    adminSecretKey: process.env.ADMIN_SECRET_KEY || '',
    public: {
      gtagId: process.env.NUXT_PUBLIC_GTAG_ID || '',
      firebaseProjectId: process.env.NUXT_PUBLIC_FIREBASE_PROJECT_ID || '',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'vi' },
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&family=Quicksand:wght@400;500;600;700&display=swap',
        },
      ],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#070711' },
      ],
    },
  },
})
