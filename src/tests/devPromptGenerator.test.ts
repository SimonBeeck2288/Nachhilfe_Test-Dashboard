import { describe, expect, it } from 'vitest';
import {
  generateAntigravityPrompt,
  generateBatchMarkdownReport,
  generateFeatureFailurePrompt,
} from '../utils/devPromptGenerator';
import type { DevNote, FeatureTestCase } from '../types/dev';

describe('devPromptGenerator Utility Suite', () => {
  const sampleNote: DevNote = {
    id: 'note_12345',
    title: 'Formula rendering glitch in math test',
    description: 'Fractions are overlapping with subsequent text in question container.',
    category: 'bug',
    priority: 'high',
    status: 'open',
    createdAt: '2026-08-23T10:00:00.000Z',
    updatedAt: '2026-08-23T10:05:00.000Z',
    route: '/math',
    component: 'QuestionRenderer',
    domSelector: '.fraction-pie-container',
    snapshotDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    questionMetadata: {
      questionId: 'math_frac_01',
      subject: 'math',
      topic: 'Bruchrechnung',
      level: 3,
      questionText: 'Welcher Anteil ist schattiert?',
      correctAnswer: ['3/4', '0.75'],
    },
    context: {
      studentName: 'Lena Schmidt',
      activeSessionId: 'sess_abc_789',
      viewport: { width: 1440, height: 900 },
      userAgent: 'Mozilla/5.0 Mac OS X',
    },
  };

  const sampleTestCase: FeatureTestCase = {
    id: 'FT-ND-01',
    title: 'Direkt & Reizarm Mode Verification',
    description: 'Verify narrative text suppression and quiet UI in direct mode.',
    date: '2026-08-16',
    version: 'v1.1',
    category: 'accessibility',
    targetRoute: '/math',
    targetComponent: 'QuestionRenderer',
    statePreset: {
      preset: 'direct_reduced_sensory',
      directQuestions: true,
      reducedSensory: true,
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Navigate to /math with direct mode active.',
        expectedObservation: 'Direct questions are rendered without story contexts.',
      },
      {
        stepNumber: 2,
        instruction: 'Submit answer and observe transitions.',
        expectedObservation: 'No bouncy animations occur.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-1', text: 'Story metaphors suppressed.' },
      { id: 'AC-2', text: 'No vibrating animations.' },
    ],
    status: 'failed',
  };

  describe('generateAntigravityPrompt', () => {
    it('generates a full prompt containing note metadata, question context, and client info', () => {
      const prompt = generateAntigravityPrompt(sampleNote);

      expect(prompt).toContain('# 🐛 [BUG]: Formula rendering glitch in math test');
      expect(prompt).toContain('- **Note ID:** `note_12345`');
      expect(prompt).toContain('- **Category:** bug');
      expect(prompt).toContain('- **Priority:** 🔴 High');
      expect(prompt).toContain('- **Status:** `open`');
      expect(prompt).toContain('- **Target Route:** `/math`');
      expect(prompt).toContain('- **Target Component:** `QuestionRenderer`');
      expect(prompt).toContain('- **DOM Selector:** `.fraction-pie-container`');

      // Question metadata
      expect(prompt).toContain('## 📚 Question Context');
      expect(prompt).toContain('- **Question ID:** `math_frac_01`');
      expect(prompt).toContain('- **Subject:** math');
      expect(prompt).toContain('- **Topic:** Bruchrechnung');
      expect(prompt).toContain('- **Level:** 3');
      expect(prompt).toContain('- **Question Text:** "Welcher Anteil ist schattiert?"');
      expect(prompt).toContain('- **Expected / Correct Answer:** `3/4, 0.75`');

      // Context
      expect(prompt).toContain('## 💻 Client Context');
      expect(prompt).toContain('- **Active Student:** Lena Schmidt');
      expect(prompt).toContain('- **Active Session ID:** `sess_abc_789`');
      expect(prompt).toContain('- **Viewport Dimensions:** 1440x900px');
      expect(prompt).toContain('- **User Agent:** `Mozilla/5.0 Mac OS X`');

      // Visual snapshot
      expect(prompt).toContain('## 🖼️ Visual Snapshot');
      expect(prompt).toContain('Visual snapshot attached');

      // Suggested files
      expect(prompt).toContain('## 🔍 Suggested Investigation Files');
      expect(prompt).toContain('`src/components/QuestionRenderer.tsx`');
      expect(prompt).toContain('`src/data/questions.ts`');

      // AI instructions & commands
      expect(prompt).toContain('## 🛠️ Instructions for Antigravity AI');
      expect(prompt).toContain('npm run test');
      expect(prompt).toContain('npm run lint');
      expect(prompt).toContain('npm run build');
    });

    it('handles minimal note without optional fields', () => {
      const minimalNote: DevNote = {
        id: 'min_note_1',
        title: 'Minimal General Note',
        description: 'General feedback note',
        category: 'general',
        priority: 'low',
        status: 'open',
        createdAt: '2026-08-23T12:00:00.000Z',
        updatedAt: '2026-08-23T12:00:00.000Z',
        route: '/practice',
      };

      const prompt = generateAntigravityPrompt(minimalNote);
      expect(prompt).toContain('# 📝 [GENERAL NOTE]: Minimal General Note');
      expect(prompt).toContain('- **Note ID:** `min_note_1`');
      expect(prompt).not.toContain('## 📚 Question Context');
      expect(prompt).not.toContain('## 💻 Client Context');
      expect(prompt).not.toContain('## 🖼️ Visual Snapshot');
      expect(prompt).toContain('`src/components/PracticeView.tsx`');
    });
  });

  describe('generateFeatureFailurePrompt', () => {
    it('generates structured failure report with failed criteria and steps', () => {
      const failedCriteria = ['Story metaphors suppressed.', 'No vibrating animations.'];
      const additionalNotes = 'Tested on Chrome 128, animations still trigger on wrong answer.';

      const prompt = generateFeatureFailurePrompt(sampleTestCase, failedCriteria, additionalNotes);

      expect(prompt).toContain('# ❌ [FEATURE TEST FAILURE] FT-ND-01: Direkt & Reizarm Mode Verification');
      expect(prompt).toContain('- **ID:** `FT-ND-01`');
      expect(prompt).toContain('- **Category:** `accessibility`');
      expect(prompt).toContain('- **Target Route:** `/math`');
      expect(prompt).toContain('- **Target Component:** `QuestionRenderer`');

      expect(prompt).toContain('## 🚨 Failed Acceptance Criteria');
      expect(prompt).toContain('- [x] **FAILED:** Story metaphors suppressed.');
      expect(prompt).toContain('- [x] **FAILED:** No vibrating animations.');

      expect(prompt).toContain('## 📋 Interactive Reproduction Steps');
      expect(prompt).toContain('1. **Action:** Navigate to /math with direct mode active.');
      expect(prompt).toContain('2. **Action:** Submit answer and observe transitions.');

      expect(prompt).toContain('## ⚙️ Initial State Preset');
      expect(prompt).toContain('"directQuestions": true');

      expect(prompt).toContain('## 📝 Tester Observations');
      expect(prompt).toContain('Tested on Chrome 128');

      expect(prompt).toContain('## 🛠️ Instructions for Antigravity AI');
    });

    it('handles failure prompt when no failed criteria or additional notes are specified', () => {
      const prompt = generateFeatureFailurePrompt(sampleTestCase, []);
      expect(prompt).toContain('No specific criteria marked as failed');
      expect(prompt).not.toContain('## 📝 Tester Observations');
    });
  });

  describe('generateBatchMarkdownReport', () => {
    it('generates a full markdown report with summary statistics, feature matrix and notes detail', () => {
      const notes: DevNote[] = [
        sampleNote,
        {
          id: 'note_2',
          title: 'Add dark mode toggle',
          description: 'Dark mode would reduce eye strain',
          category: 'feature',
          priority: 'medium',
          status: 'in_progress',
          createdAt: '2026-08-23T11:00:00.000Z',
          updatedAt: '2026-08-23T11:00:00.000Z',
          route: '/dashboard',
        },
      ];

      const testCases: FeatureTestCase[] = [
        sampleTestCase,
        {
          id: 'FT-AB-01',
          title: 'A/B Diagnostic Test Blind Interleaving',
          description: 'Blind A/B test',
          date: '2026-08-17',
          version: 'v1.2',
          category: 'diagnostic',
          targetRoute: '/ab-test',
          targetComponent: 'AbTestPage',
          interactiveSteps: [],
          acceptanceCriteria: [],
          status: 'passed',
        },
      ];

      const report = generateBatchMarkdownReport(notes, testCases);

      expect(report).toContain('# 📊 Nachhilfe Test Dashboard — Developer & QA Report');
      expect(report).toContain('## 📈 Issues & Notes Summary');
      expect(report).toContain('| **Total Logged Notes** | 2 |');
      expect(report).toContain('| 🔴 Open | 1 |');
      expect(report).toContain('| 🟡 In Progress | 1 |');
      expect(report).toContain('| 🐛 Bugs | 1 |');
      expect(report).toContain('| ✨ Features | 1 |');

      expect(report).toContain('## 🧪 Feature Verification Matrix');
      expect(report).toContain('**Total Test Scenarios:** 2 | **Passed:** 1 | **Failed:** 1');
      expect(report).toContain('| `FT-ND-01` | Direkt & Reizarm Mode Verification | `accessibility` | `/math` | 🔴 Failed |');
      expect(report).toContain('| `FT-AB-01` | A/B Diagnostic Test Blind Interleaving | `diagnostic` | `/ab-test` | 🟢 Passed |');

      expect(report).toContain('## 📋 Logged Notes Detail');
      expect(report).toContain('### [BUG] Formula rendering glitch in math test (`note_12345`)');
      expect(report).toContain('### [FEATURE] Add dark mode toggle (`note_2`)');
    });

    it('generates report when notes list is empty', () => {
      const report = generateBatchMarkdownReport([]);
      expect(report).toContain('| **Total Logged Notes** | 0 |');
      expect(report).toContain('_No developer notes logged._');
    });
  });
});
