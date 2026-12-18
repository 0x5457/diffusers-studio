import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootDir = fileURLToPath(new URL(".", import.meta.url));

/**
 * GitHub Pages has no SPA rewrite rules. Serving a copy of index.html as 404.html lets deep links
 * like /diffusers-studio/studio/video or /diffusers-studio/storage boot the router correctly.
 */
function spaFallback(): Plugin {
  return {
    name: "diffusers-studio:spa-fallback",
    apply: "build",
    closeBundle() {
      const index = resolve(rootDir, "dist/index.html");
      if (existsSync(index)) copyFileSync(index, resolve(rootDir, "dist/404.html"));
    },
  };
}

// GitHub Pages project sites are served from /<repo>/. Override with VITE_BASE="/" for a custom domain.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/diffusers-studio/",
  plugins: [react(), tailwindcss(), spaFallback()],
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
