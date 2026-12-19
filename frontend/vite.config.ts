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
  transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', url),
});

// The pages a search engine should list. The rest need a sign-in, or carry a person's details in their address.
const PUBLIC_PAGES = ['/', '/terms', '/privacy', '/accessibility'];

const ROBOTS = `User-agent: *
Allow: /
# A certificate link carries the volunteer's details in the address itself, so it stays out of search results.
Disallow: /certificates/
Disallow: /api/
`;

/**
 * Writes robots.txt, and sitemap.xml when the site's address is known. A sitemap must give full addresses, so a
 * build without VITE_SITE_URL has none.
 */
const searchFiles = (url: string): Plugin => ({
  name: 'search-files',
  generateBundle() {
    const sitemap = url === '' ? '' : `\nSitemap: ${url}/sitemap.xml\n`;
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: ROBOTS + sitemap });
    if (url === '') return;
    const pages = PUBLIC_PAGES.map((page) => `  <url><loc>${url}${page}</loc></url>`).join('\n');
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages}\n</urlset>\n`,
    });
  },
});

const TEST_TIMEOUT_MS = 20_000;

export default defineConfig(({ mode }) => {
  const env: Partial<Record<string, string>> = loadEnv(mode, process.cwd());
  const site = (env.VITE_SITE_URL ?? '').replace(/\/+$/, '');
  return {
    plugins: [react(), tailwindcss(), siteUrl(site), searchFiles(site)],
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      // Long enough for several waits of the length set in the setup file, so a slow test reports what it was
      // waiting for and not only that it ran out of time.
      testTimeout: TEST_TIMEOUT_MS,
      // Node's fetch needs a full URL. The tests' mock answers requests to it.
      env: { VITE_API_BASE_URL: 'http://localhost/api' },
    },
  };
});
