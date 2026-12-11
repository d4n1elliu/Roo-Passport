import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Social previews need a full address for their image, so index.html marks where the site's own address goes.
 * Without VITE_SITE_URL the address is left relative, which works in a browser but not in most link previews.
 */
const siteUrl = (url: string): Plugin => ({
  name: 'site-url',
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url.replace(/\/+$/, '')),
});

export default defineConfig(({ mode }) => {
  const env: Partial<Record<string, string>> = loadEnv(mode, process.cwd());
  return {
    plugins: [react(), tailwindcss(), siteUrl(env.VITE_SITE_URL ?? '')],
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      // Node's fetch needs a full URL, and the mock stays off because tests use the MSW server directly.
      env: { VITE_API_BASE_URL: 'http://localhost/api', VITE_API_MOCK: 'false' },
    },
  };
});
