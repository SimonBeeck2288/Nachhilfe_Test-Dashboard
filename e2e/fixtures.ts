import { test as base, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Custom Playwright test fixture with automatic route fallback
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const distDir = path.resolve('dist');
    if (fs.existsSync(distDir)) {
      await page.route('**/*', async (route) => {
        const urlStr = route.request().url();
        if (urlStr.startsWith('http://localhost') || urlStr.startsWith('http://127.0.0.1')) {
          const url = new URL(urlStr);
          let pathname = url.pathname;
          if (pathname === '/' || !pathname.includes('.')) {
            pathname = '/index.html';
          }
          const filePath = path.join(distDir, pathname);
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            const ext = path.extname(filePath);
            const mimeTypes: Record<string, string> = {
              '.html': 'text/html',
              '.js': 'application/javascript',
              '.css': 'text/css',
              '.json': 'application/json',
              '.svg': 'image/svg+xml',
              '.png': 'image/png',
            };
            const contentType = mimeTypes[ext] || 'application/octet-stream';
            const body = fs.readFileSync(filePath);
            await route.fulfill({ status: 200, contentType, body });
            return;
          }
          const indexPath = path.join(distDir, 'index.html');
          if (fs.existsSync(indexPath)) {
            const body = fs.readFileSync(indexPath);
            await route.fulfill({ status: 200, contentType: 'text/html', body });
            return;
          }
        }
        await route.continue();
      });
    }

    await provide(page);
  },
});

export { expect };
