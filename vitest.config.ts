import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // examples/backend is a separate workspace package with its own
    // Docker-dependent integration suite; it must not run as part of the
    // library's own (fast, DB-free) unit test suite.
    exclude: ['**/node_modules/**', 'example/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
    },
  },
});
