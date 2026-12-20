import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      // Importing a widget reaches server-action modules guarded by 'server-only', which throws outside Next.
      'server-only': path.resolve(__dirname, 'tests/helpers/empty-module.ts'),
    },
  },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'], testTimeout: 20000 },
});
