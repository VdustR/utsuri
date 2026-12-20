import { defineConfig, defaultClientConditions } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  resolve: { conditions: ["utsuri-source", ...defaultClientConditions] },
  plugins: [react()],
  build: { rollupOptions: { input: ["index.html", "charts.html", "embedded.html"] } },
  server: {
    host: "127.0.0.1",
    port: 4173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
