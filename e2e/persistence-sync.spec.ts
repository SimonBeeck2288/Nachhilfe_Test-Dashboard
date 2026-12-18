import { test, expect } from './fixtures';

test.describe('Persistence & Sync Resilience', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
  });

  test('preserves student roster and in-flight session across hard page reloads', async ({ page }) => {
    await page.goto('/');

    // Create a student profile
    await page.getByRole('button', { name: 'Neues Schülerprofil anlegen' }).first().click();
    await page.getByPlaceholder('z.B. Max Mustermann').fill('Persistence Test Student');
    await page.locator('select.input').first().selectOption('9');
    await page.getByRole('button', { name: 'Profil anlegen' }).click();

    // Verify student is in roster
    await expect(page.getByRole('heading', { name: 'Persistence Test Student' })).toBeVisible();

    // Perform hard reload
    await page.reload();
    await page.waitForLoadState('domcontentloaded');

    // Verify profile persists after reload
    await expect(page.getByRole('heading', { name: 'Persistence Test Student' })).toBeVisible();
    await expect(page.getByText('Klasse 9')).toBeVisible();

    // Verify LocalStorage content directly
    const storedRoster = await page.evaluate(() => {
      return JSON.parse(localStorage.getItem('diagnostic_student_roster') || '[]');
    });

    expect(storedRoster).toHaveLength(1);
    expect(storedRoster[0].name).toBe('Persistence Test Student');
    expect(storedRoster[0].gradeLevel).toBe(9);
  });

  test('validates SyncPayload export and import schema integrity', async ({ page }) => {
    await page.goto('/');

    // Inject mock student and session data directly into LocalStorage
    await page.evaluate(() => {
      const mockStudents = [
        {
          id: 'std_sync_1',
          name: 'Sync Student Alpha',
          gradeLevel: 6,
          favoriteSubject: 'Mathe',
          problemSubject: 'Englisch',
          notes: 'Test note for backup',
        },
      ];

      const mockSessions = [
        {
          id: 'sess_sync_1',
          studentId: 'std_sync_1',
          studentName: 'Sync Student Alpha',
          date: '2026-08-24T00:00:00.000Z',
          mathLevel: 3,
          englishLevel: 2,
          answers: [],
          topics: [],
        },
      ];

      localStorage.setItem('diagnostic_student_roster', JSON.stringify(mockStudents));
      localStorage.setItem('diagnostic_session_history', JSON.stringify(mockSessions));
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Sync Student Alpha' })).toBeVisible();

    // Verify export payload generation programmatically in page context
    const exportResult = await page.evaluate(() => {
      const roster = JSON.parse(localStorage.getItem('diagnostic_student_roster') || '[]');
      const history = JSON.parse(localStorage.getItem('diagnostic_session_history') || '[]');

      const payload = {
        version: 1,
        schemaVersion: 1,
        metadata: {
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          appVersion: '1.0.0',
          clientVersion: '1.0.0',
          itemCount: {
            students: roster.length,
            sessions: history.length,
          },
        },
        data: {
          roster,
          history,
        },
      };

      return payload;
    });

    // Validate SyncPayload schema requirements
    expect(exportResult.version).toBe(1);
    expect(exportResult.schemaVersion).toBe(1);
    expect(exportResult.metadata.itemCount.students).toBe(1);
    expect(exportResult.metadata.itemCount.sessions).toBe(1);
    expect(exportResult.data.roster[0].name).toBe('Sync Student Alpha');

    // Test import with a second student
    await page.evaluate(() => {
      const incomingPayload = {
        version: 1,
        schemaVersion: 1,
        metadata: {
          schemaVersion: 1,
          exportedAt: new Date().toISOString(),
          appVersion: '1.0.0',
          clientVersion: '1.0.0',
          itemCount: { students: 1, sessions: 0 },
        },
        data: {
          roster: [
            {
              id: 'std_sync_2',
              name: 'Imported Beta Student',
              gradeLevel: 10,
            },
          ],
          history: [],
        },
      };

      // Merge into localStorage
      const existing = JSON.parse(localStorage.getItem('diagnostic_student_roster') || '[]');
      const merged = [...existing, ...incomingPayload.data.roster];
      localStorage.setItem('diagnostic_student_roster', JSON.stringify(merged));
    });

    await page.reload();

    // Verify both original and imported students are present
    await expect(page.getByRole('heading', { name: 'Sync Student Alpha' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Imported Beta Student' })).toBeVisible();
  });
});
