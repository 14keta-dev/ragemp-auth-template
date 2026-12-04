import path from "path";
import { builtinModules } from "module";
import { defineConfig } from "vite";

const nodeBuiltins = new Set([
    ...builtinModules,
    ...builtinModules.map((m) => `node:${m}`),
]);

export default defineConfig({
    build: {
        lib: {
            entry: path.resolve(__dirname, "src/index.ts"),
            formats: ["cjs"],
            fileName: () => "index.js",
        },
        outDir: path.resolve(__dirname, "../packages/server"),
        emptyOutDir: false,
        sourcemap: true,
        minify: process.env.NODE_ENV === "production" ? "esbuild" : false,
        target: "node14",

        rollupOptions: {
            external: (id) => nodeBuiltins.has(id) || id === "pg-native",
        },
    },

    resolve: {
        alias: [
            { find: /^@\/shared$/, replacement: path.resolve(__dirname, "../_shared/index.ts") },
            { find: /^@\/shared\//, replacement: path.resolve(__dirname, "../_shared") + "/" },
            { find: /^@\//, replacement: path.resolve(__dirname, "src") + "/" },
        ],
        // resolve packages like pg with their Node entry points, not browser ones
        conditions: ["node", "require", "default"],
        mainFields: ["main", "module"],
    },
});