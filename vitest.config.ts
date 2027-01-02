import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(__dirname, './src') },
      { find: /^mathlive\/fonts\.css$/, replacement: path.resolve(__dirname, './tests/mocks/mathlive.ts') },
      { find: /^mathlive$/, replacement: path.resolve(__dirname, './tests/mocks/mathlive.ts') },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setup.ts',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
