
import {
  bindings,
  defineConfig,
  defineWorker,
  triggers,
} from "cf/config";
import { createWorkersResponseStoreServiceBindingConfig } from "@vinext/cloudflare/cache/config";

const responseStore = await createWorkersResponseStoreServiceBindingConfig({
  worker: {
    name: "yeupi-cache",
    compatibilityDate: "2026-11-28",
    compatibilityFlags: ["nodejs_compat"],
  },
  bucket: "yeupi-cache-bodies",
});

export const responseStoreServiceBinding = responseStore.serviceBindingWorker;

export default defineConfig({
  worker: defineWorker({
    ...responseStore.applicationWorker,
    name: "yeupi",
    entrypoint: "worker/index.ts",
    compatibilityDate: "2026-11-28",
    compatibilityFlags: ["nodejs_compat"],

    triggers: [
      triggers.scheduled({ schedule: "17 * * * *" }),
    ],

    observability: {
      logs: {
        enabled: true,
        persist: true,
      },
      traces: {
        enabled: false,
        persist: true,
      },
      issues: {
        enabled: false,
      },
    },

    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },

    env: {
      ...responseStore.applicationWorker.env,

      // Bật AI trên toàn hệ thống Pi Market.
      AI_ENABLED: bindings.text("true"),

      // Chỉ sử dụng Google Gemini, không tự động fallback.
      AI_PROVIDER: bindings.text("google"),

      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),

      PRODUCT_IMAGES: bindings.r2({
        name: "yeupi-product-images",
      }),

      YEUPI_DB: bindings.d1({
        name: "yeupi-db",
        id: "691d95b5-f880-4cd9-bf32-7884f684bb1c",
      }),

      YEUPI_REGISTRATION_LIMITER: bindings.rateLimit({
        namespace: "1472083910",
        simple: {
          limit: 5,
          period: 60,
        },
      }),
    },
  }),
});
