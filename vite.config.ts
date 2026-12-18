import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// GitHub Pages project sites are served from /<repo>/. Override with VITE_BASE="/" for a custom domain.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/diffusers-studio/",
  plugins: [react(), tailwindcss()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@huggingface/")) return "diffusers-engine";
          if (id.includes("node_modules/react") || id.includes("node_modules/scheduler")) return "react-vendor";
          return undefined;
        },
      },
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
