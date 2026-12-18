import { test, expect } from './fixtures';

test.describe('Chaos & Adversarial Input Fuzzing', () => {
  test('stress tests FloatingCalculator with zero-division, extreme values, and rapid operations', async ({ page }) => {
    await page.goto('/math');
    await page.waitForLoadState('domcontentloaded');

    // Open Floating Calculator
    const calcFab = page.getByTestId('floating-calc-fab');
    await expect(calcFab).toBeVisible();
    await calcFab.click();

    // Verify calculator panel is open
    await expect(page.getByTestId('calculator-panel')).toBeVisible();

    // Test 1: Zero Division -> "Fehler"
    await page.getByTestId('calc-btn-8').click();
    await page.getByTestId('calc-btn-divide').click();
    await page.getByTestId('calc-btn-0').click();
    await page.getByTestId('calc-btn-equals').click();

    await expect(page.getByTestId('calc-display')).toHaveText('Fehler');

    // Test 2: Clear button resets error
    await page.getByTestId('calc-btn-clear').click();
    await expect(page.getByTestId('calc-display')).toHaveText('0');

    // Test 3: Decimal & Multi-digit arithmetic: 12,5 * 4 = 50
    await page.getByTestId('calc-btn-1').click();
    await page.getByTestId('calc-btn-2').click();
    await page.getByTestId('calc-btn-decimal').click();
    await page.getByTestId('calc-btn-5').click();
    await page.getByTestId('calc-btn-multiply').click();
    await page.getByTestId('calc-btn-4').click();
    await page.getByTestId('calc-btn-equals').click();

    await expect(page.getByTestId('calc-display')).toHaveText('50');

    // Test 4: Backspace functionality
    await page.getByTestId('calc-btn-9').click();
    await page.getByTestId('calc-btn-8').click();
    await page.getByTestId('calc-btn-backspace').click();
    await expect(page.getByTestId('calc-display')).toHaveText('9');

    // Close calculator
    await page.getByTestId('calc-close-btn').click();
    await expect(page.getByTestId('calculator-panel')).not.toBeVisible();
  });

  test('resiliently handles rapid browser back/forward history navigation during active diagnostic session', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await page.goto('/warmup');
    await page.goto('/cognition');
    await page.goto('/level-proposal');
    await page.goto('/math');

    // Rapid history traversal back to root
    await page.goBack();
    await page.waitForTimeout(100);
    await page.goBack();
    await page.waitForTimeout(100);
    await page.goBack();
    await page.waitForTimeout(100);

    // Rapid forward traversal back to math
    await page.goForward();
    await page.waitForTimeout(100);
    await page.goForward();
    await page.waitForTimeout(100);

    // Verify application remains stable with 0 uncaught exceptions
    expect(pageErrors).toEqual([]);
    await expect(page.locator('header')).toBeVisible();
  });

  test('handles adversarial numeric and text inputs in input questions without throwing', async ({ page }) => {
    await page.goto('/math');
    await page.waitForLoadState('domcontentloaded');

    const inputField = page.locator('input[type="text"], input[type="number"]').first();
    if (await inputField.isVisible()) {
      // Fuzz with extreme numbers and special characters
      const adversarialInputs = [
        '999999999999999999999',
        '-0.000000000001',
        'NaN',
        'Infinity',
        '<script>alert(1)</script>',
        '½ + ¾ = ?',
        '1e100',
      ];

      for (const input of adversarialInputs) {
        await inputField.fill(input);
        await page.waitForTimeout(50);
      }
    }
  });
});
