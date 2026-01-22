import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    port: 5173,
    open: true,
    host: true,
  },
  build: {
    target: "es2020",
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          "game-engine": ["./src/engine/game-engine.ts"],
          "ui-components": ["./src/ui/ui-manager.ts"],
          "cards-module": ["./src/modules/cards/card-system.ts"],
        },
      },
    },
  },
  resolve: {
    extensions: [".js", ".ts", ".jsx", ".tsx", ".json"],
  },
  // USUŃ: test: { ... }
});
