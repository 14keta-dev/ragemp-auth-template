import path from "path";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {
    const isProd = mode === "production";

    return {
        define: {
            // Replaced at build time. Production builds always get false.
            __IS_DEV__: JSON.stringify(!isProd),
        },
        build: {
            lib: {
                entry: path.resolve(__dirname, "src/index.ts"),
                formats: ["cjs"],
                fileName: () => "index.js",
            },
            outDir: path.resolve(__dirname, "../client_packages"),
            emptyOutDir: false,
            sourcemap: false,
            minify: isProd ? "esbuild" : false,
            target: "es2015",
        },
        resolve: {
            alias: [
                { find: /^@\/shared$/, replacement: path.resolve(__dirname, "../_shared/index.ts") },
                { find: /^@\/shared\//, replacement: path.resolve(__dirname, "../_shared") + "/" },
                { find: /^@\//, replacement: path.resolve(__dirname, "src") + "/" },
            ],
        },
    };
});