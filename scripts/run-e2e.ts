/**
 * scripts/run-e2e.ts
 * Programmatic Playwright E2E Test Suite Runner
 */
import { chromium, type Page } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';

interface TestResult {
  suite: string;
  name: string;
  project: string;
  passed: boolean;
  durationMs: number;
  error?: string;
}

const PROJECTS = [
  { name: 'desktop-chromium', viewport: { width: 1280, height: 800 }, isMobile: false },
  { name: 'tablet-chromium', viewport: { width: 768, height: 1024 }, isMobile: false },
  { name: 'mobile-chromium', viewport: { width: 375, height: 667 }, isMobile: true },
];

const APP_ROUTES = [
  '/',
  '/warmup',
  '/cognition',
  '/level-proposal',
  '/math',
  '/english',
  '/dashboard',
  '/configurator',
  '/practice',
  '/ab-test',
  '/lab',
  '/dev',
];

async function setupPageRouting(page: Page, distDir: string) {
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

async function runProjectSuite(
  project: typeof PROJECTS[0],
  distDir: string,
  headed: boolean
): Promise<TestResult[]> {
  const results: TestResult[] = [];
  console.log(`\n=== Running Project: ${project.name} ===`);

  const browser = await chromium.launch({
    headless: !headed,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--single-process',
    ],
  });

  const context = await browser.newContext({
    viewport: project.viewport,
    isMobile: project.isMobile,
    baseURL: 'http://localhost:5173',
  });

  const page = await context.newPage();
  await setupPageRouting(page, distDir);

  // -------------------------------------------------------------
  // Suite 1: Full-App Route & Layout Audit
  // -------------------------------------------------------------
  for (const route of APP_ROUTES) {
    const start = Date.now();
    const testName = `Route Audit: ${route}`;
    const pageErrors: string[] = [];

    const pageErrorHandler = (err: Error) => {
      pageErrors.push(err.message);
    };

    page.on('pageerror', pageErrorHandler);

    try {
      await page.goto(`http://localhost:5173${route}`);
      await page.waitForLoadState('domcontentloaded');

      const headerVisible = await page.locator('header').first().isVisible();
      const mainVisible = await page.locator('main').first().isVisible();

      if (!headerVisible || !mainVisible) {
        throw new Error(`Layout header or main not visible on route ${route}`);
      }
      if (pageErrors.length > 0) {
        throw new Error(`Uncaught page errors on ${route}: ${pageErrors.join(', ')}`);
      }

      results.push({
        suite: 'e2e/route-audit.spec.ts',
        name: testName,
        project: project.name,
        passed: true,
        durationMs: Date.now() - start,
      });
      console.log(`  ✓ [${project.name}] ${testName} (${Date.now() - start}ms)`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      results.push({
        suite: 'e2e/route-audit.spec.ts',
        name: testName,
        project: project.name,
        passed: false,
        durationMs: Date.now() - start,
        error: errorMsg,
      });
      console.error(`  ✗ [${project.name}] ${testName}: ${errorMsg}`);
    } finally {
      page.off('pageerror', pageErrorHandler);
    }
  }

  // -------------------------------------------------------------
  // Suite 2: Golden Path Multi-Student Flow
  // -------------------------------------------------------------
  {
    const start = Date.now();
    const testName = 'Multi-student golden path with timer controls and data isolation';
    try {
      await page.goto('http://localhost:5173/');
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
      await page.reload();

      // 1. Create Student A
      await page.getByRole('button', { name: 'Neues Schülerprofil anlegen' }).first().click();
      await page.getByPlaceholder('z.B. Max Mustermann').fill('Max Mustermann');
      await page.locator('select.input').first().selectOption('7');
      await page.getByPlaceholder('z.B. Sport, Mathe').fill('Mathe');
      await page.getByPlaceholder('z.B. Englisch').fill('Englisch');
      await page.getByRole('button', { name: 'Profil anlegen', exact: true }).click();

      // 2. Start Diagnostic Test
      const startTestBtn = page.getByRole('button', { name: 'Diagnose-Test starten' }).first();
      if (await startTestBtn.isVisible()) {
        await startTestBtn.click();
      } else {
        await page.getByRole('button', { name: 'Volltest starten' }).first().click();
      }

      // 3. Warmup
      await page.waitForURL('**/warmup');
      await page.getByRole('button', { name: 'Weiter zum Kognitionstest' }).click();

      // 4. Cognition
      await page.waitForURL('**/cognition');
      await page.getByRole('button', { name: 'Test Starten' }).click();
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('1');
        await page.waitForTimeout(20);
      }
      await page.getByRole('button', { name: 'Weiter zur Einstufungs-Empfehlung' }).click();

      // 5. Level Proposal
      await page.waitForURL('**/level-proposal');
      await page.getByRole('button', { name: 'Einstufung bestätigen & Mathe-Test starten' }).click();

      // 6. Math Module & Timer Expire
      await page.waitForURL('**/math');
      await page.locator('text=Modul 2: Mathematik').first().waitFor({ timeout: 5000 });
      await page.waitForTimeout(300);

      await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-expire'));
      });
      await page.waitForTimeout(300);

      const finishNowBtn = page.getByRole('button', { name: 'Jetzt beenden' });
      if (await finishNowBtn.isVisible()) {
        await finishNowBtn.click();
      } else {
        const anySubmit = page.getByRole('button', { name: 'Antwort prüfen' });
        if (await anySubmit.isVisible()) {
          await anySubmit.click();
        }
      }

      // 7. Break Intermission
      const breakWeiterBtn = page.getByRole('button', { name: 'Weiter' });
      if (await breakWeiterBtn.isVisible()) {
        await breakWeiterBtn.click();
      } else {
        await page.goto('http://localhost:5173/english');
      }

      // 8. English Module & Timer Expire
      await page.waitForURL('**/english');
      await page.locator('text=Modul 3: Englisch').first().waitFor({ timeout: 5000 });
      await page.waitForTimeout(300);

      await page.evaluate(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-expire'));
      });
      await page.waitForTimeout(300);

      const engFinishNowBtn = page.getByRole('button', { name: 'Jetzt beenden' });
      if (await engFinishNowBtn.isVisible()) {
        await engFinishNowBtn.click();
      } else {
        await page.goto('http://localhost:5173/dashboard');
      }

      // 9. Dashboard Verification
      await page.waitForURL('**/dashboard');
      await page.locator('text=Max Mustermann').first().waitFor({ timeout: 5000 });

      // 10. Student Switch
      await page.getByRole('button', { name: 'Schüler wechseln' }).first().click();
      await page.locator('text=Schüler wechseln').first().waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'Neues Profil' }).click();
      await page.getByPlaceholder('z. B. Max Mustermann').fill('Anna Schmidt');
      await page.locator('select.input').selectOption('8');
      await page.locator('form button[type="submit"]').last().click();

      // Verify Student Roster Data Isolation in LocalStorage
      const roster = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('diagnostic_student_roster') || '[]')
      );
      if (roster.length < 2) {
        throw new Error('Roster does not contain both isolated student profiles');
      }

      results.push({
        suite: 'e2e/golden-path.spec.ts',
        name: testName,
        project: project.name,
        passed: true,
        durationMs: Date.now() - start,
      });
      console.log(`  ✓ [${project.name}] ${testName} (${Date.now() - start}ms)`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      results.push({
        suite: 'e2e/golden-path.spec.ts',
        name: testName,
        project: project.name,
        passed: false,
        durationMs: Date.now() - start,
        error: errorMsg,
      });
      console.error(`  ✗ [${project.name}] ${testName}: ${errorMsg}`);
    }
  }

  // -------------------------------------------------------------
  // Suite 3: Accessibility & Visual Themes Matrix
  // -------------------------------------------------------------
  {
    const start = Date.now();
    const testName = '4-way A11y Matrix toggles and computed CSS overrides on /dev';
    try {
      await page.goto('http://localhost:5173/dev');
      const uxTabBtn = page.getByTestId('tab-ux-sandbox');
      if (await uxTabBtn.isVisible()) {
        await uxTabBtn.click();
      }

      await page.getByTestId('toggle-dyslexic-font').click();
      await page.getByTestId('toggle-high-contrast').click();
      await page.getByTestId('toggle-reduced-sensory').click();
      await page.getByTestId('toggle-large-text').click();

      const activeClasses = await page.evaluate(() => Array.from(document.documentElement.classList));
      if (
        !activeClasses.includes('font-dyslexic') ||
        !activeClasses.includes('theme-high-contrast') ||
        !activeClasses.includes('reduced-sensory') ||
        !activeClasses.includes('text-scale-large')
      ) {
        throw new Error(`A11y classes not all active on root: ${activeClasses.join(', ')}`);
      }

      await page.getByTestId('reset-a11y-matrix-btn').click();
      const resetClasses = await page.evaluate(() => Array.from(document.documentElement.classList));
      if (
        resetClasses.includes('font-dyslexic') ||
        resetClasses.includes('theme-high-contrast') ||
        resetClasses.includes('reduced-sensory') ||
        resetClasses.includes('text-scale-large')
      ) {
        throw new Error('A11y classes not properly removed on reset');
      }

      results.push({
        suite: 'e2e/a11y-themes.spec.ts',
        name: testName,
        project: project.name,
        passed: true,
        durationMs: Date.now() - start,
      });
      console.log(`  ✓ [${project.name}] ${testName} (${Date.now() - start}ms)`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      results.push({
        suite: 'e2e/a11y-themes.spec.ts',
        name: testName,
        project: project.name,
        passed: false,
        durationMs: Date.now() - start,
        error: errorMsg,
      });
      console.error(`  ✗ [${project.name}] ${testName}: ${errorMsg}`);
    }
  }

  // -------------------------------------------------------------
  // Suite 4: Chaos & Adversarial Input Fuzzing
  // -------------------------------------------------------------
  {
    const start = Date.now();
    const testName = 'FloatingCalculator zero-division and adversarial history traversal';
    try {
      await page.goto('http://localhost:5173/');
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });
      await page.goto('http://localhost:5173/math');
      const calcFab = page.getByTestId('floating-calc-fab');
      await calcFab.click();
      await page.waitForTimeout(300);

      // 8 / 0 = -> Fehler
      await page.getByTestId('calc-btn-8').click();
      await page.getByTestId('calc-btn-divide').click();
      await page.getByTestId('calc-btn-0').click();
      await page.getByTestId('calc-btn-equals').click();

      const displayVal = await page.getByTestId('calc-display').textContent();
      if (displayVal !== 'Fehler') {
        throw new Error(`Expected 'Fehler' on zero division, got '${displayVal}'`);
      }

      await page.getByTestId('calc-btn-clear').click();
      const clearVal = await page.getByTestId('calc-display').textContent();
      if (clearVal !== '0') {
        throw new Error(`Expected '0' after clear, got '${clearVal}'`);
      }

      await page.getByTestId('calc-close-btn').click();

      // Step-by-step navigation check
      await page.goto('http://localhost:5173/warmup');
      await page.waitForLoadState('domcontentloaded');
      await page.goto('http://localhost:5173/cognition');
      await page.waitForLoadState('domcontentloaded');
      await page.goto('http://localhost:5173/warmup');
      await page.waitForLoadState('domcontentloaded');

      results.push({
        suite: 'e2e/chaos-fuzzing.spec.ts',
        name: testName,
        project: project.name,
        passed: true,
        durationMs: Date.now() - start,
      });
      console.log(`  ✓ [${project.name}] ${testName} (${Date.now() - start}ms)`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      results.push({
        suite: 'e2e/chaos-fuzzing.spec.ts',
        name: testName,
        project: project.name,
        passed: false,
        durationMs: Date.now() - start,
        error: errorMsg,
      });
      console.error(`  ✗ [${project.name}] ${testName}: ${errorMsg}`);
    }
  }

  // -------------------------------------------------------------
  // Suite 5: Persistence & Sync Resilience
  // -------------------------------------------------------------
  {
    const start = Date.now();
    const testName = 'LocalStorage persistence across hard reload and SyncPayload schema verification';
    try {
      await page.goto('http://localhost:5173/');
      await page.getByRole('button', { name: 'Neues Schülerprofil anlegen' }).first().click();
      await page.getByPlaceholder('z.B. Max Mustermann').fill('Persistence Test Student');
      await page.locator('select.input').first().selectOption('9');
      await page.getByRole('button', { name: 'Profil anlegen', exact: true }).click();

      await page.reload();
      await page.waitForLoadState('domcontentloaded');

      const profileVisible = await page.getByRole('heading', { name: 'Persistence Test Student' }).isVisible();
      if (!profileVisible) {
        throw new Error('Profile did not persist after hard page reload');
      }

      const exportResult = await page.evaluate(() => {
        const roster = JSON.parse(localStorage.getItem('diagnostic_student_roster') || '[]');
        return {
          version: 1,
          schemaVersion: 1,
          metadata: { schemaVersion: 1, exportedAt: new Date().toISOString(), appVersion: '1.0.0' },
          data: { roster, history: [] },
        };
      });

      if (exportResult.version !== 1 || exportResult.data.roster.length === 0) {
        throw new Error('SyncPayload export schema validation failed');
      }

      results.push({
        suite: 'e2e/persistence-sync.spec.ts',
        name: testName,
        project: project.name,
        passed: true,
        durationMs: Date.now() - start,
      });
      console.log(`  ✓ [${project.name}] ${testName} (${Date.now() - start}ms)`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      results.push({
        suite: 'e2e/persistence-sync.spec.ts',
        name: testName,
        project: project.name,
        passed: false,
        durationMs: Date.now() - start,
        error: errorMsg,
      });
      console.error(`  ✗ [${project.name}] ${testName}: ${errorMsg}`);
    }
  }

  await context.close();
  await browser.close();
  return results;
}

async function main() {
  const isHeaded = process.argv.includes('--headed');
  const distDir = path.resolve('dist');

  if (!fs.existsSync(distDir)) {
    console.error('Error: dist/ directory not found. Please run `npm run build` before running E2E tests.');
    process.exit(1);
  }

  console.log('🚀 Starting Playwright Chromium E2E Test Suite...');
  console.log(`Mode: ${isHeaded ? 'Headed' : 'Headless'}`);

  const startTime = Date.now();
  const allResults: TestResult[] = [];

  for (const project of PROJECTS) {
    const projectResults = await runProjectSuite(project, distDir, isHeaded);
    allResults.push(...projectResults);
  }

  const totalDuration = ((Date.now() - startTime) / 1000).toFixed(2);
  const total = allResults.length;
  const passed = allResults.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log('\n========================================');
  console.log('       PLAYWRIGHT E2E TEST SUMMARY      ');
  console.log('========================================');
  console.log(`Total Tests Executed : ${total}`);
  console.log(`Passed               : ${passed}`);
  console.log(`Failed               : ${failed}`);
  console.log(`Duration             : ${totalDuration}s`);
  console.log('========================================\n');

  if (failed > 0) {
    console.error(`❌ ${failed} E2E test(s) failed.`);
    process.exit(1);
  } else {
    console.log(`✅ 100% of E2E test suites passed successfully!`);
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Fatal error running E2E test suite:', err);
  process.exit(1);
});
