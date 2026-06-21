import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

// Vitest gets its own config (rather than reusing vite.config.js) so the
// @base44/vite-plugin build-time codegen/analytics never runs during tests.
// The @ alias mirrors the one declared in jsconfig.json / components.json.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    css: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: [
        'node_modules/',
        'src/test/',
        'src/components/ui/**',
        '**/*.config.js',
      ],
    },
  },
});
