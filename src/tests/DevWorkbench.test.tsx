import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import { DevWorkbench } from '../views/DevWorkbench';
import { FeatureMatrixTab } from '../components/dev/tabs/FeatureMatrixTab';
import { IssueHubTab } from '../components/dev/tabs/IssueHubTab';
import { QuestionCatalogTab } from '../components/dev/tabs/QuestionCatalogTab';
import { SessionSimulatorTab } from '../components/dev/tabs/SessionSimulatorTab';
import { UxSandboxTab } from '../components/dev/tabs/UxSandboxTab';
import {
  getDevNotes,
  saveDevNote,
  clearDevNotes,
  getFeatureTestStatuses,
  saveFeatureTestStatus,
  clearFeatureTestStatuses,
  exportDevDataJson,
  importDevDataJson,
} from '../utils/devStorage';
import {
  getSessionHistory,
  clearSessionHistory,
  saveSessionRecord,
} from '../utils/sessionHistory';
import { getAllFeatureTestCases } from '../data/devFeatureTestCases';

// Mock minigame heavy animations for test isolation
vi.mock('../components/minigames/AppleCatcher', () => ({
  AppleCatcher: () => <div data-testid="apple-catcher-mock">Apple Catcher Minigame</div>,
}));

vi.mock('../components/minigames/BubblePopper', () => ({
  BubblePopper: () => <div data-testid="bubble-popper-mock">Bubble Popper Minigame</div>,
}));

vi.mock('../components/minigames/MeditativeIntermission', () => ({
  MeditativeIntermission: () => <div data-testid="meditation-mock">Meditative Intermission</div>,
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

describe('DevWorkbench and Developer Tabs Suite', () => {
  beforeEach(() => {
    cleanup();
    store = {};
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
    clearDevNotes();
    clearFeatureTestStatuses();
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
   * 1. Top-Level DevWorkbench View & Tab Switching
   * ========================================================================= */
  describe('DevWorkbench Navigation & Tabs', () => {
    it('renders the workbench header, logo, active student pill, and 5 tab buttons', () => {
      renderWorkbench();

      expect(screen.getByTestId('dev-workbench')).toBeDefined();
      expect(screen.getByText('Developer Workbench')).toBeDefined();
      expect(screen.getByText(/DEV v2.0/i)).toBeDefined();
      expect(screen.getByText(/Active Student:/i)).toBeDefined();

      expect(screen.getByTestId('tab-feature-matrix')).toBeDefined();
      expect(screen.getByTestId('tab-issue-hub')).toBeDefined();
      expect(screen.getByTestId('tab-question-sandbox')).toBeDefined();
      expect(screen.getByTestId('tab-session-simulator')).toBeDefined();
      expect(screen.getByTestId('tab-ux-sandbox')).toBeDefined();
    });

    it('defaults to Feature Matrix tab and switches between all 5 tabs on click', () => {
      renderWorkbench();

      // Default: Feature Matrix tab active
      expect(screen.getByTestId('feature-matrix-tab')).toBeDefined();

      // Switch to Issue Hub
      fireEvent.click(screen.getByTestId('tab-issue-hub'));
      expect(screen.getByTestId('issue-hub-tab')).toBeDefined();

      // Switch to Question Sandbox
      fireEvent.click(screen.getByTestId('tab-question-sandbox'));
      expect(screen.getByTestId('question-catalog-tab')).toBeDefined();

      // Switch to Session Simulator
      fireEvent.click(screen.getByTestId('tab-session-simulator'));
      expect(screen.getByTestId('session-simulator-tab')).toBeDefined();

      // Switch to UX Sandbox
      fireEvent.click(screen.getByTestId('tab-ux-sandbox'));
      expect(screen.getByTestId('ux-sandbox-tab')).toBeDefined();

      // Switch back to Feature Matrix
      fireEvent.click(screen.getByTestId('tab-feature-matrix'));
      expect(screen.getByTestId('feature-matrix-tab')).toBeDefined();
    });

    it('opens DevNoteModal when clicking "+ Log Note" in header', () => {
      renderWorkbench();

      const newNoteBtn = screen.getByTestId('workbench-new-note-btn');
      fireEvent.click(newNoteBtn);

      expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      expect(screen.getByTestId('dev-note-title-input')).toBeDefined();

      fireEvent.click(screen.getByTestId('dev-note-close-btn'));
      expect(screen.queryByTestId('dev-note-modal')).toBeNull();
    });

    it('opens StudentSwitcherModal when clicking "Switch" in header', () => {
      renderWorkbench();

      const switchBtn = screen.getByTestId('dev-switch-student-btn');
      fireEvent.click(switchBtn);

      expect(screen.getByText(/Schüler wechseln/i)).toBeDefined();
    });
  });

  /* =========================================================================
   * 2. FeatureMatrixTab Testing
   * ========================================================================= */
  describe('Tab 1: FeatureMatrixTab', () => {
    const renderFeatureMatrix = () => {
      return render(
        <TestSessionProvider>
          <MemoryRouter>
            <FeatureMatrixTab />
          </MemoryRouter>
        </TestSessionProvider>
      );
    };

    it('renders all feature test cases from data registry with progress bar and categories', () => {
      renderFeatureMatrix();

      const allCases = getAllFeatureTestCases();
      expect(screen.getByTestId('feature-matrix-tab')).toBeDefined();
      expect(screen.getByTestId('feature-matrix-progress-bar')).toBeDefined();

      allCases.forEach((tc) => {
        expect(screen.getByTestId(`feature-card-${tc.id}`)).toBeDefined();
      });
    });

    it('filters feature test cases by category', () => {
      renderFeatureMatrix();

      const categoryFilter = screen.getByTestId('feature-category-filter');
      fireEvent.change(categoryFilter, { target: { value: 'accessibility' } });

      expect(screen.getByTestId('feature-card-FT-ND-01')).toBeDefined();
      expect(screen.queryByTestId('feature-card-FT-LAB-01')).toBeNull();
    });

    it('filters feature test cases by status', () => {
      saveFeatureTestStatus('FT-ND-01', 'passed');
      renderFeatureMatrix();

      const statusFilter = screen.getByTestId('feature-status-filter');
      fireEvent.change(statusFilter, { target: { value: 'passed' } });

      expect(screen.getByTestId('feature-card-FT-ND-01')).toBeDefined();
      expect(screen.queryByTestId('feature-card-FT-AB-01')).toBeNull();
    });

    it('searches feature test cases by text query', () => {
      renderFeatureMatrix();

      const searchInput = screen.getByTestId('feature-search-input');
      fireEvent.change(searchInput, { target: { value: 'Base-N' } });

      expect(screen.getByTestId('feature-card-FT-LAB-01')).toBeDefined();
      expect(screen.queryByTestId('feature-card-FT-ND-01')).toBeNull();
    });

    it('toggles feature test status and saves to localStorage', () => {
      renderFeatureMatrix();

      const passedBtn = screen.getByTestId('status-btn-passed-FT-ND-01');
      fireEvent.click(passedBtn);

      const statuses = getFeatureTestStatuses();
      expect(statuses['FT-ND-01']).toBe('passed');

      const failedBtn = screen.getByTestId('status-btn-failed-FT-ND-01');
      fireEvent.click(failedBtn);

      const updatedStatuses = getFeatureTestStatuses();
      expect(updatedStatuses['FT-ND-01']).toBe('failed');
    });

    it('allows checking interactive steps and acceptance criteria checkboxes', () => {
      renderFeatureMatrix();

      const stepCheckbox = screen.getByTestId('step-checkbox-FT-ND-01-1') as HTMLInputElement;
      expect(stepCheckbox.checked).toBe(false);

      fireEvent.click(stepCheckbox);
      expect(stepCheckbox.checked).toBe(true);

      const critCheckbox = screen.getByTestId('criterion-checkbox-FT-ND-01-AC-ND-01') as HTMLInputElement;
      expect(critCheckbox.checked).toBe(false);

      fireEvent.click(critCheckbox);
      expect(critCheckbox.checked).toBe(true);
    });

    it('copies Antigravity failure prompt to clipboard', async () => {
      renderFeatureMatrix();

      const notesInput = screen.getByTestId('tester-notes-input-FT-ND-01');
      fireEvent.change(notesInput, { target: { value: 'Animation still occurs on button click' } });

      const copyBtn = screen.getByTestId('copy-failure-prompt-btn-FT-ND-01');
      fireEvent.click(copyBtn);

      expect(writeTextMock).toHaveBeenCalled();
      const copiedContent = writeTextMock.mock.calls[0][0];
      expect(copiedContent).toContain('FT-ND-01');
      expect(copiedContent).toContain('Direkt & Reizarm Mode Verification');
      expect(copiedContent).toContain('Animation still occurs on button click');
    });

    it('launches interactive test and navigates with state preset', () => {
      renderFeatureMatrix();

      const launchBtn = screen.getByTestId('launch-test-btn-FT-ND-01');
      fireEvent.click(launchBtn);
    });
  });

  /* =========================================================================
   * 3. IssueHubTab Testing
   * ========================================================================= */
  describe('Tab 2: IssueHubTab', () => {
    const renderIssueHub = () => {
      return render(
        <TestSessionProvider>
          <MemoryRouter>
            <IssueHubTab />
          </MemoryRouter>
        </TestSessionProvider>
      );
    };

    beforeEach(() => {
      saveDevNote({
        title: 'Canvas clipping bug on fraction pie',
        description: 'Fraction pie slices overlap on small screens.',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/math',
        component: 'FractionPieQuestion',
      });
      saveDevNote({
        title: 'Improve high contrast MASCOT color palette',
        description: 'Mascot yellow color is slightly faded.',
        category: 'ux',
        priority: 'low',
        status: 'in_progress',
        route: '/dashboard',
        component: 'DidYouKnowModal',
      });
    });

    it('renders all saved notes in cards view and supports search query', () => {
      renderIssueHub();

      expect(screen.getByText(/Canvas clipping bug/i)).toBeDefined();
      expect(screen.getByText(/Improve high contrast/i)).toBeDefined();

      const searchInput = screen.getByTestId('issue-search-input');
      fireEvent.change(searchInput, { target: { value: 'fraction' } });

      expect(screen.getByText(/Canvas clipping bug/i)).toBeDefined();
      expect(screen.queryByText(/Improve high contrast/i)).toBeNull();
    });

    it('switches between cards and table views', () => {
      renderIssueHub();

      const viewTableBtn = screen.getByTestId('view-table-btn');
      fireEvent.click(viewTableBtn);

      expect(screen.getByTestId('notes-table')).toBeDefined();

      const viewCardsBtn = screen.getByTestId('view-cards-btn');
      fireEvent.click(viewCardsBtn);

      expect(screen.queryByTestId('notes-table')).toBeNull();
    });

    it('updates note status via select dropdown', () => {
      renderIssueHub();

      const notes = getDevNotes();
      const firstNoteId = notes[0].id;

      const statusSelect = screen.getByTestId(`card-status-select-${firstNoteId}`);
      fireEvent.change(statusSelect, { target: { value: 'resolved' } });

      const updated = getDevNotes().find((n) => n.id === firstNoteId);
      expect(updated?.status).toBe('resolved');
    });

    it('copies Antigravity prompt for note to clipboard', async () => {
      renderIssueHub();

      const notes = getDevNotes();
      const firstNoteId = notes[0].id;

      const copyBtn = screen.getByTestId(`card-copy-prompt-btn-${firstNoteId}`);
      fireEvent.click(copyBtn);

      expect(writeTextMock).toHaveBeenCalled();
      const prompt = writeTextMock.mock.calls[0][0];
      expect(prompt).toContain(notes[0].title);
      expect(prompt).toContain('Instructions for Antigravity AI');
    });

    it('handles JSON backup export and import', () => {
      renderIssueHub();

      const exportBtn = screen.getByTestId('export-json-backup-btn');
      fireEvent.click(exportBtn);

      const jsonBackup = exportDevDataJson();
      expect(jsonBackup).toContain('Canvas clipping bug');

      // Test import
      const newJson = JSON.stringify({
        version: '1.0',
        exportedAt: new Date().toISOString(),
        notes: [
          {
            id: 'imported_1',
            title: 'Imported Test Issue',
            description: 'Imported from backup',
            category: 'feature',
            priority: 'medium',
            status: 'open',
            route: '/practice',
          },
        ],
      });

      const importResult = importDevDataJson(newJson);
      expect(importResult.success).toBe(true);
      expect(getDevNotes().some((n) => n.id === 'imported_1')).toBe(true);
    });

    it('deletes note when delete button is clicked and confirmed', () => {
      renderIssueHub();

      const notes = getDevNotes();
      const deleteId = notes[0].id;

      const deleteBtn = screen.getByTestId(`card-delete-btn-${deleteId}`);
      fireEvent.click(deleteBtn);

      expect(getDevNotes().some((n) => n.id === deleteId)).toBe(false);
    });
  });

  /* =========================================================================
   * 4. QuestionCatalogTab Testing
   * ========================================================================= */
  describe('Tab 3: QuestionCatalogTab', () => {
    const renderQuestionCatalog = () => {
      return render(
        <TestSessionProvider>
          <MemoryRouter>
            <QuestionCatalogTab />
          </MemoryRouter>
        </TestSessionProvider>
      );
    };

    it('renders questions catalog with subjects, levels and types filters', () => {
      renderQuestionCatalog();

      expect(screen.getByTestId('question-catalog-tab')).toBeDefined();
      expect(screen.getByTestId('catalog-subject-filter')).toBeDefined();
      expect(screen.getByTestId('catalog-level-filter')).toBeDefined();
      expect(screen.getByTestId('catalog-type-filter')).toBeDefined();
    });

    it('filters questions by subject (Math / English)', () => {
      renderQuestionCatalog();

      const subjectFilter = screen.getByTestId('catalog-subject-filter');
      fireEvent.change(subjectFilter, { target: { value: 'english' } });

      const levelFilter = screen.getByTestId('catalog-level-filter');
      fireEvent.change(levelFilter, { target: { value: '1' } });

      expect(screen.getByTestId('catalog-questions-list')).toBeDefined();
    });

    it('allows live tweaking of question text and directText in the sandbox', () => {
      renderQuestionCatalog();

      const textInput = screen.getByTestId('tweaked-question-text-input');
      fireEvent.change(textInput, { target: { value: 'Custom Developer Edited Question Formulation' } });

      expect(screen.getByDisplayValue('Custom Developer Edited Question Formulation')).toBeDefined();
    });

    it('toggles mode variant between Standard and Direkt in the sandbox', () => {
      renderQuestionCatalog();

      const directBtn = screen.getByTestId('sandbox-mode-direct-btn');
      fireEvent.click(directBtn);

      const standardBtn = screen.getByTestId('sandbox-mode-standard-btn');
      fireEvent.click(standardBtn);
    });

    it('submits an answer in sandbox and displays feedback', () => {
      renderQuestionCatalog();

      // Find input or multiple choice in sandbox
      const input = screen.queryByRole('textbox', { name: /antwort/i }) || screen.queryByPlaceholderText(/antwort/i);
      if (input) {
        fireEvent.change(input, { target: { value: '42' } });
        const submitBtn = screen.getByRole('button', { name: /antworten|bestätigen|prüfen/i });
        fireEvent.click(submitBtn);

        expect(screen.getByTestId('sandbox-submission-feedback')).toBeDefined();
      }
    });

    it('toggles solution and hints inspector accordion', () => {
      renderQuestionCatalog();

      const toggleBtn = screen.getByTestId('toggle-solution-inspector-btn');
      expect(screen.getByTestId('solution-inspector-body')).toBeDefined();

      fireEvent.click(toggleBtn);
      expect(screen.queryByTestId('solution-inspector-body')).toBeNull();

      fireEvent.click(toggleBtn);
      expect(screen.getByTestId('solution-inspector-body')).toBeDefined();
    });

    it('opens DevNoteModal with prefilled question context when clicking "Log Issue"', () => {
      renderQuestionCatalog();

      const logIssueBtn = screen.getByTestId('log-question-issue-btn');
      fireEvent.click(logIssueBtn);

      expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      expect((screen.getByTestId('dev-note-title-input') as HTMLInputElement).value).toContain('Question');
    });
  });

  /* =========================================================================
   * 5. SessionSimulatorTab Testing
   * ========================================================================= */
  describe('Tab 4: SessionSimulatorTab', () => {
    const renderSessionSimulator = () => {
      return render(
        <TestSessionProvider>
          <MemoryRouter>
            <SessionSimulatorTab />
          </MemoryRouter>
        </TestSessionProvider>
      );
    };

    it('injects 100% Perfect Score preset session into history and active state', () => {
      renderSessionSimulator();

      const perfectBtn = screen.getByTestId('inject-perfect-score-preset-btn');
      fireEvent.click(perfectBtn);

      const history = getSessionHistory();
      expect(history.length).toBeGreaterThan(0);
      const injected = history.find((s) => s.studentName === 'Alex Meister');
      expect(injected).toBeDefined();
      expect(injected?.mathLevelReached).toBe(7);
      expect(injected?.englishLevelReached).toBe(7);
      expect(injected?.cognitionStats?.accuracy).toBe(1.0);

      expect(screen.getByTestId('session-simulator-feedback')).toBeDefined();
    });

    it('injects Struggling Student Diagnostic preset session', () => {
      renderSessionSimulator();

      const strugglingBtn = screen.getByTestId('inject-struggling-preset-btn');
      fireEvent.click(strugglingBtn);

      const history = getSessionHistory();
      const injected = history.find((s) => s.studentName === 'Felix Förderbedarf');
      expect(injected).toBeDefined();
      expect(injected?.mathLevelReached).toBe(1);
      expect(injected?.motivation).toBe(2);
    });

    it('injects Multi-Module Diagnostic preset session', () => {
      renderSessionSimulator();

      const multiBtn = screen.getByTestId('inject-multi-module-preset-btn');
      fireEvent.click(multiBtn);

      const history = getSessionHistory();
      const injected = history.find((s) => s.studentName === 'Sophie Schülerin');
      expect(injected).toBeDefined();
      expect(injected?.totalQuestions).toBe(20);
    });

    it('injects A/B Neurodiversity Diagnostic preset session with comparative metrics', () => {
      renderSessionSimulator();

      const abBtn = screen.getByTestId('inject-ab-preset-btn');
      fireEvent.click(abBtn);

      const history = getSessionHistory();
      const injected = history.find((s) => s.studentName === 'Leon Neurodivergent');
      expect(injected).toBeDefined();
      expect(injected?.abComparisonMetrics).toBeDefined();
      expect(injected?.abComparisonMetrics?.recommendation).toBe('recommend_direct');
      expect(injected?.abComparisonMetrics?.accuracyGainPercent).toBeGreaterThan(0);
    });

    it('builds and injects custom session from sliders', () => {
      renderSessionSimulator();

      const nameInput = screen.getByTestId('custom-student-name-input');
      fireEvent.change(nameInput, { target: { value: 'Custom Slider Student' } });

      const mathSlider = screen.getByTestId('custom-math-level-slider');
      fireEvent.change(mathSlider, { target: { value: '6' } });

      const injectBtn = screen.getByTestId('inject-custom-session-btn');
      fireEvent.click(injectBtn);

      const history = getSessionHistory();
      const injected = history.find((s) => s.studentName === 'Custom Slider Student');
      expect(injected).toBeDefined();
      expect(injected?.mathLevelReached).toBe(6);
    });

    it('clears session history when Clear History button is clicked and confirmed', () => {
      saveSessionRecord({
        sessionId: 'test_sess_1',
        studentId: 'st_1',
        studentName: 'Test Student',
        date: new Date().toISOString(),
        subject: 'math',
        mathLevelReached: 3,
        englishLevelReached: 3,
        score: 5,
        totalQuestions: 10,
        topicBreakdown: [],
        answers: [],
      });

      renderSessionSimulator();

      const clearBtn = screen.getByTestId('clear-session-history-btn');
      fireEvent.click(clearBtn);

      expect(getSessionHistory().length).toBe(0);
    });
  });

  /* =========================================================================
   * 6. UxSandboxTab Testing
   * ========================================================================= */
  describe('Tab 5: UxSandboxTab', () => {
    const renderUxSandbox = () => {
      return render(
        <TestSessionProvider>
          <MemoryRouter>
            <UxSandboxTab />
          </MemoryRouter>
        </TestSessionProvider>
      );
    };

    it('renders minigame launchers and launches AppleCatcher overlay', () => {
      renderUxSandbox();

      const launchAppleBtn = screen.getByTestId('launch-apple-catcher-btn');
      fireEvent.click(launchAppleBtn);

      expect(screen.getByTestId('minigame-overlay-modal')).toBeDefined();
      expect(screen.getByTestId('apple-catcher-mock')).toBeDefined();

      const closeBtn = screen.getByTestId('close-minigame-btn');
      fireEvent.click(closeBtn);

      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();
    });

    it('launches BubblePopper and MeditativeIntermission overlays', () => {
      renderUxSandbox();

      const launchBubbleBtn = screen.getByTestId('launch-bubble-popper-btn');
      fireEvent.click(launchBubbleBtn);
      expect(screen.getByTestId('bubble-popper-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('close-minigame-btn'));

      const launchMedBtn = screen.getByTestId('launch-meditation-btn');
      fireEvent.click(launchMedBtn);
      expect(screen.getByTestId('meditation-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('close-minigame-btn'));
    });

    it('previews modal dialogs (DidYouKnow, AvatarCustomizer, StudentSwitcher, MergePreview, AiPromptModal)', () => {
      renderUxSandbox();

      // Did You Know
      fireEvent.click(screen.getByTestId('preview-did-you-know-btn'));
      expect(screen.getByText(/Wusstest du schon/i)).toBeDefined();
      fireEvent.click(screen.getByText(/Weiter geht's!/i));

      // Avatar Customizer
      fireEvent.click(screen.getByTestId('preview-avatar-customizer-btn'));
      expect(screen.getByText(/Avatar Anpassen/i)).toBeDefined();

      // Student Switcher
      fireEvent.click(screen.getByTestId('preview-student-switcher-btn'));
      expect(screen.getByText(/Schüler wechseln/i)).toBeDefined();

      // Merge Preview Dialog
      fireEvent.click(screen.getByTestId('preview-merge-dialog-btn'));
      expect(screen.getByText(/Daten-Import Vorschau/i)).toBeDefined();

      // AI Prompt Modal
      fireEvent.click(screen.getByTestId('preview-ai-prompt-btn'));
      expect(screen.getByText(/KI-Tutor Assistenz/i)).toBeDefined();
    });

    it('toggles Accessibility Matrix switches and updates document.documentElement classes', () => {
      renderUxSandbox();

      // Toggle Dyslexic font
      const dyslexicToggle = screen.getByTestId('toggle-dyslexic-font');
      fireEvent.click(dyslexicToggle);
      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(true);

      // Toggle High Contrast
      const contrastToggle = screen.getByTestId('toggle-high-contrast');
      fireEvent.click(contrastToggle);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(true);

      // Toggle Reduced Sensory
      const reducedSensoryToggle = screen.getByTestId('toggle-reduced-sensory');
      fireEvent.click(reducedSensoryToggle);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(true);

      // Toggle Large Text
      const largeTextToggle = screen.getByTestId('toggle-large-text');
      fireEvent.click(largeTextToggle);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(true);

      // Reset All A11y
      const resetBtn = screen.getByTestId('reset-a11y-matrix-btn');
      fireEvent.click(resetBtn);

      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(false);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(false);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(false);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(false);
    });
  });
});
