
import { bindings, defineConfig, defineWorker } from "cf/config";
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
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-28",
    compatibilityFlags: ["nodejs_compat"],

    observability: {
      logs: {
        enabled: true,
        head_sampling_rate: 1,
        invocation_logs: true,
        persist: true,
      },
      traces: {
        enabled: false,
        head_sampling_rate: 1,
        persist: true,
      },
      issue_detection: {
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
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      YEUPI_DB: bindings.d1({
        name: "yeupi-db",
        id: "691d95b5-f880-4cd9-bf32-7884f684bb1c",
      }),
    },
  }),
});
