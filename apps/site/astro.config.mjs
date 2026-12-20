import { defineConfig } from "astro/config";
import react from "@astrojs/react";

const pages = process.env.PAGES_SITE && new URL(process.env.PAGES_SITE);
export default defineConfig({
  ...(pages && { site: pages.origin, base: pages.pathname, outDir: ".pages" }),
  vite: { resolve: { conditions: ["utsuri-source", "module", "browser", "development|production"] } },
  integrations: [react()],
});
