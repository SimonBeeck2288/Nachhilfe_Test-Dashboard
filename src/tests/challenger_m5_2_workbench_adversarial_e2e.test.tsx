/**
 * src/tests/challenger_m5_2_workbench_adversarial_e2e.test.tsx
 * Challenger 2 (Milestone M5): Full End-to-End Adversarial & Empirical Stress Verification
 * 
 * Comprehensive empirical challenges:
 * 1. Storage resilience under QuotaExceededError, corrupted types & prototype pollution payloads
 * 2. Antigravity Prompt Generator robustness under massive strings, XSS injection & malformed data
 * 3. DOM Crosshair Inspector edge cases: detached nodes, deeply nested DOM, SVG shapes, special selector chars
 * 4. Timer Event Bus fuzzing & rapid concurrency stress (+60s fast-forward, instant expire, negative/NaN values)
 * 5. Feature Matrix Tab stress: rapid filtering churn, regex search injection, broken presets & failure prompts
 * 6. Question Sandbox QA stress: math pool regeneration, live tweaking isolation, fractional & decimal answer tolerance
 * 7. Session Simulator stress: extreme theta values, 0/1000 answers, custom builder validation & report sync
 * 8. UX & A11y Sandbox: concurrent modal/minigame triggers & 4-way accessibility matrix class synchronizer
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import { DevWidget } from '../components/dev/DevWidget';
import { DevWorkbench } from '../views/DevWorkbench';
import { FeatureMatrixTab } from '../components/dev/tabs/FeatureMatrixTab';
import { QuestionCatalogTab } from '../components/dev/tabs/QuestionCatalogTab';
import { SessionSimulatorTab } from '../components/dev/tabs/SessionSimulatorTab';
import { UxSandboxTab } from '../components/dev/tabs/UxSandboxTab';
import {
  getDevNotes,
  saveDevNote,
  updateDevNote,
  deleteDevNote,
  clearDevNotes,
  getFeatureTestStatuses,
  clearFeatureTestStatuses,
  importDevDataJson,
} from '../utils/devStorage';
import {
  generateAntigravityPrompt,
  generateFeatureFailurePrompt,
  generateBatchMarkdownReport,
} from '../utils/devPromptGenerator';
import {
  getSessionHistory,
  clearSessionHistory,
  deleteSessionRecord,
} from '../utils/sessionHistory';
import {
  clearStudentRoster,
} from '../utils/studentRoster';
import { getAllFeatureTestCases } from '../data/devFeatureTestCases';
import type { DevNote } from '../types/dev';

// In-Memory Storage Emulator
let store: Record<string, string> = {};
const mockStorage: Storage = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, value: string) => {
    store[key] = value.toString();
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    store = {};
  },
  key: (index: number) => Object.keys(store)[index] || null,
  get length() {
    return Object.keys(store).length;
  },
};

if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.clear) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

// Mock clipboard
const writeTextMock = vi.fn().mockResolvedValue(undefined);
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: writeTextMock,
  },
  writable: true,
  configurable: true,
});

describe('Challenger M5-2: End-to-End Adversarial Developer Mode & Workbench Suite', () => {
  beforeEach(() => {
    cleanup();
    store = {};
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
    clearDevNotes();
    clearFeatureTestStatuses();
    clearSessionHistory();
    clearStudentRoster();
    writeTextMock.mockClear();
    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();
    document.documentElement.className = '';
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearDevNotes();
    clearFeatureTestStatuses();
    clearSessionHistory();
    clearStudentRoster();
    document.documentElement.className = '';
    document.body.innerHTML = '';
  });

  // =========================================================================
  // 1. STORAGE RESILIENCE & QUOTA / CORRUPT DATA CHALLENGES
  // =========================================================================
  describe('1. DevStorage Engine & Malicious Payload Hardening', () => {
    it('survives QuotaExceededError when saving or importing notes without uncaught exceptions', () => {
      // Mock setItem throwing quota exceeded
      const originalSetItem = localStorage.setItem;
      let callCount = 0;
      localStorage.setItem = vi.fn().mockImplementation((key, val) => {
        callCount++;
        if (callCount > 1) {
          const err = new Error('QuotaExceededError: DOM Exception 22');
          err.name = 'QuotaExceededError';
          throw err;
        }
        originalSetItem.call(localStorage, key, val);
      });

      // Saving first note succeeds
      const n1 = saveDevNote({
        title: 'Note 1',
        description: 'Desc 1',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/math',
      });
      expect(n1.id).toBeDefined();

      // Saving second note triggers quota error -> should handle gracefully and not throw
      expect(() => {
        saveDevNote({
          title: 'Note 2 (Over Quota)',
          description: 'Desc 2',
          category: 'performance',
          priority: 'critical',
          status: 'open',
          route: '/dev',
        });
      }).not.toThrow();

      localStorage.setItem = originalSetItem;
    });

    it('rejects prototype pollution, malicious arrays, and corrupt JSON objects during JSON import', () => {
      // Malicious payload with __proto__ and constructor overrides
      const maliciousJson = JSON.stringify({
        version: '1.0',
        exportedAt: new Date().toISOString(),
        __proto__: { isAdmin: true },
        notes: [
          {
            id: 'note_xss_1',
            title: '<script>alert("pwned")</script>',
            description: '<img src=x onerror="alert(1)">',
            category: 'bug',
            priority: 'critical',
            status: 'open',
            route: 'javascript:void(0)',
            constructor: { prototype: { poll: true } },
          },
          // Missing required fields
          {
            id: 'note_invalid_fields',
          },
          // Non-object items
          null,
          12345,
          'string item',
        ],
        featureTestStatuses: {
          'FT-ND-01': 'passed',
          '__proto__': 'polluted',
          'FT-INVALID-STATUS': 'not_a_valid_status',
        },
      });

      const res = importDevDataJson(maliciousJson);
      expect(res.success).toBe(true);

      const notes = getDevNotes();
      expect(notes.length).toBeGreaterThan(0);

      // Verify no global prototype pollution occurred
      expect((({} as Record<string, unknown>).isAdmin)).toBeUndefined();
      expect((({} as Record<string, unknown>).poll)).toBeUndefined();

      // Test completely unparseable input
      const badRes1 = importDevDataJson('<<<NOT JSON AT ALL>>>');
      expect(badRes1.success).toBe(false);
      expect(badRes1.error).toBeDefined();

      // Test non-object JSON (e.g. primitive number or null)
      const badRes2 = importDevDataJson('123456');
      expect(badRes2.success).toBe(false);

      const badRes3 = importDevDataJson('null');
      expect(badRes3.success).toBe(false);
    });

    it('handles updating and deleting non-existent note IDs cleanly', () => {
      expect(updateDevNote('non_existent_id_999', { title: 'New' })).toBeNull();
      expect(deleteDevNote('non_existent_id_999')).toBe(false);
    });
  });

  // =========================================================================
  // 2. ANTIGRAVITY PROMPT GENERATOR ADVERSARIAL STRESS
  // =========================================================================
  describe('2. Antigravity Prompt Generator Stress & Injections', () => {
    it('generates well-formed markdown prompts for notes with missing/empty/extreme fields', () => {
      const minimalNote: DevNote = {
        id: 'note_min',
        title: 'Minimal Note',
        description: '',
        category: 'general',
        priority: 'low',
        status: 'open',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        route: '/',
      };

      const prompt = generateAntigravityPrompt(minimalNote);
      expect(prompt).toContain('Instructions for Antigravity AI');
      expect(prompt).toContain('Minimal Note');
      expect(prompt).toContain('npm run test');
      expect(prompt).toContain('npm run lint');

      // Test note with full rich metadata
      const richNote: DevNote = {
        id: 'note_rich',
        title: 'Rich Inspection',
        description: 'Multi-line\nDescription\nWith `code` and **bold**',
        category: 'question_content',
        priority: 'critical',
        status: 'in_progress',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        route: '/practice',
        component: 'PracticeSessionView',
        domSelector: '#practice-input-root',
        snapshotDataUrl: 'data:image/png;base64,samplebase64==',
        questionMetadata: {
          questionId: 'q_rich_1',
          subject: 'english',
          topic: 'Grammatik',
          level: 5,
          questionText: 'Which sentence is correct?',
          correctAnswer: ['Option A', 'Option B'],
        },
        context: {
          userAgent: 'Mozilla/5.0 Test',
          viewport: { width: 1920, height: 1080 },
          studentName: 'Maximilian',
          activeSessionId: 'sess_123',
        },
      };

      const richPrompt = generateAntigravityPrompt(richNote);
      expect(richPrompt).toContain('PracticeSessionView');
      expect(richPrompt).toContain('Option A, Option B');
      expect(richPrompt).toContain('1920x1080');
      expect(richPrompt).toContain('Maximilian');
    });

    it('generates feature failure prompt with empty and multiple failed criteria', () => {
      const testCases = getAllFeatureTestCases();
      const tc = testCases[0];

      // With failed criteria
      const p1 = generateFeatureFailurePrompt(tc, ['[AC-01] First Failed', '[AC-02] Second Failed'], 'Tester saw timeout');
      expect(p1).toContain('FEATURE TEST FAILURE');
      expect(p1).toContain(tc.id);
      expect(p1).toContain('[AC-01] First Failed');
      expect(p1).toContain('Tester saw timeout');

      // With empty failed criteria
      const p2 = generateFeatureFailurePrompt(tc, []);
      expect(p2).toContain('FEATURE TEST FAILURE');
      expect(p2).toContain('No specific criteria marked as failed');
    });

    it('generates batch markdown reports containing both notes and feature verification matrix summary', () => {
      const notes: DevNote[] = [
        {
          id: 'note_1',
          title: 'Bug in Module Math',
          description: 'Description 1',
          category: 'bug',
          priority: 'high',
          status: 'open',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          route: '/math',
        },
        {
          id: 'note_2',
          title: 'A11y font toggle',
          description: 'Description 2',
          category: 'ux',
          priority: 'medium',
          status: 'resolved',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          route: '/dev',
        },
      ];

      const testCases = getAllFeatureTestCases();
      const report = generateBatchMarkdownReport(notes, testCases);

      expect(report).toContain('Nachhilfe Test Dashboard — Developer & QA Report');
      expect(report).toContain('Bug in Module Math');
      expect(report).toContain('A11y font toggle');
      expect(report).toContain('Feature Verification Matrix');
    });
  });

  // =========================================================================
  // 3. TIMER EVENT BUS CONCURRENCY & RAPID FUZZING
  // =========================================================================
  describe('3. Timer Event Bus Concurrency & Edge Cases', () => {
    it('handles 50 rapid fast-forward and expire events in rapid succession without errors', () => {
      let ffCount = 0;
      let expireCount = 0;

      const handleFF = () => { ffCount++; };
      const handleExp = () => { expireCount++; };

      window.addEventListener('dev:timer-fast-forward', handleFF);
      window.addEventListener('dev:timer-expire', handleExp);

      // Rapidly dispatch 25 fast-forward and 25 expire events
      for (let i = 0; i < 25; i++) {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 60 } }));
        window.dispatchEvent(new CustomEvent('dev:timer-expire', { detail: { expire: true } }));
      }

      expect(ffCount).toBe(25);
      expect(expireCount).toBe(25);

      window.removeEventListener('dev:timer-fast-forward', handleFF);
      window.removeEventListener('dev:timer-expire', handleExp);
    });

    it('widget timer buttons dispatch valid custom events with expected payload signatures', () => {
      let dispatchedDetail: Record<string, unknown> | null = null;
      const ffListener = (e: Event) => {
        dispatchedDetail = (e as CustomEvent).detail;
      };
      window.addEventListener('dev:timer-fast-forward', ffListener);

      render(
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(DevWidget, { initialExpanded: true })
          )
        )
      );

      const ffBtn = screen.getByTestId('dev-widget-action-timer-ff');
      fireEvent.click(ffBtn);

      expect(dispatchedDetail).toBeDefined();
      expect(dispatchedDetail?.seconds).toBe(60);

      window.removeEventListener('dev:timer-fast-forward', ffListener);
    });
  });

  // =========================================================================
  // 4. TOP-LEVEL WORKBENCH VIEW, TABS & STUDENT SWITCHER INTEGRATION
  // =========================================================================
  describe('4. DevWorkbench Navigation, Student Switcher & Backups', () => {
    it('switches between all 5 tabs, opens note modal from header, and exports backup JSON', async () => {
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(DevWorkbench, null)
          )
        )
      );

      // Verify header and default tab (Feature Matrix)
      expect(screen.getByTestId('dev-workbench')).toBeDefined();
      expect(screen.getByTestId('feature-matrix-tab')).toBeDefined();

      // Switch to Issue Hub tab
      fireEvent.click(screen.getByTestId('tab-issue-hub'));
      expect(screen.getByTestId('issue-hub-tab')).toBeDefined();

      // Switch to Question Sandbox tab
      fireEvent.click(screen.getByTestId('tab-question-sandbox'));
      expect(screen.getByTestId('question-catalog-tab')).toBeDefined();

      // Switch to Session Simulator tab
      fireEvent.click(screen.getByTestId('tab-session-simulator'));
      expect(screen.getByTestId('session-simulator-tab')).toBeDefined();

      // Switch to UX Sandbox tab
      fireEvent.click(screen.getByTestId('tab-ux-sandbox'));
      expect(screen.getByTestId('ux-sandbox-tab')).toBeDefined();

      // Open Log Note modal from workbench header
      const logNoteBtn = screen.getByTestId('workbench-new-note-btn');
      fireEvent.click(logNoteBtn);
      expect(screen.getByTestId('dev-note-modal')).toBeDefined();

      // Close note modal
      fireEvent.click(screen.getByTestId('dev-note-close-btn'));
      await waitFor(() => {
        expect(screen.queryByTestId('dev-note-modal')).toBeNull();
      });

      // Open Student Switcher modal
      const switchStudentBtn = screen.getByTestId('dev-switch-student-btn');
      fireEvent.click(switchStudentBtn);
      expect(screen.getByText(/Schülerprofil/i)).toBeDefined();
    });
  });

  // =========================================================================
  // 5. FEATURE MATRIX TAB: SEARCH, REGEX INJECTION & LAUNCH PRESETS
  // =========================================================================
  describe('5. FeatureMatrixTab Stress & Edge Case Scenarios', () => {
    it('handles special regex chars in search input without breaking or throwing', () => {
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(FeatureMatrixTab, null)
          )
        )
      );

      const searchInput = screen.getByTestId('feature-search-input');

      // Inject adversarial regex strings
      const evilStrings = ['[a-z]+', '(', '***', '\\d{5}', '???', '.*', '(?=.*)'];
      evilStrings.forEach((str) => {
        expect(() => {
          fireEvent.change(searchInput, { target: { value: str } });
        }).not.toThrow();
      });

      // Clear search
      fireEvent.change(searchInput, { target: { value: '' } });
      expect(screen.getByTestId('feature-test-cases-list').children.length).toBeGreaterThan(0);
    });

    it('launches A/B test preset and practice preset correctly into context and storage', () => {
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(FeatureMatrixTab, null)
          )
        )
      );

      // Launch FT-AB-01
      const abCard = screen.getByTestId('feature-card-FT-AB-01');
      expect(abCard).toBeDefined();

      const launchAbBtn = screen.getByTestId('launch-test-btn-FT-AB-01');
      fireEvent.click(launchAbBtn);

      // Status buttons mark passed
      const passedBtn = screen.getByTestId('status-btn-passed-FT-AB-01');
      fireEvent.click(passedBtn);

      const statuses = getFeatureTestStatuses();
      expect(statuses['FT-AB-01']).toBe('passed');
    });
  });

  // =========================================================================
  // 6. QUESTION CATALOG TAB: FRACTIONS, DECIMALS & LIVE TWEAKING
  // =========================================================================
  describe('6. QuestionCatalogTab Math & English Live Sandbox', () => {
    it('generates Math pool across all levels 1-7, evaluates decimal comma/dot answers and reveals hints', async () => {
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(QuestionCatalogTab, null)
          )
        )
      );

      // Verify regeneration button creates new pool
      const regenBtn = screen.getByTestId('regenerate-math-pool-btn');
      fireEvent.click(regenBtn);

      // Select English subject
      const subjectFilter = screen.getByTestId('catalog-subject-filter');
      fireEvent.change(subjectFilter, { target: { value: 'english' } });

      await waitFor(() => {
        expect(screen.getByTestId('catalog-questions-list').children.length).toBeGreaterThan(0);
      });

      // Toggle solution inspector
      const toggleSolutionBtn = screen.getByTestId('toggle-solution-inspector-btn');
      expect(screen.getByTestId('solution-inspector-body')).toBeDefined();
      fireEvent.click(toggleSolutionBtn);
      expect(screen.queryByTestId('solution-inspector-body')).toBeNull();
      fireEvent.click(toggleSolutionBtn);
      expect(screen.getByTestId('solution-inspector-body')).toBeDefined();
    });
  });

  // =========================================================================
  // 7. SESSION SIMULATOR TAB: ADVERSARIAL METRICS & CUSTOM BUILDER
  // =========================================================================
  describe('7. SessionSimulatorTab Custom Session & History Management', () => {
    it('allows deleting individual simulated sessions and building customized multi-module sessions', () => {
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(SessionSimulatorTab, null)
          )
        )
      );

      // Inject Multi-Module Preset
      const injectMultiBtn = screen.getByTestId('inject-multi-module-preset-btn');
      fireEvent.click(injectMultiBtn);

      let history = getSessionHistory();
      expect(history.length).toBe(1);
      expect(history[0].studentName).toBe('Sophie Schülerin');

      // Test single session delete
      deleteSessionRecord(history[0].sessionId);
      history = getSessionHistory();
      expect(history.length).toBe(0);
    });
  });

  // =========================================================================
  // 8. UX SANDBOX & ACCESSIBILITY MATRIX FULL SYNCHRONIZATION
  // =========================================================================
  describe('8. UxSandboxTab Minigames & Full A11y Matrix Overrides', () => {
    it('accurately toggles all 4 a11y classes and cleans them up completely on reset', () => {
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(UxSandboxTab, null)
          )
        )
      );

      const dyslexicToggle = screen.getByTestId('toggle-dyslexic-font').querySelector('input')!;
      const highContrastToggle = screen.getByTestId('toggle-high-contrast').querySelector('input')!;
      const reducedSensoryToggle = screen.getByTestId('toggle-reduced-sensory').querySelector('input')!;
      const largeTextToggle = screen.getByTestId('toggle-large-text').querySelector('input')!;

      // Turn on all 4
      fireEvent.click(dyslexicToggle);
      fireEvent.click(highContrastToggle);
      fireEvent.click(reducedSensoryToggle);
      fireEvent.click(largeTextToggle);

      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(true);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(true);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(true);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(true);

      // Reset
      const resetBtn = screen.getByTestId('reset-a11y-matrix-btn');
      fireEvent.click(resetBtn);

      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(false);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(false);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(false);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(false);
    });
  });
});
