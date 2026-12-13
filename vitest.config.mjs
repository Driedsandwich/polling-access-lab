import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  test: {
    include: mode === 'iga'
      ? ['packages/transit-core/test/integration/**/*.test.ts']
      : ['packages/transit-core/test/unit/**/*.test.ts', 'test/**/*.test.mjs'],
    testTimeout: 15000
  }
}));
