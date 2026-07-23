import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // The default glob only matches *.spec.ts, which excludes the
    // conventional Nest *.e2e-spec.ts naming used here.
    include: ['test/**/*.{spec,e2e-spec}.ts'],
  },
});
