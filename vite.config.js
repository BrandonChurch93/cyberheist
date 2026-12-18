// File: vite.config.js
import { defineConfig } from "vite";
import legacy from "@vitejs/plugin-legacy";
import { resolve } from "path";

export default defineConfig({
  plugins: [
    legacy({
      targets: ["defaults", "not IE 11"],
    }),
  ],

  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        game: resolve(__dirname, "game.html"),
      },
    },
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    chunkSizeWarningLimit: 1500,
    assetsInlineLimit: 4096,
  },

  server: {
    port: 3000,
    open: true,
    host: true,
  },

  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
      "@config": resolve(__dirname, "./src/config"),
      "@core": resolve(__dirname, "./src/core"),
      "@managers": resolve(__dirname, "./src/managers"),
      "@entities": resolve(__dirname, "./src/entities"),
      "@systems": resolve(__dirname, "./src/systems"),
      "@levels": resolve(__dirname, "./src/levels"),
      "@ui": resolve(__dirname, "./src/ui"),
      "@utils": resolve(__dirname, "./src/utils"),
      "@data": resolve(__dirname, "./data"),
      "@styles": resolve(__dirname, "./styles"),
    },
  },

  optimizeDeps: {
    include: ["three", "tone", "howler", "gsap"], // removed 'firebase' temporarily
  },
});
