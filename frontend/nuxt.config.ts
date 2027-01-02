// SPDX-License-Identifier: AGPL-3.0-or-later
// https://nuxt.com/docs/api/configuration/nuxt-config
import type { NuxtPage } from "nuxt/schema";

import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import applyMiddleware from "./applyMiddleware";
import head from "./head";
import modules from "./modules";
import { MAX_IMAGE_UPLOAD_REQUEST_SIZE_IN_BYTES } from "./shared/constants/uploadLimits";
import { getScriptSrcDirective } from "./shared/security/contentSecurityPolicy";
import locales from "./shared/utils/locales";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

const isDev = process.env.NODE_ENV === "development";

export default defineNuxtConfig({
  app: {
    head,
  },
  runtimeConfig: {
    apiSecret: process.env.VITE_BACKEND_URL_PROXY,
    public: {
      apiBase: process.env.VITE_BACKEND_URL || "http://localhost:8000",
    },
  },

  modules: process.env.VITEST ? [] : modules,
  ssr: false,
  spaLoadingTemplate: true,

  devtools: {
    enabled: true,
  },

  $development: {
    routeRules: {
      // Note: Vite DevTools loads the "Inspect Vue component" script from /@id/ without Nuxt's /_nuxt/ base.
      "/@id/**": { redirect: "/_nuxt/@id/**" },
    },
  },

  plugins: ["~/plugins/i18n-head.ts", "~/plugins/i18n-iso-countries.ts"],
  // Auto import services and stores.
  imports: {
    dirs: [
      "./constants",
      "./services",
      "./stores",
      resolve(__dirname, "./shared/constants"),
    ],
  },

  vite: {
    plugins: [tailwindcss()],
    server: {
      // Note: Nuxt DevTools serves its WebSocket on port 9777 bound to this host.
      // Docker sets DEVTOOLS_HOST=0.0.0.0 so the browser on the host can reach it.
      host: process.env.DEVTOOLS_HOST || undefined,
      watch: {
        usePolling: true,
        ignored: [
          "**/playwright/**",
          "**/playwright-report/**",
          "**/test/**",
          "**/test-e2e/**",
          "**/test-results/**",
          "**/frontend/test-results/**",
          "**/frontend/test-results/accessibility-results/**",
        ],
      },
    },
  },

  colorMode: {
    classSuffix: "",
  },

  icon: {
    mode: "svg",
  },

  css: [
    "~/assets/css/tailwind.css",
    "reduced-motion/css",
    "v-calendar/style.css",
    "vue-sonner/style.css",
  ],

  postcss: {
    plugins: {
      autoprefixer: {},
    },
  },

  i18n: {
    strategy: "prefix_and_default",
    langDir: "locales",
    vueI18n: "i18n.config.ts",
    baseUrl: "https://activist.org",
    defaultLocale: "en",
    locales,
    customRoutes: "config",
    pages: {},
    detectBrowserLanguage: {
      useCookie: false,
      redirectOn: "root",
    },
  },

  components: [
    {
      path: "~/components",
      global: true,
    },
  ],

  vue: {
    compilerOptions: {
      isCustomElement: (tag: string) =>
        ["swiper-slide", "swiper-container"].includes(tag),
    },
  },

  hooks: {
    "pages:extend": (pages: NuxtPage[]) => {
      applyMiddleware(pages);
    },
    "app:resolve": (_app: unknown) => {
      // Note: For future implementation.
    },
  },

  nitro: {
    // Use node-server preset for local preview/Docker (creates .output/server/index.mjs)
    // Use netlify-static preset for Netlify deployment (creates static site)
    preset: process.env.USE_PREVIEW === "true" ? undefined : "netlify-static",
    imports: {
      dirs: [resolve(__dirname, "./shared/constants")],
    },
  },

  // plausible: {
  //   // Prevent tracking on localhost.
  //   ignoredHostnames: ["localhost"],
  // },

  security: {
    // Cross-Origin Resource Sharing (CORS) not needed for frontend.
    corsHandler: false,
    headers: {
      contentSecurityPolicy: {
        "img-src": ["'self'", "data:", "blob:"],
        // Allow unsafe-inline in dev for Nuxt DevTools, enforce nonces in production.
        "style-src": isDev
          ? ["'self'", "https:", "'unsafe-inline'"]
          : [
              "'self'",
              "https:",
              "'nonce-{{nonce}}'",
              // Allow the locked vue3-friendly-captcha runtime stylesheet.
              "'sha256-egNyWPabcEfOY1nlLJYuKx6bWZ6K6yD2yvQRcn1UpY0='",
            ],
        "style-src-attr": ["'unsafe-inline'"],
        // Nuxt Security injects the nonce in production; dev tooling needs eval and inline scripts.
        "script-src": getScriptSrcDirective(isDev),
        /**
         * Header: "upgrade-insecure-requests" forces http requests to use https.
         *
         * Disabled in local dev environments to allow http requests in Safari.
         * https://bugs.webkit.org/show_bug.cgi?id=250776
         *
         * Chromium and Firefox still allow http requests to localhost even with this header.
         */
        "upgrade-insecure-requests":
          import.meta.env.VITE_FRONTEND_URL !== "http://localhost:3000",
      },
    },
    // Disable rate limiting for local dev and E2E tests to avoid "Too Many Requests".
    rateLimiter:
      process.env.CI === "true" || process.env.NODE_ENV !== "production"
        ? false
        : {
            tokensPerInterval: 150,
            interval: "minute",
            whiteList: ["127.0.0.1", "::1"],
          },
    // When true, turns off console.log output? Also look at unplugin-remove Vite Plugin by Talljack.
    removeLoggers: false,
    // This guard measures a request's whole Content-Length, so it has to stay
    // above the largest image batch the backend accepts. At or below that, an
    // oversized upload is rejected here with a generic 413 "Payload Too Large"
    // and never reaches the size check that can tell the user the actual limit.
    requestSizeLimiter: {
      maxUploadFileRequestInBytes: MAX_IMAGE_UPLOAD_REQUEST_SIZE_IN_BYTES,
    },
  },
} as unknown as Parameters<typeof defineNuxtConfig>[0]);
