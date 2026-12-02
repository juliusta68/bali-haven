// https://nuxt.com/docs/api/configuration/nuxt-config
import { resolve } from 'node:path'

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  future: {
    compatibilityVersion: 4,
  },
  devtools: { enabled: true },

  // === Modules ===
  modules: [
    '@nuxt/ui',
    '@nuxt/image',
    '@nuxtjs/i18n',
    '@nuxtjs/seo',
    '@vueuse/nuxt',
    'nuxt-auth-utils',
  ],

  // === Cloudflare Workers via Nitro ===
  nitro: {
    preset: 'cloudflare-module',
    prerender: {
      // Initial prerender routes — expanded later
      routes: ['/'],
      crawlLinks: false,
    },
    // SWR caching — listing & detail pages served stale-while-revalidate (1h)
    routeRules: {
      '/': { swr: 3600 },
      '/villas': { swr: 3600 },
      '/villas/**': { swr: 3600 },
      '/api/areas': { swr: 3600 },
      '/api/villas/featured': { swr: 3600 },
      '/api/testimonials': { swr: 86400 },
      '/api/availability/calendar/**': { swr: 300 },
    },
  },

  // === Runtime config (no secrets here — secrets go in .dev.vars) ===
  runtimeConfig: {
    public: {
      siteUrl: 'http://localhost:3000',
      siteName: 'Bali Haven',
      defaultCurrency: 'IDR',
      defaultTimezone: 'Asia/Makassar',
      // Cloudflare public image bucket URL (set per-env in wrangler.jsonc vars)
      cdnUrl: '',
    },
    // server-only keys are populated from Cloudflare bindings/env at runtime
    dbBindingName: 'DB',
    kvBindingName: 'KV',
    r2BindingName: 'R2',
  },

  // === CSS ===
  css: ['~/assets/css/main.css'],

  // === Vite (disable dev sourcemap to dodge a known Nuxt 4.7 / @jridgewell bug
  //     that masks the real error with a "Cannot read properties of undefined
  //     (reading 'map')" inside the dev-error overlay.) ===
  vite: {
    server: {
      allowedHosts: ['localhost', '127.0.0.1', '.space-z.ai'],
    },
  },

  // === @nuxt/ui v3 (built on Tailwind v4) ===
  ui: {
    colorMode: true,
  },

  // === Tailwind v4 (managed by @nuxt/ui) ===
  tailwindcss: {
    // Nuxt UI v3 injects the Tailwind v4 entry automatically
    exposeConfig: false,
  },

  // === @nuxt/image — responsive AVIF/WebP, IPX in dev, R2-backed CDN later ===
  image: {
    provider: 'ipx',
    quality: 80,
    format: ['webp', 'avif', 'jpeg'],
    densities: [1, 2],
    // Generate blur placeholders (small base64 thumbnail) for `placeholder` prop
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
    },
    // Cloudflare-friendly: IPX runs in Workers via nitro
    domains: ['images.unsplash.com'],
  },

  // === @nuxtjs/i18n — ID (default) & EN ===
  i18n: {
    strategy: 'prefix_except_default',
    defaultLocale: 'id',
    locales: [
      { code: 'id', language: 'id-ID', name: 'Bahasa Indonesia', file: 'id.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
    ],
    // @nuxtjs/i18n v9: langDir is relative to `<rootDir>/i18n/` (not `app/`).
    // Locale files live in `<rootDir>/i18n/locales/`.
    langDir: 'locales',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'bh_lang',
      redirectOn: 'root',
    },
    bundle: {
      optimizeTranslationDirective: false,
    },
  },

  // === @nuxtjs/seo — site defaults for OG/sitemap/schema ===
  site: {
    url: process.env.PUBLIC_SITE_URL || 'https://bali-haven.id',
    name: 'Bali Haven',
    description: 'Villa mewah tropis di Bali — booking langsung, harga jujur.',
    defaultLocale: 'id',
  },
  sitemap: {
    autoLastmod: true,
    // Dynamic sources — villa detail pages from API
    sources: ['/api/__sitemap__/urls'],
  },
  ogImage: {
    // enabled later once R2 image pipeline is wired
    enabled: false,
  },

  // === Auth ===
  auth: {
    // guest user + staff/admin sessions (WebAuthn + OTP)
    // nuxt-auth-utils exposes `requireUserSession`, `setUserSession`, etc.
  },

  // === TypeScript ===
  typescript: {
    strict: true,
    typeCheck: false, // CI runs `pnpm typecheck`
  },

  // === App-level head ===
  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#1f3b2c' },
      ],
      link: [
        // Google Fonts fallback — @nuxt/fonts self-hosts these; this tag is a
        // preconnect hint + safe fallback if @nuxt/fonts hasn't cached yet.
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap',
        },
      ],
    },
    // Smooth page transitions (CSS in main.css, respects prefers-reduced-motion)
    pageTransition: { name: 'page', mode: 'out-in' },
    layoutTransition: { name: 'page', mode: 'out-in' },
  },

  experimental: {
    // Nuxt 4 exposes `shared/` as `#shared` automatically; allow prerender data sharing
    sharedPrerenderData: true,
  },

  // Custom alias — `#server` for explicit server-side imports (Drizzle client,
  // queries, schema). Nitro auto-imports handle defineEventHandler etc.
  alias: {
    '#server': resolve('./server'),
    '#db': resolve('./server/database'),
  },

  // Dev sourcemap off — works around a Nuxt 4.7 / @jridgewell/trace-mapping bug
  // that swallows the real server error with a "Cannot read properties of
  // undefined (reading 'map')" inside the dev-error overlay.
  sourcemap: {
    server: false,
    client: false,
  },
})
