import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEV_FEATURE_TEST_CASES,
  getAllFeatureTestCases,
  getFeatureTestCaseById,
} from '../data/devFeatureTestCases';
import {
  generateAntigravityPrompt,
  generateBatchMarkdownReport,
  generateFeatureFailurePrompt,
} from '../utils/devPromptGenerator';
import {
  clearDevNotes,
  clearFeatureTestStatuses,
  exportDevDataJson,
  getDevNoteById,
  getDevNotes,
  getFeatureTestStatus,
  getFeatureTestStatuses,
  importDevDataJson,
  isStorageAvailable,
  saveDevNote,
  saveFeatureTestStatus,
} from '../utils/devStorage';
import type { DevNote, FeatureTestCase } from '../types/dev';

describe('Challenger M1.2 — Empirical Stress & Adversarial Verification Suite', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.clear === 'function') {
      localStorage.clear();
    }
    clearDevNotes();
    clearFeatureTestStatuses();
  });

  describe('1. Adversarial Verification of `devFeatureTestCases` Registry', () => {
    const VALID_ROUTES = new Set([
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
      '/visual-logic',
      '/microsteps',
      '/pythagoras',
      '/dev',
    ]);

    const VALID_CATEGORIES = new Set([
      'accessibility',
      'diagnostic',
      'labs',
      'practice',
      'sync',
      'dev_workbench',
      'gamification',
    ]);

    const VALID_STATUSES = new Set(['untested', 'passed', 'failed', 'needs_revision']);

    it('contains at least 8 rich feature test cases and covers all 7 product categories', () => {
      expect(DEV_FEATURE_TEST_CASES.length).toBeGreaterThanOrEqual(8);
      const coveredCategories = new Set(DEV_FEATURE_TEST_CASES.map((tc) => tc.category));
      for (const cat of VALID_CATEGORIES) {
        expect(coveredCategories.has(cat), `Category '${cat}' must be covered in devFeatureTestCases`).toBe(true);
      }
    });

    it('verifies that every single FeatureTestCase has valid and navigable routes', () => {
      for (const tc of DEV_FEATURE_TEST_CASES) {
        expect(tc.targetRoute, `Test case ${tc.id} must have a targetRoute`).toBeDefined();
        expect(tc.targetRoute.startsWith('/'), `Route for ${tc.id} must start with '/'`).toBe(true);
        expect(
          VALID_ROUTES.has(tc.targetRoute),
          `Route '${tc.targetRoute}' in ${tc.id} must match a valid application route`
        ).toBe(true);
      }
    });

    it('verifies that every single FeatureTestCase has non-empty interactive steps with sequential 1-based step numbers', () => {
      for (const tc of DEV_FEATURE_TEST_CASES) {
        expect(Array.isArray(tc.interactiveSteps), `${tc.id} interactiveSteps must be an array`).toBe(true);
        expect(tc.interactiveSteps.length, `${tc.id} must have at least 2 interactive steps`).toBeGreaterThanOrEqual(2);

        tc.interactiveSteps.forEach((step, idx) => {
          const expectedStepNum = idx + 1;
          expect(step.stepNumber, `${tc.id} step ${idx} must have stepNumber ${expectedStepNum}`).toBe(expectedStepNum);
          expect(step.instruction, `${tc.id} step ${expectedStepNum} instruction must be non-empty string`).toBeDefined();
          expect(step.instruction.trim().length, `${tc.id} step ${expectedStepNum} instruction length`).toBeGreaterThan(10);
          expect(step.expectedObservation, `${tc.id} step ${expectedStepNum} expectedObservation must be non-empty`).toBeDefined();
          expect(step.expectedObservation.trim().length, `${tc.id} step ${expectedStepNum} observation length`).toBeGreaterThan(10);
        });
      }
    });

    it('verifies that every single FeatureTestCase has valid acceptance criteria with unique IDs and non-empty text', () => {
      for (const tc of DEV_FEATURE_TEST_CASES) {
        expect(Array.isArray(tc.acceptanceCriteria), `${tc.id} acceptanceCriteria must be an array`).toBe(true);
        expect(tc.acceptanceCriteria.length, `${tc.id} must have at least 2 acceptance criteria`).toBeGreaterThanOrEqual(2);

        const seenAcIds = new Set<string>();
        for (const ac of tc.acceptanceCriteria) {
          expect(ac.id, `${tc.id} criterion id must be defined`).toBeDefined();
          expect(ac.id.trim().length, `${tc.id} criterion id must be non-empty`).toBeGreaterThan(2);
          expect(seenAcIds.has(ac.id), `${tc.id} duplicate criterion id '${ac.id}' detected`).toBe(false);
          seenAcIds.add(ac.id);

          expect(ac.text, `${tc.id} criterion text must be defined`).toBeDefined();
          expect(ac.text.trim().length, `${tc.id} criterion text length`).toBeGreaterThan(10);
          if (ac.completed !== undefined) {
            expect(typeof ac.completed, `${tc.id} criterion 'completed' must be boolean`).toBe('boolean');
          }
        }
      }
    });

    it('verifies valid metadata, date format (YYYY-MM-DD), version format, and status on all cases', () => {
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      const versionRegex = /^v\d+\.\d+$/;
      const idRegex = /^FT-[A-Z0-9]+-\d{2}$/;

      for (const tc of DEV_FEATURE_TEST_CASES) {
        expect(tc.id).toMatch(idRegex);
        expect(tc.date).toMatch(dateRegex);
        expect(tc.version).toMatch(versionRegex);
        expect(VALID_CATEGORIES.has(tc.category)).toBe(true);
        expect(VALID_STATUSES.has(tc.status)).toBe(true);
        expect(tc.title.trim().length).toBeGreaterThan(5);
        expect(tc.description.trim().length).toBeGreaterThan(20);
        expect(tc.targetComponent.trim().length).toBeGreaterThan(2);
      }
    });

    it('verifies valid preset structures for feature test cases that specify statePreset', () => {
      const ndCase = getFeatureTestCaseById('FT-ND-01');
      expect(ndCase?.statePreset).toBeDefined();
      const studentProfile = ndCase?.statePreset?.studentProfile as {
        name: string;
        accessibilitySettings: { preset: string; directQuestions: boolean; reducedSensory: boolean };
      };
      expect(studentProfile.accessibilitySettings.preset).toBe('direct_reduced_sensory');
      expect(studentProfile.accessibilitySettings.directQuestions).toBe(true);
      expect(studentProfile.accessibilitySettings.reducedSensory).toBe(true);

      const abCase = getFeatureTestCaseById('FT-AB-01');
      expect(abCase?.statePreset).toBeDefined();
      expect(abCase?.statePreset?.isAbModeTest).toBe(true);
      expect(abCase?.statePreset?.durationMinutes).toBe(5);
      expect(abCase?.statePreset?.subject).toBe('math');

      const labCase = getFeatureTestCaseById('FT-LAB-01');
      expect(labCase?.statePreset).toBeDefined();
      expect(labCase?.statePreset?.activeTab).toBe('base_n');
      expect(labCase?.statePreset?.selectedBase).toBe(2);

      const pracCase = getFeatureTestCaseById('FT-PRAC-01');
      expect(pracCase?.statePreset).toBeDefined();
      const practiceConfig = pracCase?.statePreset?.practiceConfig as {
        subject: string;
        topicId: string;
        count: number;
        difficultyLevel: number;
      };
      expect(practiceConfig.subject).toBe('math');
      expect(practiceConfig.topicId).toBe('Addition');
      expect(practiceConfig.count).toBe(10);
      expect(practiceConfig.difficultyLevel).toBe(3);
    });

    it('handles lookup functions with edge cases and ensures immutability of getAllFeatureTestCases', () => {
      expect(getFeatureTestCaseById('FT-ND-01')?.id).toBe('FT-ND-01');
      expect(getFeatureTestCaseById('')).toBeUndefined();
      expect(getFeatureTestCaseById('non_existent_id')).toBeUndefined();
      expect(getFeatureTestCaseById('ft-nd-01')).toBeUndefined(); // Exact case match

      const all1 = getAllFeatureTestCases();
      const initialLen = all1.length;
      all1.pop();
      expect(all1.length).toBe(initialLen - 1);
      expect(DEV_FEATURE_TEST_CASES.length).toBe(initialLen); // Source unmodified
    });
  });

  describe('2. Adversarial Verification of `devPromptGenerator` Output Format', () => {
    it('generateAntigravityPrompt produces compliant Markdown with correct code blocks, reproduction sections, and test commands', () => {
      const fullNote: DevNote = {
        id: 'note_adversarial_01',
        title: 'Unexpected NaN in Fraction Visualizer',
        description: 'When entering 0/0, the pie chart component renders NaN instead of fallback placeholder.',
        category: 'bug',
        priority: 'critical',
        status: 'open',
        createdAt: '2026-08-23T14:30:00.000Z',
        updatedAt: '2026-08-23T14:35:00.000Z',
        route: '/math',
        component: 'QuestionRenderer',
        domSelector: '.fraction-pie-svg',
        snapshotDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAFCAYAAACNbyblAAAAHElEQVQI12P4//8/w38GIAXDIBKE0DHxgljNBAAO9TXL0Y4OHwAAAABJRU5ErkJggg==',
        questionMetadata: {
          questionId: 'frac_q01',
          subject: 'math',
          topic: 'Brüche',
          level: 2,
          questionText: 'Bestimme den Bruchwert',
          correctAnswer: ['1/2', '0.5'],
        },
        context: {
          studentName: 'Alex Tester',
          activeSessionId: 'session_xyz_123',
          viewport: { width: 1920, height: 1080 },
          userAgent: 'Mozilla/5.0 Chrome 128',
        },
      };

      const prompt = generateAntigravityPrompt(fullNote);

      // Verify Header and Metadata
      expect(prompt).toContain('# 🐛 [BUG]: Unexpected NaN in Fraction Visualizer');
      expect(prompt).toContain('## 📌 Note Metadata');
      expect(prompt).toContain('- **Note ID:** `note_adversarial_01`');
      expect(prompt).toContain('- **Category:** bug');
      expect(prompt).toContain('- **Priority:** 🔥 Critical');
      expect(prompt).toContain('- **Status:** `open`');
      expect(prompt).toContain('- **Target Route:** `/math`');
      expect(prompt).toContain('- **Target Component:** `QuestionRenderer`');
      expect(prompt).toContain('- **DOM Selector:** `.fraction-pie-svg`');
      expect(prompt).toContain('- **Created At:** 2026-08-23T14:30:00.000Z');
      expect(prompt).toContain('- **Updated At:** 2026-08-23T14:35:00.000Z');

      // Verify Question Context
      expect(prompt).toContain('## 📚 Question Context');
      expect(prompt).toContain('- **Question ID:** `frac_q01`');
      expect(prompt).toContain('- **Subject:** math');
      expect(prompt).toContain('- **Topic:** Brüche');
      expect(prompt).toContain('- **Level:** 2');
      expect(prompt).toContain('- **Question Text:** "Bestimme den Bruchwert"');
      expect(prompt).toContain('- **Expected / Correct Answer:** `1/2, 0.5`');

      // Verify Client Context
      expect(prompt).toContain('## 💻 Client Context');
      expect(prompt).toContain('- **Active Student:** Alex Tester');
      expect(prompt).toContain('- **Active Session ID:** `session_xyz_123`');
      expect(prompt).toContain('- **Viewport Dimensions:** 1920x1080px');
      expect(prompt).toContain('- **User Agent:** `Mozilla/5.0 Chrome 128`');

      // Verify Description & Visual Snapshot
      expect(prompt).toContain('## 📝 Description & Observed Behavior');
      expect(prompt).toContain('When entering 0/0, the pie chart component renders NaN instead of fallback placeholder.');
      expect(prompt).toContain('## 🖼️ Visual Snapshot');
      expect(prompt).toContain('...[truncated data url]" alt="Issue Snapshot" width="400" />');

      // Verify Suggested Files
      expect(prompt).toContain('## 🔍 Suggested Investigation Files');
      expect(prompt).toContain('`src/components/QuestionRenderer.tsx`');
      expect(prompt).toContain('`src/data/questions.ts`');

      // Verify Code Blocks and Commands
      expect(prompt).toContain('## 🛠️ Instructions for Antigravity AI');
      expect(prompt).toMatch(/```bash\s+npm run test\s+npm run lint\s+npm run build\s+```/);
    });

    it('generateAntigravityPrompt correctly maps file suggestions across all major app components and routes', () => {
      const testMappings = [
        { route: '/math', component: 'QuestionRenderer', expectedFile: 'src/components/QuestionRenderer.tsx' },
        { route: '/ab-test', component: 'AbTestPage', expectedFile: 'src/pages/AbTestPage.tsx' },
        { route: '/practice', component: 'PracticeView', expectedFile: 'src/components/PracticeView.tsx' },
        { route: '/lab', component: 'BaseNExplorerLab', expectedFile: 'src/components/lab/BaseNExplorerLab.tsx' },
        { route: '/dashboard', component: 'SyncBackupModal', expectedFile: 'src/components/SyncBackupModal.tsx' },
        { route: '/dashboard', component: 'AvatarCustomizerModal', expectedFile: 'src/components/AvatarCustomizerModal.tsx' },
        { route: '/math', component: 'useQuestionTimer', expectedFile: 'src/hooks/useQuestionTimer.ts' },
        { route: '/dev', component: 'DevWidget', expectedFile: 'src/components/dev/DevWidget.tsx' },
        { route: '/unknown_custom_route', component: undefined, expectedFile: 'src/App.tsx' },
      ];

      for (const mapping of testMappings) {
        const note: DevNote = {
          id: 'test_note',
          title: 'Testing Mapping',
          description: 'Testing',
          category: 'general',
          priority: 'low',
          status: 'open',
          createdAt: '2026-08-23T12:00:00Z',
          updatedAt: '2026-08-23T12:00:00Z',
          route: mapping.route,
          component: mapping.component,
        };

        const prompt = generateAntigravityPrompt(note);
        expect(prompt).toContain(`\`${mapping.expectedFile}\``);
      }
    });

    it('generateFeatureFailurePrompt produces structured Markdown with parseable JSON statePreset and instructions', () => {
      const testCase = getFeatureTestCaseById('FT-ND-01')!;
      const failedCriteria = [
        'Questions render using directText instead of story narrative.',
        'Discreet [D/R] indicator is present in the session footer.',
      ];
      const testerNotes = 'Tested on Safari 18: Story text still appears on division problems.';

      const prompt = generateFeatureFailurePrompt(testCase, failedCriteria, testerNotes);

      // Verify Header
      expect(prompt).toContain('# ❌ [FEATURE TEST FAILURE] FT-ND-01: Direkt & Reizarm Mode Verification');

      // Verify Overview
      expect(prompt).toContain('## 📌 Test Case Overview');
      expect(prompt).toContain('- **ID:** `FT-ND-01`');
      expect(prompt).toContain('- **Category:** `accessibility`');
      expect(prompt).toContain('- **Target Route:** `/math`');
      expect(prompt).toContain('- **Target Component:** `QuestionRenderer`');
      expect(prompt).toContain('- **Version / Date:** v1.1 (2026-08-16)');

      // Verify Failed Criteria
      expect(prompt).toContain('## 🚨 Failed Acceptance Criteria');
      expect(prompt).toContain('- [x] **FAILED:** Questions render using directText instead of story narrative.');
      expect(prompt).toContain('- [x] **FAILED:** Discreet [D/R] indicator is present in the session footer.');

      // Verify Interactive Steps
      expect(prompt).toContain('## 📋 Interactive Reproduction Steps');
      expect(prompt).toContain('1. **Action:** Navigate to /math and verify the accessibility banner is visible.');
      expect(prompt).toContain('*Expected Observation:* Header displays [D/R] badge');
      expect(prompt).toContain('2. **Action:** Observe a text problem question presentation.');
      expect(prompt).toContain('3. **Action:** Submit an answer and check for UI transition animations.');

      // Verify State Preset JSON Code Block
      expect(prompt).toContain('## ⚙️ Initial State Preset');
      const jsonMatch = prompt.match(/```json\s+([\s\S]*?)\s+```/);
      expect(jsonMatch).not.toBeNull();
      if (jsonMatch) {
        const parsedPreset = JSON.parse(jsonMatch[1]);
        expect(parsedPreset).toEqual(testCase.statePreset);
      }

      // Verify Tester Observations
      expect(prompt).toContain('## 📝 Tester Observations');
      expect(prompt).toContain('Tested on Safari 18: Story text still appears on division problems.');

      // Verify Instructions for Antigravity AI
      expect(prompt).toContain('## 🛠️ Instructions for Antigravity AI');
      expect(prompt).toMatch(/```bash\s+npm run test\s+npm run lint\s+```/);
    });

    it('generateFeatureFailurePrompt handles empty failed criteria and empty additional notes', () => {
      const testCase = getFeatureTestCaseById('FT-DEV-01')!;
      const prompt = generateFeatureFailurePrompt(testCase, [], '');

      expect(prompt).toContain('# ❌ [FEATURE TEST FAILURE] FT-DEV-01: Developer Mode Widget & Shortcut');
      expect(prompt).toContain('- _No specific criteria marked as failed (general failure)._');
      expect(prompt).not.toContain('## 📝 Tester Observations');
      expect(prompt).not.toContain('## ⚙️ Initial State Preset'); // FT-DEV-01 has no statePreset
    });

    it('generateBatchMarkdownReport generates accurate metrics and handles edge cases', () => {
      const notes: DevNote[] = [
        {
          id: 'n1',
          title: 'Bug 1',
          description: 'd1',
          category: 'bug',
          priority: 'critical',
          status: 'open',
          createdAt: '2026-08-23T10:00:00Z',
          updatedAt: '2026-08-23T10:00:00Z',
          route: '/math',
        },
        {
          id: 'n2',
          title: 'Feature 1',
          description: 'd2',
          category: 'feature',
          priority: 'medium',
          status: 'in_progress',
          createdAt: '2026-08-23T10:00:00Z',
          updatedAt: '2026-08-23T10:00:00Z',
          route: '/practice',
        },
        {
          id: 'n3',
          title: 'UX 1',
          description: 'd3',
          category: 'ux',
          priority: 'low',
          status: 'resolved',
          createdAt: '2026-08-23T10:00:00Z',
          updatedAt: '2026-08-23T10:00:00Z',
          route: '/dashboard',
        },
        {
          id: 'n4',
          title: 'Content 1',
          description: 'd4',
          category: 'question_content',
          priority: 'high',
          status: 'archived',
          createdAt: '2026-08-23T10:00:00Z',
          updatedAt: '2026-08-23T10:00:00Z',
          route: '/english',
        },
      ];

      const testCases: FeatureTestCase[] = [
        {
          ...getFeatureTestCaseById('FT-ND-01')!,
          status: 'passed',
        },
        {
          ...getFeatureTestCaseById('FT-AB-01')!,
          status: 'failed',
        },
        {
          ...getFeatureTestCaseById('FT-LAB-01')!,
          status: 'needs_revision',
        },
        {
          ...getFeatureTestCaseById('FT-PRAC-01')!,
          status: 'untested',
        },
      ];

      const report = generateBatchMarkdownReport(notes, testCases);

      expect(report).toContain('# 📊 Nachhilfe Test Dashboard — Developer & QA Report');
      expect(report).toContain('| **Total Logged Notes** | 4 |');
      expect(report).toContain('| 🔴 Open | 1 |');
      expect(report).toContain('| 🟡 In Progress | 1 |');
      expect(report).toContain('| 🟢 Resolved | 1 |');
      expect(report).toContain('| ⚪ Archived | 1 |');
      expect(report).toContain('| 🐛 Bugs | 1 |');
      expect(report).toContain('| ✨ Features | 1 |');
      expect(report).toContain('| 🎨 UX / UI | 1 |');
      expect(report).toContain('| 📖 Question Content | 1 |');

      expect(report).toContain('**Total Test Scenarios:** 4 | **Passed:** 1 | **Failed:** 1 | **Needs Revision:** 1 | **Untested:** 1');
      expect(report).toContain('| `FT-ND-01` | Direkt & Reizarm Mode Verification | `accessibility` | `/math` | 🟢 Passed |');
      expect(report).toContain('| `FT-AB-01` | A/B Diagnostic Test Blind Interleaving | `diagnostic` | `/ab-test` | 🔴 Failed |');
      expect(report).toContain('| `FT-LAB-01` | Concept Lab Base-N Explorer | `labs` | `/lab` | 🟡 Needs Revision |');
      expect(report).toContain('| `FT-PRAC-01` | Practice Sheet Generator | `practice` | `/practice` | ⚪ Untested |');

      // Empty notes edge case
      const emptyReport = generateBatchMarkdownReport([]);
      expect(emptyReport).toContain('| **Total Logged Notes** | 0 |');
      expect(emptyReport).toContain('_No developer notes logged._');
    });
  });

  describe('3. Adversarial Storage Fallback & Edge Case Verification', () => {
    it('isStorageAvailable accurately detects throwing storage objects', () => {
      const throwingStorage = {
        setItem: () => {
          throw new DOMException('QuotaExceeded', 'QuotaExceededError');
        },
        removeItem: () => {},
        getItem: () => null,
        clear: () => {},
        key: () => null,
        length: 0,
      } as unknown as Storage;

      expect(isStorageAvailable(throwingStorage)).toBe(false);
    });

    it('devStorage operates safely and deterministically under in-memory fallback', () => {
      const note = saveDevNote({
        title: 'Memory Fallback Note',
        description: 'Verifying in-memory isolation',
        category: 'performance',
        priority: 'high',
        status: 'open',
        route: '/dashboard',
      });

      expect(getDevNotes().length).toBe(1);
      expect(getDevNoteById(note.id)?.title).toBe('Memory Fallback Note');

      saveFeatureTestStatus('FT-DEV-01', 'passed');
      expect(getFeatureTestStatus('FT-DEV-01')).toBe('passed');
      expect(getFeatureTestStatuses()['FT-DEV-01']).toBe('passed');

      clearDevNotes();
      expect(getDevNotes()).toEqual([]);

      clearFeatureTestStatuses();
      expect(getFeatureTestStatuses()).toEqual({});
    });

    it('importDevDataJson handles malformed and edge-case inputs without crashing', () => {
      const edgeCases = [
        '',
        '   ',
        'undefined',
        '{ invalid json }',
        '123',
        'true',
        'null',
        '{"notes": "not-an-array"}',
        '{"someUnrelatedObject": true}',
      ];

      for (const input of edgeCases) {
        const result = importDevDataJson(input);
        expect(result.success).toBe(false);
        expect(result.error).toBeDefined();
      }
    });

    it('exportDevDataJson exports valid JSON matching DevBackupData schema', () => {
      saveDevNote({
        id: 'note_export_check',
        title: 'Note for Export Check',
        description: 'Description',
        category: 'ux',
        priority: 'medium',
        status: 'open',
        route: '/practice',
      });
      saveFeatureTestStatus('FT-PRAC-01', 'passed');

      const json = exportDevDataJson();
      const parsed = JSON.parse(json);

      expect(parsed.version).toBe('1.0');
      expect(typeof parsed.exportedAt).toBe('string');
      expect(Array.isArray(parsed.notes)).toBe(true);
      expect(parsed.notes.length).toBe(1);
      expect(parsed.notes[0].id).toBe('note_export_check');
      expect(parsed.featureTestStatuses['FT-PRAC-01']).toBe('passed');
    });
  });
});
