import { describe, expect, it } from 'vitest';
import {
  generateAntigravityPrompt,
  generateBatchMarkdownReport,
  generateFeatureFailurePrompt,
} from '../utils/devPromptGenerator';
import type {
  DevNote,
  DevNoteCategory,
  DevNotePriority,
  DevNoteStatus,
  FeatureTestCase,
  FeatureTestCategory,
  FeatureTestStatus,
} from '../types/dev';

describe('devPromptGenerator Adversarial Stress & Property Testing Harness', () => {
  describe('Adversarial Test Suite 1: Boundary & Adversarial Note Formats', () => {
    it('handles note with all empty or whitespace-only fields without crashing or producing invalid markdown', () => {
      const emptyNote: DevNote = {
        id: '',
        title: '',
        description: '',
        category: 'general',
        priority: 'low',
        status: 'open',
        createdAt: '',
        updatedAt: '',
        route: '',
      };

      const prompt = generateAntigravityPrompt(emptyNote);
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(0);
      expect(prompt).toContain('## 📌 Note Metadata');
      expect(prompt).toContain('## 📝 Description & Observed Behavior');
      expect(prompt).toContain('## 🛠️ Instructions for Antigravity AI');
    });

    it('handles unexpected / unmapped category and priority values gracefully', () => {
      const weirdNote = {
        id: 'weird_1',
        title: 'Weird enum values',
        description: 'Testing non-standard enum fallback',
        category: 'alien_category' as unknown as DevNoteCategory,
        priority: 'quantum_priority' as unknown as DevNotePriority,
        status: 'unknown_status' as unknown as DevNoteStatus,
        createdAt: '2026-08-23T00:00:00.000Z',
        updatedAt: '2026-08-23T00:00:00.000Z',
        route: '/custom',
      };

      const prompt = generateAntigravityPrompt(weirdNote as DevNote);
      expect(prompt).toContain('# 📋 [DEV ISSUE]: Weird enum values');
      expect(prompt).toContain('- **Category:** alien_category');
      expect(prompt).toContain('- **Priority:** quantum_priority');
      expect(prompt).toContain('- **Status:** `unknown_status`');
    });

    it('handles XSS and special markdown characters (#, *, `, <>, [], ()) in title and description', () => {
      const markdownInjectionNote: DevNote = {
        id: 'inject_01',
        title: '# Markdown Header Injection <script>alert(1)</script> [link](http://evil.com)',
        description: '```ts\nconst evil = true;\n```\n| table | injection |\n|---|---|\n*italics* **bold**',
        category: 'bug',
        priority: 'critical',
        status: 'open',
        createdAt: '2026-08-23T00:00:00.000Z',
        updatedAt: '2026-08-23T00:00:00.000Z',
        route: '/practice?query=1<2&test=3>4',
        domSelector: 'div[data-role="btn"]:hover > span:nth-child(2)',
      };

      const prompt = generateAntigravityPrompt(markdownInjectionNote);
      expect(prompt).toContain('# 🐛 [BUG]: # Markdown Header Injection <script>alert(1)</script> [link](http://evil.com)');
      expect(prompt).toContain('```ts\nconst evil = true;\n```');
      expect(prompt).toContain('div[data-role="btn"]:hover > span:nth-child(2)');
    });

    it('safely truncates massive base64 image data URLs while preserving summary metadata', () => {
      const massiveDataUrl = 'data:image/png;base64,' + 'B'.repeat(200000); // 200KB payload
      const noteWithSnapshot: DevNote = {
        id: 'snapshot_large',
        title: 'Huge Snapshot Attached',
        description: 'Testing snapshot preview truncation',
        category: 'ux',
        priority: 'high',
        status: 'open',
        createdAt: '2026-08-23T00:00:00.000Z',
        updatedAt: '2026-08-23T00:00:00.000Z',
        route: '/dashboard',
        snapshotDataUrl: massiveDataUrl,
      };

      const prompt = generateAntigravityPrompt(noteWithSnapshot);
      expect(prompt).toContain('## 🖼️ Visual Snapshot');
      expect(prompt).toContain('Visual snapshot attached');
      expect(prompt).toContain('...[truncated data url]');
      // Ensure the generated prompt does NOT contain the full 200k repeating B characters
      expect(prompt.length).toBeLessThan(5000);
    });

    it('handles non-base64 external image URLs in snapshotDataUrl', () => {
      const externalUrlNote: DevNote = {
        id: 'ext_snap_1',
        title: 'External URL snapshot',
        description: 'Hosted on CDN',
        category: 'bug',
        priority: 'low',
        status: 'open',
        createdAt: '2026-08-23T00:00:00.000Z',
        updatedAt: '2026-08-23T00:00:00.000Z',
        route: '/math',
        snapshotDataUrl: 'https://cdn.example.com/snapshots/bug123.png',
      };

      const prompt = generateAntigravityPrompt(externalUrlNote);
      expect(prompt).toContain('## 🖼️ Visual Snapshot');
      expect(prompt).toContain('_Snapshot URL / Reference:_ https://cdn.example.com/snapshots/bug123.png');
    });

    it('handles various questionMetadata correctAnswer formats (string, array of strings, numbers)', () => {
      const multiAnswerNote: DevNote = {
        id: 'multi_ans_1',
        title: 'Multi answer question',
        description: 'Multiple solutions valid',
        category: 'question_content',
        priority: 'medium',
        status: 'open',
        createdAt: '2026-08-23T00:00:00.000Z',
        updatedAt: '2026-08-23T00:00:00.000Z',
        route: '/math',
        questionMetadata: {
          questionId: 'q_multi',
          subject: 'math',
          topic: 'Algebra',
          level: 5,
          questionText: 'Solve x^2 = 4',
          correctAnswer: ['2', '-2'],
        },
      };

      const prompt = generateAntigravityPrompt(multiAnswerNote);
      expect(prompt).toContain('- **Expected / Correct Answer:** `2, -2`');
    });
  });

  describe('Adversarial Test Suite 2: File Suggestion Heuristics Stress', () => {
    it('accurately resolves file suggestions for every known component and route combination', () => {
      const testCases = [
        { route: '/math', component: 'QuestionRenderer', expected: 'src/components/QuestionRenderer.tsx' },
        { route: '/ab-test', component: 'AbTestComparisonCard', expected: 'src/components/AbTestComparisonCard.tsx' },
        { route: '/practice', component: 'PracticeView', expected: 'src/components/PracticeView.tsx' },
        { route: '/lab', component: 'VirtualAbacusLab', expected: 'src/components/lab/VirtualAbacusLab.tsx' },
        { route: '/dashboard', component: 'AvatarCustomizerModal', expected: 'src/components/AvatarCustomizerModal.tsx' },
        { route: '/dev', component: 'DevWidget', expected: 'src/components/dev/DevWidget.tsx' },
        { route: '/', component: undefined, expected: 'src/pages/Dashboard.tsx' },
        { route: '/english', component: undefined, expected: 'src/pages/ModuleEnglish.tsx' },
        { route: '/unknown-route-12345', component: undefined, expected: 'src/App.tsx' },
      ];

      for (const tc of testCases) {
        const note: DevNote = {
          id: 'test_route',
          title: 'Route test',
          description: 'Testing suggested files',
          category: 'bug',
          priority: 'low',
          status: 'open',
          createdAt: '2026-08-23T00:00:00.000Z',
          updatedAt: '2026-08-23T00:00:00.000Z',
          route: tc.route,
          component: tc.component,
        };

        const prompt = generateAntigravityPrompt(note);
        expect(prompt).toContain(tc.expected);
      }
    });
  });

  describe('Adversarial Test Suite 3: Feature Failure Prompt Robustness', () => {
    it('handles test case with empty interactive steps and criteria', () => {
      const minimalTestCase: FeatureTestCase = {
        id: 'FT-MIN-001',
        title: 'Minimal Test Case',
        description: 'Test case with zero steps and criteria',
        date: '2026-08-23',
        version: 'v1.0',
        category: 'practice',
        targetRoute: '/practice',
        targetComponent: 'PracticeView',
        interactiveSteps: [],
        acceptanceCriteria: [],
        status: 'failed',
      };

      const prompt = generateFeatureFailurePrompt(minimalTestCase, []);
      expect(prompt).toContain('# ❌ [FEATURE TEST FAILURE] FT-MIN-001: Minimal Test Case');
      expect(prompt).toContain('- _No specific criteria marked as failed (general failure)._');
      expect(prompt).toContain('## 📋 Interactive Reproduction Steps');
      expect(prompt).not.toContain('## ⚙️ Initial State Preset');
      expect(prompt).not.toContain('## 📝 Tester Observations');
    });

    it('correctly serializes complex, deeply nested statePreset JSON and formatted observations', () => {
      const complexTestCase: FeatureTestCase = {
        id: 'FT-COMPLEX-01',
        title: 'Complex State Preset Test',
        description: 'Deeply nested state verification',
        date: '2026-08-23',
        version: 'v2.0',
        category: 'diagnostic',
        targetRoute: '/ab-test',
        targetComponent: 'AbTestPage',
        statePreset: {
          user: { name: 'Ada Lovelace', level: 7, preferences: { theme: 'dark', audio: true } },
          activeMatrix: [[1, 2], [3, 4]],
          flagActive: true,
          nullVal: null,
        },
        interactiveSteps: [
          { stepNumber: 1, instruction: 'Step 1 instructions', expectedObservation: 'Step 1 observation' },
          { stepNumber: 2, instruction: 'Step 2 instructions', expectedObservation: 'Step 2 observation' },
        ],
        acceptanceCriteria: [
          { id: 'AC-1', text: 'Criterion 1' },
          { id: 'AC-2', text: 'Criterion 2' },
        ],
        status: 'failed',
      };

      const failedCriteria = ['Criterion 1', 'Criterion 2'];
      const notes = 'Observed unexpected re-render at frame 60.\nStack trace: Error at AbTestPage.tsx:42';

      const prompt = generateFeatureFailurePrompt(complexTestCase, failedCriteria, notes);

      expect(prompt).toContain('## 🚨 Failed Acceptance Criteria');
      expect(prompt).toContain('- [x] **FAILED:** Criterion 1');
      expect(prompt).toContain('- [x] **FAILED:** Criterion 2');
      expect(prompt).toContain('## ⚙️ Initial State Preset');
      expect(prompt).toContain('"Ada Lovelace"');
      expect(prompt).toContain('"theme": "dark"');
      expect(prompt).toContain('## 📝 Tester Observations');
      expect(prompt).toContain('Observed unexpected re-render at frame 60.');
    });
  });

  describe('Adversarial Test Suite 4: Large Scale Batch Report Stress', () => {
    it('accurately computes summary metrics for 300 notes across all 6 categories and 4 statuses', () => {
      const categories: DevNoteCategory[] = ['bug', 'feature', 'ux', 'question_content', 'performance', 'general'];
      const statuses: DevNoteStatus[] = ['open', 'in_progress', 'resolved', 'archived'];
      const priorities: DevNotePriority[] = ['low', 'medium', 'high', 'critical'];

      const notes: DevNote[] = [];
      for (let i = 0; i < 300; i++) {
        notes.push({
          id: `batch_note_${i}`,
          title: `Batch Note ${i}`,
          description: `Description for note ${i}`,
          category: categories[i % categories.length],
          priority: priorities[i % priorities.length],
          status: statuses[i % statuses.length],
          createdAt: '2026-08-23T12:00:00.000Z',
          updatedAt: '2026-08-23T12:00:00.000Z',
          route: '/dev',
        });
      }

      // Expected counts:
      // 300 total
      // categories: 300 / 6 = 50 of each
      // statuses: 300 / 4 = 75 of each
      const report = generateBatchMarkdownReport(notes);

      expect(report).toContain('| **Total Logged Notes** | 300 |');
      expect(report).toContain('| 🔴 Open | 75 |');
      expect(report).toContain('| 🟡 In Progress | 75 |');
      expect(report).toContain('| 🟢 Resolved | 75 |');
      expect(report).toContain('| ⚪ Archived | 75 |');
      expect(report).toContain('| 🐛 Bugs | 50 |');
      expect(report).toContain('| ✨ Features | 50 |');
      expect(report).toContain('| 🎨 UX / UI | 50 |');
      expect(report).toContain('| 📖 Question Content | 50 |');
      expect(report).toContain('| ⚡ Performance | 50 |');
      expect(report).toContain('| 📝 General | 50 |');
    });

    it('accurately compiles feature matrix table for 40 test cases across all status types', () => {
      const testCases: FeatureTestCase[] = [];
      const statuses: FeatureTestStatus[] = ['untested', 'passed', 'failed', 'needs_revision'];
      const testCategories: FeatureTestCategory[] = [
        'accessibility',
        'diagnostic',
        'labs',
        'practice',
        'sync',
        'dev_workbench',
        'gamification',
      ];

      for (let i = 0; i < 40; i++) {
        testCases.push({
          id: `FT-TEST-${i}`,
          title: `Feature Scenario ${i}`,
          description: `Desc ${i}`,
          date: '2026-08-23',
          version: '1.0',
          category: testCategories[i % testCategories.length],
          targetRoute: '/math',
          targetComponent: 'QuestionRenderer',
          interactiveSteps: [],
          acceptanceCriteria: [],
          status: statuses[i % statuses.length],
        });
      }

      const report = generateBatchMarkdownReport([], testCases);

      expect(report).toContain('**Total Test Scenarios:** 40 | **Passed:** 10 | **Failed:** 10 | **Needs Revision:** 10 | **Untested:** 10');
      expect(report).toContain('| `FT-TEST-0` | Feature Scenario 0 | `accessibility` | `/math` | ⚪ Untested |');
      expect(report).toContain('| `FT-TEST-1` | Feature Scenario 1 | `diagnostic` | `/math` | 🟢 Passed |');
      expect(report).toContain('| `FT-TEST-2` | Feature Scenario 2 | `labs` | `/math` | 🔴 Failed |');
      expect(report).toContain('| `FT-TEST-3` | Feature Scenario 3 | `practice` | `/math` | 🟡 Needs Revision |');
    });
  });
});
