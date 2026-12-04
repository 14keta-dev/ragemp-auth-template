import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { defineConfig } from "vite";

const SHARED_DIR = path.resolve(__dirname, "../_shared"); // <- adjust if shared lives elsewhere

export default defineConfig(({ mode }) => ({
  define: {
    "process.env.NODE_ENV": JSON.stringify(mode === "production" ? "production" : "development"),
  },
  plugins: [react(), tailwindcss()],
  css: {
    transformer: "lightningcss",
    lightningcss: {
      targets: { chrome: 103 << 16 },
    },
  },
  server: {
    // dev server may read files outside the project root (shared)
    fs: { allow: [__dirname, SHARED_DIR] },
  },
  build: {
    outDir: path.resolve(__dirname, "../client_packages/cef"),
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": SHARED_DIR, // resolves to SHARED_DIR/index.ts
    },
  },
  
}));