import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Node's fetch needs a full URL, and the mock stays off because tests use the MSW server directly.
    env: { VITE_API_BASE_URL: 'http://localhost/api', VITE_API_MOCK: 'false' },
  },
});
