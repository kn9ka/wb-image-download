import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "wb-image-download",
    domains: ["evirma.knyaka.dev"],
    workersDev: true,
    entrypoint: "./src/app/worker.ts",
    compatibilityDate: "2026-12-14",
    compatibilityFlags: ["fetch_redirect_error"],
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    observability: {
      enabled: true,
      traces: { enabled: true, headSamplingRate: 0.01 },
    },
  },
});
