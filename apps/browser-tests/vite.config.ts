import { defineConfig, defaultClientConditions } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  resolve: { conditions: ["utsuri-source", ...defaultClientConditions] },
  plugins: [react()],
  build: {
    cssTarget: ["chrome120", "firefox120", "safari16.4"],
    rollupOptions: { input: ["index.html", "charts.html", "embedded.html"] },
  },
  server: {
    host: "127.0.0.1",
    port: 4173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
