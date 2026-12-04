import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Runs before each test file, so env vars are set before env.ts is imported.
    setupFiles: ['./test/e2e-setup.ts'],
    // Neon can be slow to wake up, and scrypt is slow on purpose.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
