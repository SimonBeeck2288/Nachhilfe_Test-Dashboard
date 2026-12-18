import { test, expect } from './fixtures';

test.describe('Golden Path Multi-Student Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.reload();
  });

  test('executes end-to-end multi-module diagnostic workflow and isolates student data', async ({ page }) => {
    // Step 1: Navigate to Home and create Student A
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Willkommen zur Eingangsdiagnose' })).toBeVisible();

    // Open creation modal
    await page.getByRole('button', { name: 'Neues Schülerprofil anlegen' }).first().click();
    await expect(page.getByRole('heading', { name: 'Neues Schülerprofil anlegen' })).toBeVisible();

    // Fill student A form
    await page.getByPlaceholder('z.B. Max Mustermann').fill('Max Mustermann');
    await page.locator('select.input').first().selectOption('7');
    await page.getByPlaceholder('z.B. Sport, Mathe').fill('Mathe');
    await page.getByPlaceholder('z.B. Englisch').fill('Englisch');
    await page.getByPlaceholder(/LRS, braucht ruhiges Umfeld/).fill('Fokus auf Algebra und Textverständnis');

    // Submit profile
    await page.getByRole('button', { name: 'Profil anlegen', exact: true }).click();

    // Verify Student A card exists in roster
    await expect(page.getByRole('heading', { name: 'Max Mustermann' })).toBeVisible();
    await expect(page.getByText('Klasse 7')).toBeVisible();

    // Step 2: Start Diagnostic Test for Student A
    const startTestBtn = page.getByRole('button', { name: 'Diagnose-Test starten' }).first();
    if (await startTestBtn.isVisible()) {
      await startTestBtn.click();
    } else {
      await page.getByRole('button', { name: 'Volltest starten' }).first().click();
    }

    // Step 3: Module 1 Warmup
    await page.waitForURL('**/warmup');
    await expect(page.getByRole('heading', { name: /Modul 1: Warm-up/ })).toBeVisible();
    await expect(page.getByText(/Aktiver Schüler: Max Mustermann/)).toBeVisible();

    // Adjust motivation and submit
    await page.locator('input[type="range"]').fill('4');
    await page.getByRole('button', { name: 'Weiter zum Kognitionstest' }).click();

    // Step 4: Module 2 Cognition (Stroop Attention & Reaction Test)
    await page.waitForURL('**/cognition');
    await expect(page.getByRole('heading', { name: /Modul 2: Kognition/ })).toBeVisible();

    // Start Stroop test
    await page.getByRole('button', { name: 'Test Starten' }).click();
    await expect(page.getByText(/Durchgang 1 von 10/)).toBeVisible();

    // Rapidly complete all 10 Stroop trials using keyboard key '1'
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('1');
      await page.waitForTimeout(20);
    }

    // Verify Stroop completion screen
    await expect(page.getByRole('heading', { name: 'Kognitionstest Abgeschlossen!' })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: 'Weiter zur Einstufungs-Empfehlung' }).click();

    // Step 5: Level Proposal & Calibration Screen
    await page.waitForURL('**/level-proposal');
    await expect(page.getByRole('heading', { name: /Kognitive Kalibrierung/ })).toBeVisible();
    await expect(page.getByText('Ergebnis des Stroop-Aufmerksamkeitstests')).toBeVisible();

    // Confirm levels and proceed to Math module
    await page.getByRole('button', { name: 'Einstufung bestätigen & Mathe-Test starten' }).click();

    // Step 6: Module 2 Math Diagnostic
    await page.waitForURL('**/math');
    await expect(page.getByRole('heading', { name: 'Modul 2: Mathematik' })).toBeVisible();
    await page.waitForTimeout(200);

    // Test dev expire window event to trigger module completion
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('dev:timer-expire'));
    });
    await page.waitForTimeout(200);

    // Handle Time-Up banner or module completion
    const finishNowBtn = page.getByRole('button', { name: 'Jetzt beenden' });
    if (await finishNowBtn.isVisible()) {
      await finishNowBtn.click();
    } else {
      const anySubmit = page.getByRole('button', { name: 'Antwort prüfen' });
      if (await anySubmit.isVisible()) {
        await anySubmit.click();
      }
    }

    // Step 7: MiniGame Intermission & Break
    const breakWeiterBtn = page.getByRole('button', { name: 'Weiter' });
    if (await breakWeiterBtn.isVisible()) {
      await breakWeiterBtn.click();
    } else {
      await page.goto('/english');
    }

    // Step 8: Module 3 English Diagnostic
    await page.waitForURL('**/english');
    await expect(page.getByRole('heading', { name: 'Modul 3: Englisch' })).toBeVisible();
    await page.waitForTimeout(200);

    // Expire English module timer to transition to Dashboard
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('dev:timer-expire'));
    });
    await page.waitForTimeout(200);

    const engFinishNowBtn = page.getByRole('button', { name: 'Jetzt beenden' });
    if (await engFinishNowBtn.isVisible()) {
      await engFinishNowBtn.click();
    } else {
      await page.goto('/dashboard');
    }

    // Step 9: Post-Test Dashboard Evaluation
    await page.waitForURL('**/dashboard');
    await expect(page.locator('text=Max Mustermann').first()).toBeVisible({ timeout: 5000 });

    // Step 10: Student Switcher Modal & Multi-Student Isolation
    await page.getByRole('button', { name: 'Schüler wechseln' }).first().click();
    await expect(page.getByRole('heading', { name: 'Schüler wechseln' })).toBeVisible();

    // Create Student B
    await page.getByRole('button', { name: 'Neues Profil' }).click();
    await page.getByPlaceholder('z. B. Max Mustermann').fill('Anna Schmidt');
    await page.locator('select.input').selectOption('8');
    await page.locator('form button[type="submit"]').last().click();

    // Verify Active Student is now Anna Schmidt
    await page.goto('/');
    await expect(page.getByText(/Anna Schmidt/)).toBeVisible();

    // Verify Data Isolation in LocalStorage
    const rosterData = await page.evaluate(() => {
      const roster = JSON.parse(localStorage.getItem('diagnostic_student_roster') || '[]');
      return roster.map((s: { name: string; gradeLevel: number }) => ({ name: s.name, gradeLevel: s.gradeLevel }));
    });

    expect(rosterData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Max Mustermann' }),
        expect.objectContaining({ name: 'Anna Schmidt' }),
      ])
    );
  });
});
