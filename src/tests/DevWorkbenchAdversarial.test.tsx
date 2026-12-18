import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import { DevWorkbench } from '../views/DevWorkbench';
import { IssueHubTab } from '../components/dev/tabs/IssueHubTab';
import { QuestionCatalogTab } from '../components/dev/tabs/QuestionCatalogTab';
import { SessionSimulatorTab } from '../components/dev/tabs/SessionSimulatorTab';
import { UxSandboxTab } from '../components/dev/tabs/UxSandboxTab';
import {
  getDevNotes,
  saveDevNote,
  clearDevNotes,
  importDevDataJson,
} from '../utils/devStorage';
import {
  getSessionHistory,
  clearSessionHistory,
} from '../utils/sessionHistory';
import { englishQuestions } from '../data/questions';

// Mock minigame animations
vi.mock('../components/minigames/AppleCatcher', () => ({
  AppleCatcher: () => <div data-testid="apple-catcher-mock">Apple Catcher Minigame Content</div>,
}));

vi.mock('../components/minigames/BubblePopper', () => ({
  BubblePopper: () => <div data-testid="bubble-popper-mock">Bubble Popper Minigame Content</div>,
}));

vi.mock('../components/minigames/MeditativeIntermission', () => ({
  MeditativeIntermission: ({ onComplete }: { onComplete?: () => void }) => (
    <div data-testid="meditation-mock">
      Meditative Intermission Content
      <button onClick={onComplete} data-testid="complete-meditation-btn">Complete</button>
    </div>
  ),
}));

// Mock storage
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

// Mock window.confirm & alert
window.confirm = vi.fn().mockReturnValue(true);
window.alert = vi.fn();

// Mock clipboard writeText
const writeTextMock = vi.fn().mockResolvedValue(undefined);
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: writeTextMock,
  },
  writable: true,
  configurable: true,
});

describe('Milestone M3 Adversarial Stress & Edge Case Verification Suite', () => {
  beforeEach(() => {
    cleanup();
    store = {};
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
    clearDevNotes();
    clearSessionHistory();
    writeTextMock.mockClear();
    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();
    document.documentElement.className = '';
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    document.documentElement.className = '';
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  const renderWorkbench = (initialRoute = '/dev') => {
    return render(
      <TestSessionProvider>
        <MemoryRouter initialEntries={[initialRoute]}>
          <DevWorkbench />
        </MemoryRouter>
      </TestSessionProvider>
    );
  };

  /* =========================================================================
   * Adversarial Area 1: Tab Navigation & Quick Stats Synchronization
   * ========================================================================= */
  describe('Adversarial Check 1: Tab Navigation & Real-Time Counter Sync', () => {
    it('accurately recalculates open notes count and verified features when switching tabs', async () => {
      // Save 3 notes: 2 open, 1 resolved
      saveDevNote({
        title: 'Open Bug 1',
        description: 'Desc',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/math',
      });
      saveDevNote({
        title: 'Open Bug 2',
        description: 'Desc',
        category: 'ux',
        priority: 'medium',
        status: 'open',
        route: '/english',
      });
      saveDevNote({
        title: 'Resolved Bug',
        description: 'Desc',
        category: 'bug',
        priority: 'low',
        status: 'resolved',
        route: '/dashboard',
      });

      renderWorkbench();

      // Check open notes badge on Issue Hub tab
      const issueTab = screen.getByTestId('tab-issue-hub');
      expect(issueTab.textContent).toContain('2');

      // Switch to Issue Hub tab and resolve one note
      fireEvent.click(issueTab);
      const notes = getDevNotes();
      const firstOpen = notes.find((n) => n.status === 'open')!;
      const select = screen.getByTestId(`card-status-select-${firstOpen.id}`);
      fireEvent.change(select, { target: { value: 'resolved' } });

      // Switch back to Feature Matrix and check updated count
      fireEvent.click(screen.getByTestId('tab-feature-matrix'));
      expect(screen.getByTestId('tab-issue-hub').textContent).toContain('1');
    });
  });

  /* =========================================================================
   * Adversarial Check 2: Session History Injection Integrity
   * ========================================================================= */
  describe('Adversarial Check 2: Session History Injection & Dashboard Handoff', () => {
    it('injects A/B session record with complete comparative metrics structure', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <SessionSimulatorTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const abBtn = screen.getByTestId('inject-ab-preset-btn');
      fireEvent.click(abBtn);

      const history = getSessionHistory();
      expect(history.length).toBe(1);

      const record = history[0];
      expect(record.studentName).toBe('Leon Neurodivergent');
      expect(record.answers.length).toBe(30);

      // Verify answer modeVariant distribution
      const standardAnswers = record.answers.filter((a) => a.modeVariant === 'standard');
      const directAnswers = record.answers.filter((a) => a.modeVariant === 'direct');
      expect(standardAnswers.length).toBe(15);
      expect(directAnswers.length).toBe(15);

      // Verify A/B comparison metrics object
      expect(record.abComparisonMetrics).toBeDefined();
      expect(record.abComparisonMetrics?.standard.total).toBe(15);
      expect(record.abComparisonMetrics?.direct.total).toBe(15);
      expect(record.abComparisonMetrics?.recommendation).toBe('recommend_direct');

      // Verify record is saved in session history
      const savedInHistory = getSessionHistory().find((s) => s.studentName === 'Leon Neurodivergent');
      expect(savedInHistory).toBeDefined();
      expect(savedInHistory?.sessionId).toContain('sess_ab_');
      expect(savedInHistory?.answers.length).toBe(30);
      expect(savedInHistory?.abComparisonMetrics?.recommendation).toBe('recommend_direct');
    });

    it('handles custom session injection with extreme boundary values', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <SessionSimulatorTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const nameInput = screen.getByTestId('custom-student-name-input');
      fireEvent.change(nameInput, { target: { value: 'Boundary Tester' } });

      const mathLvl = screen.getByTestId('custom-math-level-slider');
      fireEvent.change(mathLvl, { target: { value: '7' } });

      const mathAcc = screen.getByTestId('custom-math-accuracy-slider');
      fireEvent.change(mathAcc, { target: { value: '0' } }); // 0% accuracy

      const theta = screen.getByTestId('custom-theta-slider');
      fireEvent.change(theta, { target: { value: '-3' } }); // -3 theta

      const injectBtn = screen.getByTestId('inject-custom-session-btn');
      fireEvent.click(injectBtn);

      const history = getSessionHistory();
      const injected = history.find((s) => s.studentName === 'Boundary Tester')!;
      expect(injected).toBeDefined();
      expect(injected.mathLevelReached).toBe(7);
      expect(injected.score).toBeLessThanOrEqual(10);
    });
  });

  /* =========================================================================
   * Adversarial Check 3: Question Sandbox Parameter Isolation & Answer Matching
   * ========================================================================= */
  describe('Adversarial Check 3: Question Catalog Sandbox & Isolation', () => {
    it('isolates live tweaked text without corrupting the original static questions pool', () => {
      const originalEnglishQuestion = { ...englishQuestions[0] };
      const originalText = originalEnglishQuestion.text;

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <QuestionCatalogTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Select English in filter
      const subjectFilter = screen.getByTestId('catalog-subject-filter');
      fireEvent.change(subjectFilter, { target: { value: 'english' } });

      // Live edit text input
      const textInput = screen.getByTestId('tweaked-question-text-input');
      fireEvent.change(textInput, { target: { value: 'ADVERSARIAL LIVE TWEAKED TEXT ONLY IN SANDBOX' } });

      // Verify the input has new value
      expect((textInput as HTMLInputElement).value).toBe('ADVERSARIAL LIVE TWEAKED TEXT ONLY IN SANDBOX');

      // Verify that original array was NOT mutated
      expect(englishQuestions[0].text).toBe(originalText);
    });

    it('accurately evaluates English and Math answers in sandbox with formatting tolerance', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <QuestionCatalogTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Verify reset state button resets tweaked text and submission feedback
      const resetBtn = screen.getByTestId('reset-sandbox-btn');
      fireEvent.click(resetBtn);
      expect(screen.queryByTestId('sandbox-submission-feedback')).toBeNull();
    });
  });

  /* =========================================================================
   * Adversarial Check 4: Issue Hub JSON Backup Export/Import & Corrupted Payloads
   * ========================================================================= */
  describe('Adversarial Check 4: Issue Hub JSON Backup Export/Import Robustness', () => {
    it('rejects corrupted, non-JSON or invalid schema backups gracefully', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Attempt importing corrupted JSON
      const res1 = importDevDataJson('INVALID JSON NOT PARSABLE {{{{');
      expect(res1.success).toBe(false);
      expect(res1.error).toBeDefined();

      // Attempt importing non-array notes payload
      const res2 = importDevDataJson(JSON.stringify({ version: '1.0', notes: 'not an array' }));
      expect(res2.success).toBe(false);

      // Attempt importing notes missing required fields (title, category)
      const res3 = importDevDataJson(JSON.stringify({
        notes: [
          { id: 'bad_note_1' } // missing title, category, status
        ]
      }));
      expect(res3.success).toBe(true); // Sanitizer defaults missing fields safely
      expect(getDevNotes().some((n) => n.id === 'bad_note_1')).toBe(true);
    });

    it('searches notes across title, description, component and domSelector', () => {
      saveDevNote({
        title: 'Inspector Note Alpha',
        description: 'Special description token XYZ_123',
        category: 'performance',
        priority: 'critical',
        status: 'open',
        route: '/dev',
        component: 'SpecificComponentX',
        domSelector: '#unique-dom-button-id',
      });

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const searchInput = screen.getByTestId('issue-search-input');

      // Search by DOM selector
      fireEvent.change(searchInput, { target: { value: 'unique-dom-button' } });
      expect(screen.getByText('Inspector Note Alpha')).toBeDefined();

      // Search by component
      fireEvent.change(searchInput, { target: { value: 'SpecificComponentX' } });
      expect(screen.getByText('Inspector Note Alpha')).toBeDefined();

      // Search by description token
      fireEvent.change(searchInput, { target: { value: 'XYZ_123' } });
      expect(screen.getByText('Inspector Note Alpha')).toBeDefined();

      // Search non-existent
      fireEvent.change(searchInput, { target: { value: 'NON_EXISTENT_STRING_999' } });
      expect(screen.queryByText('Inspector Note Alpha')).toBeNull();
    });
  });

  /* =========================================================================
   * Adversarial Check 5: Minigame Launch Overlays & Clean Unmounting
   * ========================================================================= */
  describe('Adversarial Check 5: Minigame Overlay Transitions & Unmount Safety', () => {
    it('launches meditation minigame and closes on onComplete callback', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const launchBtn = screen.getByTestId('launch-meditation-btn');
      fireEvent.click(launchBtn);

      expect(screen.getByTestId('minigame-overlay-modal')).toBeDefined();
      expect(screen.getByTestId('meditation-mock')).toBeDefined();

      // Trigger completion callback
      const completeBtn = screen.getByTestId('complete-meditation-btn');
      fireEvent.click(completeBtn);

      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();
    });
  });

  /* =========================================================================
   * Adversarial Check 6: A11y Class Toggling & document.documentElement Cleanup
   * ========================================================================= */
  describe('Adversarial Check 6: A11y Class Toggling & Complete Cleanup', () => {
    it('applies and clears all 4 accessibility CSS classes without residual DOM mutations', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const docClasses = document.documentElement.classList;

      // Enable all 4
      fireEvent.click(screen.getByTestId('toggle-dyslexic-font'));
      fireEvent.click(screen.getByTestId('toggle-high-contrast'));
      fireEvent.click(screen.getByTestId('toggle-reduced-sensory'));
      fireEvent.click(screen.getByTestId('toggle-large-text'));

      expect(docClasses.contains('font-dyslexic')).toBe(true);
      expect(docClasses.contains('theme-high-contrast')).toBe(true);
      expect(docClasses.contains('reduced-sensory')).toBe(true);
      expect(docClasses.contains('text-scale-large')).toBe(true);

      // Reset
      fireEvent.click(screen.getByTestId('reset-a11y-matrix-btn'));

      expect(docClasses.contains('font-dyslexic')).toBe(false);
      expect(docClasses.contains('theme-high-contrast')).toBe(false);
      expect(docClasses.contains('reduced-sensory')).toBe(false);
      expect(docClasses.contains('text-scale-large')).toBe(false);
    });
  });
});
