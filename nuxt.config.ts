// https://nuxt.com/docs/api/configuration/nuxt-config
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const mapboxWorkerUrl = process.env.MAPBOX_WORKER_URL
    || '/_mapbox/mapbox-gl-csp-worker.js'

const mapboxDistDir = fileURLToPath(new URL('./node_modules/mapbox-gl/dist', import.meta.url))

const blogPosts = readdirSync(new URL('./content/blog', import.meta.url))
    .filter((file) => file.endsWith('.md'))
    .map((file) => `/blog/${file.slice(0, -'.md'.length)}`)

export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    nitroLegacy: false,
    devtools: {enabled: true},
    modules: ['@nuxt/content', '@nuxt/eslint', '@nuxt/test-utils', '@nuxt/ui', '@nuxtjs/i18n', 'nuxt-umami', '@sentry/nuxt/module', '@nuxtjs/sitemap', 'nuxt-mapbox'],
    css: ['~/assets/css/main.css'],

    app: {
        head: {
            htmlAttrs: { lang: 'pl' },
            title: 'Substytucje procesowe – publikuj i przeglądaj ogłoszenia',
            meta: [
                { name: 'description', content: 'Publikuj ogłoszenia o substytucjach procesowych i znajdź zastępstwo w minutę – szybko i wygodnie.' },
            ],
            // The SVG adapts to a dark browser theme; the ICO is for browsers without SVG icons.
            link: [
                { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
                { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
            ],
        }
    },

    i18n: {
        strategy: 'prefix_except_default',
        locales: [
            {code: 'pl', iso: 'pl-PL', name: 'Polski', file: 'pl.json'},
            // {code: 'en', iso: 'en-US', name: 'English', file: 'en.json'}
        ],
        defaultLocale: 'pl',
        langDir: 'locales',
        vueI18n: './i18n.config.ts'
    },

    router: {
        options: {
            linkActiveClass: "active",
            linkExactActiveClass: "exact-active"
        }
    },

    umami: {
        id: 'my-w3b517e-id',
        host: 'https://cloud.umami.is',
        // Page views are sent by app/plugins/umami-views.client.ts, which masks the key of /asystent/<key>.
        autoTrack: false,
        // proxy: 'cloak',
        // useDirective: true,
        ignoreLocalhost: true,
        // excludeQueryParams: false,
        // domains: ['cool-site.app', 'my-space.site'],
        // customEndpoint: '/my-custom-endpoint',
        // enabled: false,
        // logErrors: true,
    },

    mapbox: {
        accessToken: process.env.MAPBOX_TOKEN,
        workerUrl: mapboxWorkerUrl
    },

    runtimeConfig: {
        // Private keys are only available on the server
        // apiSecret: '123'
        // LB (legal database) API, called only from the server (agent activity page): NUXT_LB_API_URL
        lbApiUrl: 'https://ai.subaro.pl',
        // Shared with LB (LB_PROXY_SECRET, NUXT_LB_PROXY_SECRET here): with it LB limits key requests per visitor
        lbProxySecret: '',
        // Admin key of the offers API (APP_ADMIN_KEY in substio_app), used by /api/admin: NUXT_ADMIN_API_KEY
        adminApiKey: '',

        // Public keys that are exposed to the client
        public: {
            blogUrl: process.env.NUXT_PUBLIC_BLOG_URL || 'https://default-blog-url.com',
            baseDomain: process.env.NUXT_PUBLIC_DOMAIN || 'http://localhost:3000',
            apiBaseUrl: process.env.NUXT_BACKEND_API,
            // MCP endpoint of LB, shown in the /asystent wizard: NUXT_PUBLIC_MCP_URL
            mcpUrl: 'https://ai.subaro.pl/mcp/',
        }
    },

    future: {
        compatibilityVersion: 4,
    },

    vite: {
        optimizeDeps: {
            include: [
                '@vue/devtools-core',
                '@vue/devtools-kit',
                'axios',
                'mapbox-gl', // CJS
                'yup',
                '@internationalized/date',
                '@vueuse/core',
            ],
        },
    },

    sentry: {
        org: 'subaro',
        project: 'javascript-nuxt',
        authToken: process.env.SENTRY_AUTH_TOKEN,
        telemetry: false,
    },

    sourcemap: {
        client: 'hidden',
    },

    site: {
        url: process.env.NUXT_PUBLIC_DOMAIN || 'https://example.com',
        name: 'Subaro',
    },
    hooks: {
        // /dev is a workbench: not in the built application.
        'pages:extend'(pages) {
            if (process.env.NODE_ENV === 'development') return
            pages.splice(0, pages.length, ...pages.filter((page) => !page.path.startsWith('/dev')))
        },
    },
    // Regulamin and Polityka prywatności are PDFs outside the repository (app/constants/legal.ts); old links keep working.
    routeRules: {
        '/regulamin': {redirect: 'https://subaro.s3.pl-waw.scw.cloud/docs/regulamin.pdf'},
        '/polityka-prywatnosci': {redirect: 'https://subaro.s3.pl-waw.scw.cloud/docs/polityka-prywatnosci.pdf'},
    },
    sitemap: {
        experimentalCompression: true,
        // /asystent (the description) is listed; the wizard and the activity pages (/asystent/<key>) are not.
        exclude: ['/dev/**', '/raw/**', '/manage/**', '/asystent/start'],
        urls: blogPosts, // the pages come from one route, /blog/[...slug], so the module does not see them
    },
    nitro: {
        publicAssets: [
            {
                dir: mapboxDistDir,
                baseURL: '/_mapbox',
                maxAge: 31536000
            }
        ]
    },
})
