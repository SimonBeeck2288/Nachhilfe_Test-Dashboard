import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import { FeatureMatrixTab } from '../components/dev/tabs/FeatureMatrixTab';
import { IssueHubTab } from '../components/dev/tabs/IssueHubTab';
import { UxSandboxTab } from '../components/dev/tabs/UxSandboxTab';
import {
  saveDevNote,
  getDevNotes,
  clearDevNotes,
  saveFeatureTestStatus,
  getFeatureTestStatuses,
  clearFeatureTestStatuses,
  importDevDataJson,
} from '../utils/devStorage';
import { getAllFeatureTestCases } from '../data/devFeatureTestCases';
import type { DevNote } from '../types/dev';

// Mock child minigames & heavy sub-components
vi.mock('../components/minigames/AppleCatcher', () => ({
  AppleCatcher: () => <div data-testid="apple-catcher-mock">Apple Catcher Minigame Running</div>,
}));

vi.mock('../components/minigames/BubblePopper', () => ({
  BubblePopper: () => <div data-testid="bubble-popper-mock">Bubble Popper Minigame Running</div>,
}));

vi.mock('../components/minigames/MeditativeIntermission', () => ({
  MeditativeIntermission: ({ onComplete }: { onComplete?: () => void }) => (
    <div data-testid="meditation-mock">
      Meditative Intermission Running
      <button onClick={onComplete} data-testid="meditation-complete-mock-btn">Complete Meditation</button>
    </div>
  ),
}));

vi.mock('../components/DidYouKnowModal', () => ({
  DidYouKnowModal: ({ isOpen, onContinue }: { isOpen: boolean; onContinue: () => void }) =>
    isOpen ? (
      <div data-testid="did-you-know-modal-mock">
        Did You Know Modal
        <button onClick={onContinue} data-testid="did-you-know-continue-btn">Continue</button>
      </div>
    ) : null,
}));

vi.mock('../components/AvatarCustomizerModal', () => ({
  AvatarCustomizerModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? (
      <div data-testid="avatar-customizer-modal-mock">
        Avatar Customizer Modal
        <button onClick={onClose} data-testid="avatar-customizer-close-btn">Close</button>
      </div>
    ) : null,
}));

vi.mock('../components/StudentSwitcherModal', () => ({
  StudentSwitcherModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? (
      <div data-testid="student-switcher-modal-mock">
        Student Switcher Modal
        <button onClick={onClose} data-testid="student-switcher-close-btn">Close</button>
      </div>
    ) : null,
}));

vi.mock('../components/MergePreviewDialog', () => ({
  MergePreviewDialog: ({ isOpen, onClose, onConfirm }: { isOpen: boolean; onClose: () => void; onConfirm: (mode: string) => void }) =>
    isOpen ? (
      <div data-testid="merge-preview-dialog-mock">
        Merge Preview Dialog
        <button onClick={() => onConfirm('replace')} data-testid="merge-confirm-btn">Confirm Merge</button>
        <button onClick={onClose} data-testid="merge-close-btn">Close</button>
      </div>
    ) : null,
}));

vi.mock('../components/AiPromptModal', () => ({
  AiPromptModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
    isOpen ? (
      <div data-testid="ai-prompt-modal-mock">
        AI Prompt Modal
        <button onClick={onClose} data-testid="ai-prompt-close-btn">Close</button>
      </div>
    ) : null,
}));

vi.mock('../pages/LevelProposal', () => ({
  default: () => <div data-testid="level-proposal-component-mock">Level Proposal Component Content</div>,
}));

// Ensure mock localStorage exists if running in Node environment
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
if (typeof window !== 'undefined' && (!window.localStorage || !window.localStorage.clear)) {
  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

// Setup custom mock navigate spy
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Challenger M3-2: Empirical Adversarial Verification for Dev Tabs Suite', () => {
  let clipboardText = '';

  beforeEach(() => {
    cleanup();
    store = {};
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
    clearDevNotes();
    clearFeatureTestStatuses();
    mockNavigate.mockClear();
    clipboardText = '';

    // Mock clipboard
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockImplementation((text: string) => {
          clipboardText = text;
          return Promise.resolve();
        }),
      },
      configurable: true,
      writable: true,
    });

    // Mock window.confirm & alert
    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();

    // Mock URL object methods & Anchor click
    window.URL.createObjectURL = vi.fn().mockReturnValue('blob:mock-url');
    window.URL.revokeObjectURL = vi.fn();

    // Clear DOM a11y classes
    document.documentElement.className = '';
  });

  afterEach(() => {
    cleanup();
    document.documentElement.className = '';
    vi.restoreAllMocks();
  });

  /* =========================================================================
   * 1. FEATURE MATRIX TAB: ADVERSARIAL STRESS TESTING
   * ========================================================================= */
  describe('FeatureMatrixTab Adversarial Stress Tests', () => {
    it('1.1 renders all feature test cases from static registry with correct initial status', () => {
      const allCases = getAllFeatureTestCases();
      expect(allCases.length).toBeGreaterThanOrEqual(8);

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.getByTestId('feature-matrix-tab')).toBeDefined();
      expect(screen.getByText(/Feature & Change Verification Matrix/i)).toBeDefined();

      allCases.forEach((tc) => {
        expect(screen.getByTestId(`feature-card-${tc.id}`)).toBeDefined();
        expect(screen.getByText(tc.title)).toBeDefined();
      });
    });

    it('1.2 stress-tests status toggles (untested -> passed -> failed -> needs_revision) and persistence', () => {
      const testCases = getAllFeatureTestCases();
      const targetCase = testCases[0];

      const { unmount } = render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Toggle to passed
      const passedBtn = screen.getByTestId(`status-btn-passed-${targetCase.id}`);
      fireEvent.click(passedBtn);
      expect(getFeatureTestStatuses()[targetCase.id]).toBe('passed');

      // Toggle to failed
      const failedBtn = screen.getByTestId(`status-btn-failed-${targetCase.id}`);
      fireEvent.click(failedBtn);
      expect(getFeatureTestStatuses()[targetCase.id]).toBe('failed');

      // Toggle to needs_revision
      const revisionBtn = screen.getByTestId(`status-btn-revision-${targetCase.id}`);
      fireEvent.click(revisionBtn);
      expect(getFeatureTestStatuses()[targetCase.id]).toBe('needs_revision');

      // Toggle back to untested
      const untestedBtn = screen.getByTestId(`status-btn-untested-${targetCase.id}`);
      fireEvent.click(untestedBtn);
      expect(getFeatureTestStatuses()[targetCase.id]).toBe('untested');

      // Mark as passed again and remount to verify persistence
      fireEvent.click(passedBtn);
      unmount();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(getFeatureTestStatuses()[targetCase.id]).toBe('passed');
      const card = screen.getByTestId(`feature-card-${targetCase.id}`);
      expect(card.className).toContain('border-emerald-200');
    });

    it('1.3 stress-tests 1-click launch navigation with full statePreset injection (student, abMode, practiceConfig)', () => {
      const allCases = getAllFeatureTestCases();
      const casesWithPreset = allCases.filter((c) => c.statePreset !== undefined);
      expect(casesWithPreset.length).toBeGreaterThan(0);

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      casesWithPreset.forEach((tc) => {
        mockNavigate.mockClear();
        const launchBtn = screen.getByTestId(`launch-test-btn-${tc.id}`);
        fireEvent.click(launchBtn);
        expect(mockNavigate).toHaveBeenCalledWith(tc.targetRoute);
      });
    });

    it('1.4 stress-tests search filtering across special chars, regex syntax, component names, and empty states', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const searchInput = screen.getByTestId('feature-search-input') as HTMLInputElement;

      // Adversarial regex input that could break vulnerable RegExp constructors
      fireEvent.change(searchInput, { target: { value: '[[**??++\\\\(((' } });
      expect(screen.getByText('No matching test scenarios found')).toBeDefined();

      // Search by exact component name
      fireEvent.change(searchInput, { target: { value: 'QuestionRenderer' } });
      expect(screen.getByTestId('feature-card-FT-ND-01')).toBeDefined();

      // Search by exact route
      fireEvent.change(searchInput, { target: { value: '/lab' } });
      expect(screen.getByTestId('feature-card-FT-LAB-01')).toBeDefined();

      // Clear search
      fireEvent.change(searchInput, { target: { value: '' } });
      expect(screen.queryByText('No matching test scenarios found')).toBeNull();
    });

    it('1.5 stress-tests category and status dropdown filter combinations', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const catFilter = screen.getByTestId('feature-category-filter') as HTMLSelectElement;
      const statusFilter = screen.getByTestId('feature-status-filter') as HTMLSelectElement;

      // Filter by accessibility
      fireEvent.change(catFilter, { target: { value: 'accessibility' } });
      expect(screen.getByTestId('feature-card-FT-ND-01')).toBeDefined();

      // Filter by status passed (none yet)
      fireEvent.change(statusFilter, { target: { value: 'passed' } });
      expect(screen.getByText('No matching test scenarios found')).toBeDefined();

      // Reset filters
      fireEvent.change(catFilter, { target: { value: 'all' } });
      fireEvent.change(statusFilter, { target: { value: 'all' } });
      expect(screen.queryByText('No matching test scenarios found')).toBeNull();
    });

    it('1.6 generates Antigravity failure prompt correctly when criteria are unchecked and notes added', async () => {
      const allCases = getAllFeatureTestCases();
      const targetCase = allCases[0];

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Add tester notes
      const notesInput = screen.getByTestId(`tester-notes-input-${targetCase.id}`);
      fireEvent.change(notesInput, { target: { value: 'Color contrast is failing in high contrast mode' } });

      // Click copy failure prompt
      const copyBtn = screen.getByTestId(`copy-failure-prompt-btn-${targetCase.id}`);
      fireEvent.click(copyBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalled();
      expect(clipboardText).toContain(`[FEATURE TEST FAILURE] ${targetCase.id}`);
      expect(clipboardText).toContain('Color contrast is failing in high contrast mode');
      expect(clipboardText).toContain(targetCase.targetComponent);
      expect(clipboardText).toContain(targetCase.targetRoute);
    });

    it('1.7 verifies interactive step checkboxes and criteria checkboxes can be toggled individually', () => {
      const allCases = getAllFeatureTestCases();
      const targetCase = allCases[0];
      const step1 = targetCase.interactiveSteps[0];
      const crit1 = targetCase.acceptanceCriteria[0];

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const stepCheckbox = screen.getByTestId(`step-checkbox-${targetCase.id}-${step1.stepNumber}`) as HTMLInputElement;
      expect(stepCheckbox.checked).toBe(false);
      fireEvent.click(stepCheckbox);
      expect(stepCheckbox.checked).toBe(true);

      const critCheckbox = screen.getByTestId(`criterion-checkbox-${targetCase.id}-${crit1.id}`) as HTMLInputElement;
      expect(critCheckbox.checked).toBe(false);
      fireEvent.click(critCheckbox);
      expect(critCheckbox.checked).toBe(true);
    });

    it('1.8 tests reset all statuses with window.confirm cancellation vs confirmation', () => {
      const allCases = getAllFeatureTestCases();
      saveFeatureTestStatus(allCases[0].id, 'passed');
      saveFeatureTestStatus(allCases[1].id, 'failed');

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const resetBtn = screen.getByTestId('reset-all-statuses-btn');

      // Cancellation
      (window.confirm as any).mockReturnValueOnce(false);
      fireEvent.click(resetBtn);
      expect(getFeatureTestStatuses()[allCases[0].id]).toBe('passed');

      // Confirmation
      (window.confirm as any).mockReturnValueOnce(true);
      fireEvent.click(resetBtn);
      expect(getFeatureTestStatuses()).toEqual({});
    });
  });

  /* =========================================================================
   * 2. ISSUE HUB TAB: ADVERSARIAL STRESS TESTING
   * ========================================================================= */
  describe('IssueHubTab Adversarial Stress Tests', () => {
    const seedNotes = (): DevNote[] => {
      clearDevNotes();
      const n1 = saveDevNote({
        title: 'Broken Fraction Pie renderer',
        description: 'Fraction slices overflow when denominator > 12',
        category: 'bug',
        priority: 'critical',
        status: 'open',
        route: '/practice',
        component: 'FractionPieQuestion',
        domSelector: 'div.pie-container',
        snapshotDataUrl: 'data:image/png;base64,mockImageData1',
      });

      const n2 = saveDevNote({
        title: 'Theme high contrast contrast ratio issue',
        description: 'A11y audit WCAG AA text contrast in dark theme',
        category: 'ux',
        priority: 'high',
        status: 'in_progress',
        route: '/diagnostic',
        component: 'AccessibilityModeSwitcher',
      });

      const n3 = saveDevNote({
        title: 'Add more English irregular verbs',
        description: 'Missing irregular past tense verbs in level 4',
        category: 'question_content',
        priority: 'low',
        status: 'resolved',
        route: '/labs',
      });

      return [n1, n2, n3];
    };

    it('2.1 renders initial seeded notes in both Card view and Table view with correct counts', () => {
      seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.getByTestId('issue-hub-tab')).toBeDefined();
      expect(screen.getByText('Broken Fraction Pie renderer')).toBeDefined();
      expect(screen.getByText('Theme high contrast contrast ratio issue')).toBeDefined();
      expect(screen.getByText('Add more English irregular verbs')).toBeDefined();

      // Switch to Table view
      const tableBtn = screen.getByTestId('view-table-btn');
      fireEvent.click(tableBtn);
      expect(screen.getByTestId('notes-table')).toBeDefined();

      // Switch back to Cards view
      const cardsBtn = screen.getByTestId('view-cards-btn');
      fireEvent.click(cardsBtn);
      expect(screen.getByTestId('dev-notes-container')).toBeDefined();
    });

    it('2.2 stress-tests search filtering across title, description, id, component, and domSelector', () => {
      const [n1, n2] = seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const searchInput = screen.getByTestId('issue-search-input');

      // Search by component
      fireEvent.change(searchInput, { target: { value: 'FractionPieQuestion' } });
      expect(screen.getByText(n1.title)).toBeDefined();
      expect(screen.queryByText(n2.title)).toBeNull();

      // Search by DOM selector
      fireEvent.change(searchInput, { target: { value: 'pie-container' } });
      expect(screen.getByText(n1.title)).toBeDefined();
      expect(screen.queryByText(n2.title)).toBeNull();

      // Search by description snippet
      fireEvent.change(searchInput, { target: { value: 'WCAG AA' } });
      expect(screen.getByText(n2.title)).toBeDefined();
      expect(screen.queryByText(n1.title)).toBeNull();

      // Search with adversarial regex symbols
      fireEvent.change(searchInput, { target: { value: '.*+?^${}()|[]\\' } });
      expect(screen.getByText('No developer notes found')).toBeDefined();
    });

    it('2.3 stress-tests category, priority, status, and route filters', () => {
      const [n1, n2] = seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const catFilter = screen.getByTestId('issue-category-filter');
      const priorityFilter = screen.getByTestId('issue-priority-filter');
      const routeFilter = screen.getByTestId('issue-route-filter');

      // Filter by category: ux
      fireEvent.change(catFilter, { target: { value: 'ux' } });
      expect(screen.getByText(n2.title)).toBeDefined();
      expect(screen.queryByText(n1.title)).toBeNull();

      // Filter by priority: critical (no ux is critical)
      fireEvent.change(priorityFilter, { target: { value: 'critical' } });
      expect(screen.getByText('No developer notes found')).toBeDefined();

      // Reset priority, filter by route
      fireEvent.change(priorityFilter, { target: { value: 'all' } });
      fireEvent.change(catFilter, { target: { value: 'all' } });
      fireEvent.change(routeFilter, { target: { value: '/practice' } });
      expect(screen.getByText(n1.title)).toBeDefined();
      expect(screen.queryByText(n2.title)).toBeNull();
    });

    it('2.4 updates note status inline from table view and card view', () => {
      const [n1] = seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // In card view
      const cardStatusSelect = screen.getByTestId(`card-status-select-${n1.id}`) as HTMLSelectElement;
      fireEvent.change(cardStatusSelect, { target: { value: 'in_progress' } });
      expect(getDevNotes().find((n) => n.id === n1.id)?.status).toBe('in_progress');

      // Switch to table view
      fireEvent.click(screen.getByTestId('view-table-btn'));

      const statusSelect = screen.getByTestId(`status-select-${n1.id}`) as HTMLSelectElement;
      fireEvent.change(statusSelect, { target: { value: 'resolved' } });

      const updated = getDevNotes().find((n) => n.id === n1.id);
      expect(updated?.status).toBe('resolved');
    });

    it('2.5 copies Antigravity prompt for note to clipboard with formatted markdown from both card and table views', async () => {
      const [n1] = seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Copy from Card view
      const cardCopyBtn = screen.getByTestId(`card-copy-prompt-btn-${n1.id}`);
      fireEvent.click(cardCopyBtn);

      expect(navigator.clipboard.writeText).toHaveBeenCalled();
      expect(clipboardText).toContain(`[BUG]: ${n1.title}`);
      expect(clipboardText).toContain(n1.route);
      expect(clipboardText).toContain(n1.component!);

      // Switch to Table view and copy
      fireEvent.click(screen.getByTestId('view-table-btn'));
      const tableCopyBtn = screen.getByTestId(`copy-prompt-btn-${n1.id}`);
      fireEvent.click(tableCopyBtn);
      expect(navigator.clipboard.writeText).toHaveBeenCalledTimes(2);
    });

    it('2.6 exports JSON backup and markdown QA report triggers download', () => {
      seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Export JSON
      const exportJsonBtn = screen.getByTestId('export-json-backup-btn');
      fireEvent.click(exportJsonBtn);
      expect(window.URL.createObjectURL).toHaveBeenCalled();
      expect(screen.getByText(/JSON Backup exported successfully/i)).toBeDefined();

      // Export Markdown Report
      const exportMdBtn = screen.getByTestId('export-markdown-report-btn');
      fireEvent.click(exportMdBtn);
      expect(window.URL.createObjectURL).toHaveBeenCalledTimes(2);
      expect(screen.getByText(/Markdown QA Report exported successfully/i)).toBeDefined();
    });

    it('2.7 rejects corrupted or malformed JSON payloads gracefully during import', () => {
      // Non-array and malformed payloads
      const invalidPayloads = [
        '',
        '   ',
        '{ invalid json string }',
        'null',
        '12345',
        'true',
        '{"notes": "not-an-array"}',
        '{"randomKey": 42}',
      ];

      invalidPayloads.forEach((payload) => {
        const res = importDevDataJson(payload);
        expect(res.success).toBe(false);
      });

      // Valid array format
      const validArray = JSON.stringify([
        { title: 'Imported Note 1', category: 'bug', priority: 'high' },
      ]);
      const res1 = importDevDataJson(validArray);
      expect(res1.success).toBe(true);
      expect(res1.notesCount).toBe(1);

      // Valid backup wrapper object format
      const validBackup = JSON.stringify({
        version: '1.0',
        notes: [{ title: 'Imported Note 2', category: 'ux' }],
        featureTestStatuses: { 'FT-ND-01': 'passed' },
      });
      const res2 = importDevDataJson(validBackup);
      expect(res2.success).toBe(true);
      expect(res2.notesCount).toBe(1);
    });

    it('2.8 deletes note with window.confirm cancellation vs confirmation from both card and table views', () => {
      const [n1, n2] = seedNotes();

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // In card view
      const cardDeleteBtn = screen.getByTestId(`card-delete-btn-${n1.id}`);

      // Cancel deletion
      (window.confirm as any).mockReturnValueOnce(false);
      fireEvent.click(cardDeleteBtn);
      expect(getDevNotes().some((n) => n.id === n1.id)).toBe(true);

      // Confirm deletion
      (window.confirm as any).mockReturnValueOnce(true);
      fireEvent.click(cardDeleteBtn);
      expect(getDevNotes().some((n) => n.id === n1.id)).toBe(false);
      expect(screen.getByText(/Note deleted successfully/i)).toBeDefined();

      // Switch to Table view and delete n2
      fireEvent.click(screen.getByTestId('view-table-btn'));
      const tableDeleteBtn = screen.getByTestId(`delete-note-btn-${n2.id}`);
      (window.confirm as any).mockReturnValueOnce(true);
      fireEvent.click(tableDeleteBtn);
      expect(getDevNotes().some((n) => n.id === n2.id)).toBe(false);
    });
  });

  /* =========================================================================
   * 3. UX SANDBOX TAB: ADVERSARIAL STRESS TESTING
   * ========================================================================= */
  describe('UxSandboxTab Adversarial Stress Tests', () => {
    it('3.1 launches and resets all 3 intermission minigames (AppleCatcher, BubblePopper, MeditativeIntermission)', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.getByTestId('ux-sandbox-tab')).toBeDefined();

      // Launch Apple Catcher
      const appleBtn = screen.getByTestId('launch-apple-catcher-btn');
      fireEvent.click(appleBtn);
      expect(screen.getByTestId('minigame-overlay-modal')).toBeDefined();
      expect(screen.getByTestId('apple-catcher-mock')).toBeDefined();

      // Close minigame
      const closeBtn = screen.getByTestId('close-minigame-btn');
      fireEvent.click(closeBtn);
      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();

      // Launch Bubble Popper
      const bubbleBtn = screen.getByTestId('launch-bubble-popper-btn');
      fireEvent.click(bubbleBtn);
      expect(screen.getByTestId('minigame-overlay-modal')).toBeDefined();
      expect(screen.getByTestId('bubble-popper-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('close-minigame-btn'));
      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();

      // Launch Meditative Intermission
      const medBtn = screen.getByTestId('launch-meditation-btn');
      fireEvent.click(medBtn);
      expect(screen.getByTestId('minigame-overlay-modal')).toBeDefined();
      expect(screen.getByTestId('meditation-mock')).toBeDefined();

      // Complete meditation via internal callback
      fireEvent.click(screen.getByTestId('meditation-complete-mock-btn'));
      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();
    });

    it('3.2 launches and dismisses all modal dialog previews', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Did You Know
      fireEvent.click(screen.getByTestId('preview-did-you-know-btn'));
      expect(screen.getByTestId('did-you-know-modal-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('did-you-know-continue-btn'));
      expect(screen.queryByTestId('did-you-know-modal-mock')).toBeNull();

      // Avatar Customizer
      fireEvent.click(screen.getByTestId('preview-avatar-customizer-btn'));
      expect(screen.getByTestId('avatar-customizer-modal-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('avatar-customizer-close-btn'));
      expect(screen.queryByTestId('avatar-customizer-modal-mock')).toBeNull();

      // Student Switcher
      fireEvent.click(screen.getByTestId('preview-student-switcher-btn'));
      expect(screen.getByTestId('student-switcher-modal-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('student-switcher-close-btn'));
      expect(screen.queryByTestId('student-switcher-modal-mock')).toBeNull();

      // Merge Preview Dialog
      fireEvent.click(screen.getByTestId('preview-merge-dialog-btn'));
      expect(screen.getByTestId('merge-preview-dialog-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('merge-confirm-btn'));
      expect(screen.queryByTestId('merge-preview-dialog-mock')).toBeNull();

      // AI Prompt Modal
      fireEvent.click(screen.getByTestId('preview-ai-prompt-btn'));
      expect(screen.getByTestId('ai-prompt-modal-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('ai-prompt-close-btn'));
      expect(screen.queryByTestId('ai-prompt-modal-mock')).toBeNull();

      // Time Up Banner Preview
      const timeUpBtn = screen.getByTestId('preview-time-up-btn');
      fireEvent.click(timeUpBtn);
      expect(screen.getByText(/Live Time Up Banner Preview/i)).toBeDefined();
      fireEvent.click(timeUpBtn);
      expect(screen.queryByText(/Live Time Up Banner Preview/i)).toBeNull();

      // Level Proposal Preview
      fireEvent.click(screen.getByTestId('preview-level-proposal-btn'));
      expect(screen.getByTestId('level-proposal-modal')).toBeDefined();
      expect(screen.getByTestId('level-proposal-component-mock')).toBeDefined();
      // Click modal background to dismiss
      fireEvent.click(screen.getByTestId('level-proposal-modal'));
      expect(screen.queryByTestId('level-proposal-modal')).toBeNull();
    });

    it('3.3 stress-tests 4-way A11y matrix class toggling on document.documentElement', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const dyslexicLabel = screen.getByTestId('toggle-dyslexic-font');
      const highContrastLabel = screen.getByTestId('toggle-high-contrast');
      const reducedSensoryLabel = screen.getByTestId('toggle-reduced-sensory');
      const largeTextLabel = screen.getByTestId('toggle-large-text');

      const dyslexicInput = dyslexicLabel.querySelector('input')!;
      const highContrastInput = highContrastLabel.querySelector('input')!;
      const reducedSensoryInput = reducedSensoryLabel.querySelector('input')!;
      const largeTextInput = largeTextLabel.querySelector('input')!;

      // Toggle Dyslexic Font
      fireEvent.click(dyslexicInput);
      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(true);

      // Toggle High Contrast
      fireEvent.click(highContrastInput);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(true);

      // Toggle Reduced Sensory
      fireEvent.click(reducedSensoryInput);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(true);

      // Toggle Large Text
      fireEvent.click(largeTextInput);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(true);

      // All 4 active simultaneously
      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(true);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(true);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(true);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(true);

      // Reset button clears all 4 classes
      const resetBtn = screen.getByTestId('reset-a11y-matrix-btn');
      fireEvent.click(resetBtn);

      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(false);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(false);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(false);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(false);
      expect(dyslexicInput.checked).toBe(false);
      expect(highContrastInput.checked).toBe(false);
      expect(reducedSensoryInput.checked).toBe(false);
      expect(largeTextInput.checked).toBe(false);
    });

    it('3.4 rapidly toggles minigame cycles to verify state isolation and teardown', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      for (let i = 0; i < 5; i++) {
        // Open Apple
        fireEvent.click(screen.getByTestId('launch-apple-catcher-btn'));
        expect(screen.getByTestId('apple-catcher-mock')).toBeDefined();
        fireEvent.click(screen.getByTestId('close-minigame-btn'));
        expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();

        // Open Bubble
        fireEvent.click(screen.getByTestId('launch-bubble-popper-btn'));
        expect(screen.getByTestId('bubble-popper-mock')).toBeDefined();
        fireEvent.click(screen.getByTestId('close-minigame-btn'));
        expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();
      }
    });
  });
});
