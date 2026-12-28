import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "emira-public-website",
    compatibilityDate: "2026-12-27",
    workersDev: false,
    triggers: [
      triggers.fetch({ pattern: "zyltoai.dev/Emira-public*", zone: "zyltoai.dev" }),
      triggers.fetch({ pattern: "www.zyltoai.dev/Emira-public*", zone: "zyltoai.dev" }),
      triggers.fetch({ pattern: "zyltoai.dev/Emira-Public*", zone: "zyltoai.dev" }),
      triggers.fetch({ pattern: "www.zyltoai.dev/Emira-Public*", zone: "zyltoai.dev" }),
      triggers.fetch({ pattern: "zyltoai.dev/emira-public*", zone: "zyltoai.dev" }),
      triggers.fetch({ pattern: "www.zyltoai.dev/emira-public*", zone: "zyltoai.dev" }),
    ],
    assets: {
      notFoundHandling: "404-page",
    },
  },
});
