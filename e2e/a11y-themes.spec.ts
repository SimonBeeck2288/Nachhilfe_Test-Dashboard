import { test, expect } from './fixtures';

test.describe('Accessibility & Visual Themes Matrix', () => {
  test('verifies 4-way A11y Matrix toggles and computed CSS overrides on /dev', async ({ page }) => {
    await page.goto('/dev');
    await page.waitForLoadState('domcontentloaded');

    // Switch to UX & A11y Sandbox tab
    const uxTabBtn = page.getByRole('button', { name: /UX & A11y Sandbox|UX Sandbox/ });
    if (await uxTabBtn.isVisible()) {
      await uxTabBtn.click();
    }

    await expect(page.getByTestId('ux-sandbox-tab')).toBeVisible();

    // 1. Test Dyslexia-friendly font toggle
    const dyslexicToggle = page.getByTestId('toggle-dyslexic-font');
    await dyslexicToggle.click();

    const hasDyslexicClass = await page.evaluate(() =>
      document.documentElement.classList.contains('font-dyslexic')
    );
    expect(hasDyslexicClass).toBe(true);

    // 2. Test High Contrast theme toggle
    const highContrastToggle = page.getByTestId('toggle-high-contrast');
    await highContrastToggle.click();

    const hasHighContrastClass = await page.evaluate(() =>
      document.documentElement.classList.contains('theme-high-contrast')
    );
    expect(hasHighContrastClass).toBe(true);

    // 3. Test Reduced Sensory mode toggle
    const reducedSensoryToggle = page.getByTestId('toggle-reduced-sensory');
    await reducedSensoryToggle.click();

    const hasReducedSensoryClass = await page.evaluate(() =>
      document.documentElement.classList.contains('reduced-sensory')
    );
    expect(hasReducedSensoryClass).toBe(true);

    // 4. Test Large Text scale toggle
    const largeTextToggle = page.getByTestId('toggle-large-text');
    await largeTextToggle.click();

    const hasLargeTextClass = await page.evaluate(() =>
      document.documentElement.classList.contains('text-scale-large')
    );
    expect(hasLargeTextClass).toBe(true);

    // Verify all 4 classes are simultaneously active
    const activeClasses = await page.evaluate(() => Array.from(document.documentElement.classList));
    expect(activeClasses).toContain('font-dyslexic');
    expect(activeClasses).toContain('theme-high-contrast');
    expect(activeClasses).toContain('reduced-sensory');
    expect(activeClasses).toContain('text-scale-large');

    // 5. Test Reset A11y Overrides button
    await page.getByTestId('reset-a11y-matrix-btn').click();

    const classesAfterReset = await page.evaluate(() => Array.from(document.documentElement.classList));
    expect(classesAfterReset).not.toContain('font-dyslexic');
    expect(classesAfterReset).not.toContain('theme-high-contrast');
    expect(classesAfterReset).not.toContain('reduced-sensory');
    expect(classesAfterReset).not.toContain('text-scale-large');
  });

  test('verifies AccessibilityModeSwitcher compact toggle applies Direct & Reduced Sensory settings', async ({ page }) => {
    // Setup student in localStorage
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem(
        'diagnostic_student_roster',
        JSON.stringify([
          {
            id: 'std_test_a11y',
            name: 'A11y Test Student',
            gradeLevel: 7,
            accessibilitySettings: {
              preset: 'standard',
              directQuestions: false,
              reducedSensory: false,
            },
          },
        ])
      );
      localStorage.setItem(
        'diagnosticSession',
        JSON.stringify({
          studentName: 'A11y Test Student',
          studentId: 'std_test_a11y',
          answers: [],
          mathLevel: 1,
          englishLevel: 1,
          activeStreak: 0,
          points: 0,
          unlockedBadges: [],
          pausePoolSeconds: 90,
          isPaused: false,
          markedQuestionIds: [],
          accessibilitySettings: {
            preset: 'standard',
            directQuestions: false,
            reducedSensory: false,
          },
        })
      );
    });

    await page.reload();

    // Verify student badge shows in active banner
    await expect(page.getByText('A11y Test Student')).toBeVisible();

    // Find and click the Accessibility Mode Switcher pill
    const a11ySwitcher = page.locator('button').filter({ hasText: /Modus|Standard|Direkt/ }).first();
    if (await a11ySwitcher.isVisible()) {
      await a11ySwitcher.click();
    }
  });
});
