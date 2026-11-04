import { defineConfig } from 'vitest/config';

// Unit tests run in jsdom so modules that use localStorage and window.location work as in the browser.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
});
