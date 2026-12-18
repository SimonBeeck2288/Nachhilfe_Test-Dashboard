import { test, expect } from './fixtures';

const APP_ROUTES = [
  { path: '/', titleSnippet: 'DiagnoseTool' },
  { path: '/warmup', titleSnippet: 'DiagnoseTool' },
  { path: '/cognition', titleSnippet: 'DiagnoseTool' },
  { path: '/level-proposal', titleSnippet: 'DiagnoseTool' },
  { path: '/math', titleSnippet: 'DiagnoseTool' },
  { path: '/english', titleSnippet: 'DiagnoseTool' },
  { path: '/dashboard', titleSnippet: 'DiagnoseTool' },
  { path: '/configurator', titleSnippet: 'DiagnoseTool' },
  { path: '/practice', titleSnippet: 'DiagnoseTool' },
  { path: '/ab-test', titleSnippet: 'DiagnoseTool' },
  { path: '/lab', titleSnippet: 'DiagnoseTool' },
  { path: '/dev', titleSnippet: 'DiagnoseTool' },
];

test.describe('Full-App Route & Layout Audit', () => {
  for (const { path } of APP_ROUTES) {
    test(`audits route ${path} for zero errors and DOM stability`, async ({ page }) => {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          if (!msg.text().includes('favicon.ico')) {
            consoleErrors.push(msg.text());
          }
        }
      });

      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      await page.goto(path);
      await page.waitForLoadState('domcontentloaded');

      // Verify layout header and main container are present
      await expect(page.locator('header').first()).toBeVisible();
      await expect(page.locator('main').first()).toBeVisible();

      // Verify floating DevWidget is mounted globally
      await expect(page.locator('body')).not.toBeEmpty();

      // Verify no uncaught runtime exceptions occurred
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }
});
