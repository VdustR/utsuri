import { defineConfig } from "astro/config";
import site from "../astro.config.mjs";

export default defineConfig({
  ...site,
  srcDir: "./tests",
  outDir: "./tests/dist",
  redirects: {},
  build: { assets: "_fixtures" },
});
