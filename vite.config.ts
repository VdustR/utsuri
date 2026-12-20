import { defineConfig } from "vite-plus";
export default defineConfig({
  fmt: {
    printWidth: 110,
    ignorePatterns: [
      "AGENTS.md",
      "**/*.md",
      "**/*.astro",
      "**/*.css",
      "**/*.html",
      "packages/utsuri/src/icons/registry.ts",
      "**/.pages/**",
      "**/.astro/**",
      "**/dist/**",
      "**/.utsuri-snapshots/**",
    ],
  },
  lint: { ignorePatterns: ["**/.pages/**", "**/.astro/**", "**/dist/**"] },
});
