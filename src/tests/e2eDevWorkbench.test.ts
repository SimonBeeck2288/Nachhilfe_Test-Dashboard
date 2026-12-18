/**
 * src/tests/e2eDevWorkbench.test.ts
 * Tier 4: Real-World Developer Workload Scenarios for Developer Mode & Dev Workbench (/dev)
 * 
 * Scenarios:
 * 1. Tutor/Dev Visual Bug Logging Workflow
 *    (DOM inspector hover/click -> DevNoteModal prefill -> save note with snapshot -> appears in Issue Hub -> generateAntigravityPrompt)
 * 2. Interactive Feature Verification Workflow
 *    (FeatureMatrixTab -> select test case e.g. FT-ND-01 -> Launch Interactive Test -> verifies state preset injection into TestSessionContext/localStorage and targetRoute navigation -> mark passed/failed -> verify status overlay)
 * 3. Instant Diagnostic Dashboard Simulation
 *    (SessionSimulatorTab -> 1-click inject "Struggling Student" or "100% Perfect" session -> verify diagnostic_session_history updated -> verify Dashboard analytics data structure and printable report readiness)
 * 4. Question Content QA & Parameter Tweaking
 *    (QuestionCatalogTab -> filter Math/English levels 1-7 -> live text edit -> verify QuestionRenderer updates in real-time -> answer inspection and mascot hint reveal)
 * 5. Accessibility & UX Sandbox Stress Testing
 *    (UxSandboxTab -> trigger minigame launch overlays and callbacks -> 4-way A11y class toggling font-dyslexic, theme-high-contrast, reduced-sensory, text-scale-large)
 * 6. JSON Backup Portability & Disaster Recovery
 *    (Export dev backup JSON -> clear storage -> Import dev backup JSON -> verify notes and feature statuses are restored 100%)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import { DevWidget } from '../components/dev/DevWidget';
import { FeatureMatrixTab } from '../components/dev/tabs/FeatureMatrixTab';
import { IssueHubTab } from '../components/dev/tabs/IssueHubTab';
import { QuestionCatalogTab } from '../components/dev/tabs/QuestionCatalogTab';
import { SessionSimulatorTab } from '../components/dev/tabs/SessionSimulatorTab';
import { UxSandboxTab } from '../components/dev/tabs/UxSandboxTab';
import Dashboard from '../pages/Dashboard';
import DiagnosticReportPrint from '../components/DiagnosticReportPrint';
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
  generateBatchMarkdownReport,
} from '../utils/devPromptGenerator';
import {
  getSessionHistory,
  clearSessionHistory,
} from '../utils/sessionHistory';
import {
  getStudentRoster,
  clearStudentRoster,
} from '../utils/studentRoster';
import { getAllFeatureTestCases } from '../data/devFeatureTestCases';

// Mock minigames for test isolation
vi.mock('../components/minigames/AppleCatcher', () => ({
  AppleCatcher: () => React.createElement('div', { 'data-testid': 'apple-catcher-mock' }, 'Apple Catcher Minigame Active'),
}));

vi.mock('../components/minigames/BubblePopper', () => ({
  BubblePopper: () => React.createElement('div', { 'data-testid': 'bubble-popper-mock' }, 'Bubble Popper Minigame Active'),
}));

vi.mock('../components/minigames/MeditativeIntermission', () => ({
  MeditativeIntermission: ({ onComplete }: { onComplete?: () => void }) =>
    React.createElement(
      'div',
      { 'data-testid': 'meditation-mock' },
      React.createElement('span', null, 'Meditative Intermission Active'),
      React.createElement(
        'button',
        { type: 'button', onClick: onComplete, 'data-testid': 'complete-meditation-btn' },
        'Finish Meditation'
      )
    ),
}));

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

describe('Tier 4: E2E Real-World Developer Workload Scenarios', () => {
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
  // SCENARIO 1: Tutor/Dev Visual Bug Logging Workflow
  // =========================================================================
  describe('Scenario 1: Tutor/Dev Visual Bug Logging Workflow', () => {
    it('executes end-to-end bug logging from DOM inspector through note creation to Issue Hub and prompt generation', async () => {
      // 1. Simulate an active app page with target elements and question metadata attributes
      const appContainer = document.createElement('div');
      appContainer.id = 'app-content-root';
      appContainer.innerHTML = `
        <div data-testid="question-card" data-component="QuestionRenderer" data-question-id="q_math_geo_42" data-question-topic="Geometrie" data-question-level="4" data-question-subject="math" data-question-text="Berechne den Umfang des Quadrats mit a = 5 cm." data-question-answer="20">
          <h2 class="question-title">Geometrie Aufgabe #42</h2>
          <p class="question-body">Berechne den Umfang des Quadrats mit a = 5 cm.</p>
          <button id="submit-answer-btn" data-testid="submit-btn" class="btn btn-primary">Antwort Abgeben</button>
        </div>
      `;
      document.body.appendChild(appContainer);

      // 2. Mount DevWidget in global layout
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/math'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(DevWidget, null)
          )
        )
      );

      // Verify collapsed pill exists
      const pill = screen.getByTestId('dev-widget-pill');
      expect(pill).toBeDefined();

      // 3. Open dev widget via keyboard shortcut (Ctrl+Shift+D)
      fireEvent.keyDown(window, {
        key: 'd',
        code: 'KeyD',
        ctrlKey: true,
        shiftKey: true,
      });

      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

      // 4. Activate DOM Element Inspector
      const inspectBtn = screen.getByTestId('dev-widget-action-inspect');
      fireEvent.click(inspectBtn);

      // Inspector active banner appears
      expect(screen.getByText(/Click any element on screen to log a note/i)).toBeDefined();

      // 5. Click the target question element in the DOM
      const targetQuestionEl = document.querySelector('[data-testid="question-card"]')!;
      expect(targetQuestionEl).toBeDefined();
      fireEvent.click(targetQuestionEl);

      // 6. DevNoteModal automatically opens with prefilled selector, component, and question metadata
      await waitFor(() => {
        expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      });

      const titleInput = screen.getByTestId('dev-note-title-input') as HTMLInputElement;
      expect(titleInput.value).toContain('question-card');

      // Check category & priority
      const categorySelect = screen.getByTestId('dev-note-category-select') as HTMLSelectElement;
      expect(categorySelect.value).toBe('question_content');

      // Verify route & DOM metadata accordion
      const toggleMetaBtn = screen.getByTestId('dev-note-toggle-metadata-btn');
      if (!screen.queryByTestId('dev-note-route-input')) {
        fireEvent.click(toggleMetaBtn);
      }
      const componentInput = screen.getByTestId('dev-note-component-input') as HTMLInputElement;
      expect(componentInput.value).toBe('QuestionRenderer');
      expect(screen.getByTestId('dev-note-route-input')).toBeDefined();
      expect(screen.getByText(/QID:/i)).toBeDefined();
      expect(screen.getByText(/q_math_geo_42/i)).toBeDefined();
      expect(screen.getAllByText(/Geometrie/i).length).toBeGreaterThan(0);

      // 7. Fill in detailed tester observation in markdown
      const descInput = screen.getByTestId('dev-note-description-input') as HTMLTextAreaElement;
      fireEvent.change(descInput, {
        target: {
          value: '### Bug Report\nCanvas border clips on 1280px width.\n\n- Expected: `Umfang = 4 * 5 = 20 cm`\n- Observed: SVG polygon cut off at bottom.',
        },
      });

      // Switch to Markdown Preview tab to verify formatted preview
      const previewTabBtn = screen.getByTestId('dev-note-tab-preview');
      fireEvent.click(previewTabBtn);
      const mdPreview = screen.getByTestId('dev-note-markdown-preview');
      expect(mdPreview.textContent).toContain('Canvas border clips on 1280px width.');
      expect(mdPreview.querySelector('h4')?.textContent).toBe('Bug Report');

      // Switch back to write tab
      fireEvent.click(screen.getByTestId('dev-note-tab-write'));

      // 8. Attach a visual snapshot payload via simulated clipboard paste
      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: {
          types: ['Files'],
          files: [new File(['fake-image-bytes'], 'screenshot.png', { type: 'image/png' })],
          items: [{
            type: 'image/png',
            getAsFile: () => new File(['fake-image-bytes'], 'screenshot.png', { type: 'image/png' }),
          }],
        },
      });
      window.dispatchEvent(pasteEvent);

      // 9. Save note with "Save & Copy Antigravity Prompt"
      const saveAndCopyBtn = screen.getByTestId('dev-note-save-and-copy-btn');
      fireEvent.click(saveAndCopyBtn);

      // Verify prompt copied to clipboard
      await waitFor(() => {
        expect(writeTextMock).toHaveBeenCalled();
      });

      const copiedPrompt = writeTextMock.mock.calls[0][0];
      expect(copiedPrompt).toContain('Instructions for Antigravity AI');
      expect(copiedPrompt).toContain('QuestionRenderer');
      expect(copiedPrompt).toContain('q_math_geo_42');
      expect(copiedPrompt).toContain('Geometrie');
      expect(copiedPrompt).toContain('npm run test');

      // 10. Verify note is persisted in LocalStorage
      const savedNotes = getDevNotes();
      expect(savedNotes.length).toBe(1);
      expect(savedNotes[0].category).toBe('question_content');
      expect(savedNotes[0].questionMetadata?.questionId).toBe('q_math_geo_42');

      // 11. Open Issue Hub and verify note appears in tracker
      cleanup();
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dev'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(IssueHubTab, null)
          )
        )
      );

      expect(screen.getByTestId('issue-hub-tab')).toBeDefined();
      expect(screen.getByText(savedNotes[0].title)).toBeDefined();
      expect(screen.getByText(/Total Notes/i)).toBeDefined();

      // Test copying prompt directly from Issue Hub cards view
      const copyPromptBtn = screen.getByTestId(`card-copy-prompt-btn-${savedNotes[0].id}`);
      fireEvent.click(copyPromptBtn);
      expect(writeTextMock).toHaveBeenCalledTimes(2);

      // Clean up DOM container
      appContainer.remove();
    });
  });

  // =========================================================================
  // SCENARIO 2: Interactive Feature Verification Workflow
  // =========================================================================
  describe('Scenario 2: Interactive Feature Verification Workflow', () => {
    it('verifies test case listing, filter, step checklist, 1-click state preset injection, and failure prompt generation', async () => {
      // 1. Render Feature Matrix Tab inside TestSessionProvider with MemoryRouter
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

      // Verify all registered test cases render
      const rawCases = getAllFeatureTestCases();
      expect(rawCases.length).toBeGreaterThanOrEqual(6);
      expect(screen.getByTestId('feature-matrix-tab')).toBeDefined();

      // 2. Filter by category: Accessibility
      const categoryFilter = screen.getByTestId('feature-category-filter') as HTMLSelectElement;
      fireEvent.change(categoryFilter, { target: { value: 'accessibility' } });

      // Verify FT-ND-01 is visible
      const ndCard = screen.getByTestId('feature-card-FT-ND-01');
      expect(ndCard).toBeDefined();
      expect(within(ndCard).getByText('Direkt & Reizarm Mode Verification')).toBeDefined();

      // 3. Check off reproduction steps in FT-ND-01
      const stepCheckbox1 = screen.getByTestId('step-checkbox-FT-ND-01-1') as HTMLInputElement;
      expect(stepCheckbox1.checked).toBe(false);
      fireEvent.click(stepCheckbox1);
      expect(stepCheckbox1.checked).toBe(true);

      const stepCheckbox2 = screen.getByTestId('step-checkbox-FT-ND-01-2') as HTMLInputElement;
      fireEvent.click(stepCheckbox2);
      expect(stepCheckbox2.checked).toBe(true);

      // 4. Check off 2 of 3 acceptance criteria
      const critCheckbox1 = screen.getByTestId('criterion-checkbox-FT-ND-01-AC-ND-01') as HTMLInputElement;
      fireEvent.click(critCheckbox1);
      expect(critCheckbox1.checked).toBe(true);

      const critCheckbox2 = screen.getByTestId('criterion-checkbox-FT-ND-01-AC-ND-02') as HTMLInputElement;
      fireEvent.click(critCheckbox2);
      expect(critCheckbox2.checked).toBe(true);

      // Keep criterion 3 unchecked (failed/unverified)
      const critCheckbox3 = screen.getByTestId('criterion-checkbox-FT-ND-01-AC-ND-03') as HTMLInputElement;
      expect(critCheckbox3.checked).toBe(false);

      // 5. Add tester observations
      const testerNotesInput = screen.getByTestId('tester-notes-input-FT-ND-01') as HTMLInputElement;
      fireEvent.change(testerNotesInput, {
        target: { value: 'Footer indicator [D/R] badge was misaligned on small mobile screens.' },
      });

      // 6. Click "Copy Antigravity Issue Prompt" and verify failure prompt
      const copyPromptBtn = screen.getByTestId('copy-failure-prompt-btn-FT-ND-01');
      fireEvent.click(copyPromptBtn);

      expect(writeTextMock).toHaveBeenCalled();
      const failPrompt = writeTextMock.mock.calls[0][0];
      expect(failPrompt).toContain('FEATURE TEST FAILURE');
      expect(failPrompt).toContain('FT-ND-01');
      expect(failPrompt).toContain('[AC-ND-03]');
      expect(failPrompt).toContain('Footer indicator [D/R] badge was misaligned');
      expect(failPrompt).toContain('/math');
      expect(failPrompt).toContain('Instructions for Antigravity AI');

      // 7. Mark status as 'needs_revision'
      const revisionBtn = screen.getByTestId('status-btn-revision-FT-ND-01');
      fireEvent.click(revisionBtn);

      // Verify status persisted in localStorage
      const statuses = getFeatureTestStatuses();
      expect(statuses['FT-ND-01']).toBe('needs_revision');

      // 8. Launch Interactive Test on FT-ND-01 and verify state preset injection
      const launchBtn = screen.getByTestId('launch-test-btn-FT-ND-01');
      fireEvent.click(launchBtn);

      // Verify student profile was saved in roster and set as active
      const roster = getStudentRoster();
      const injectedStudent = roster.find((s) => s.name === 'Test Neurodivergent Student');
      expect(injectedStudent).toBeDefined();
      expect(injectedStudent?.accessibilitySettings?.directQuestions).toBe(true);
      expect(injectedStudent?.accessibilitySettings?.reducedSensory).toBe(true);

      // 9. Reset statuses button
      const resetBtn = screen.getByTestId('reset-all-statuses-btn');
      fireEvent.click(resetBtn);
      const afterResetStatuses = getFeatureTestStatuses();
      expect(Object.keys(afterResetStatuses).length).toBe(0);
    });
  });

  // =========================================================================
  // SCENARIO 3: Instant Diagnostic Dashboard Simulation
  // =========================================================================
  describe('Scenario 3: Instant Diagnostic Dashboard Simulation', () => {
    it('injects preset and custom sessions, updates session history, and renders Dashboard analytics & report readiness', async () => {
      // 1. Render Session Simulator Tab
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

      expect(screen.getByTestId('session-simulator-tab')).toBeDefined();

      // 2. Inject "100% Perfect Score Session" Preset
      const injectPerfectBtn = screen.getByTestId('inject-perfect-score-preset-btn');
      fireEvent.click(injectPerfectBtn);

      // Verify history contains Alex Meister session
      let history = getSessionHistory();
      expect(history.length).toBe(1);
      expect(history[0].studentName).toBe('Alex Meister');
      expect(history[0].mathLevelReached).toBe(7);
      expect(history[0].englishLevelReached).toBe(7);
      expect(history[0].cognitionStats?.accuracy).toBe(1.0);

      // 3. Inject "Struggling Student Diagnostic" Preset
      const injectStrugglingBtn = screen.getByTestId('inject-struggling-preset-btn');
      fireEvent.click(injectStrugglingBtn);

      history = getSessionHistory();
      expect(history.length).toBe(2);
      const struggling = history.find((s) => s.studentName === 'Felix Förderbedarf');
      expect(struggling).toBeDefined();
      expect(struggling?.mathLevelReached).toBe(1);
      expect(struggling?.score).toBe(2);
      expect(struggling?.problemSubject).toBe('math');

      // 4. Inject "A/B Neurodiversity Diagnostic" Preset
      const injectAbBtn = screen.getByTestId('inject-ab-preset-btn');
      fireEvent.click(injectAbBtn);

      history = getSessionHistory();
      expect(history.length).toBe(3);
      const abSession = history.find((s) => s.studentName === 'Leon Neurodivergent');
      expect(abSession).toBeDefined();
      expect(abSession?.abComparisonMetrics).toBeDefined();
      expect(abSession?.abComparisonMetrics?.recommendation).toBe('recommend_direct');
      expect(abSession?.abComparisonMetrics?.accuracyGainPercent).toBe(26.6);

      // 5. Test Custom Session Builder
      const studentNameInput = screen.getByTestId('custom-student-name-input') as HTMLInputElement;
      fireEvent.change(studentNameInput, { target: { value: 'Clara Custom' } });

      const mathLevelSlider = screen.getByTestId('custom-math-level-slider') as HTMLInputElement;
      fireEvent.change(mathLevelSlider, { target: { value: '6' } });

      const engLevelSlider = screen.getByTestId('custom-english-level-slider') as HTMLInputElement;
      fireEvent.change(engLevelSlider, { target: { value: '5' } });

      const injectCustomBtn = screen.getByTestId('inject-custom-session-btn');
      fireEvent.click(injectCustomBtn);

      history = getSessionHistory();
      expect(history.length).toBe(4);
      const customSess = history.find((s) => s.studentName === 'Clara Custom');
      expect(customSess).toBeDefined();
      expect(customSess?.mathLevelReached).toBe(6);
      expect(customSess?.englishLevelReached).toBe(5);

      // 6. Mount Dashboard with the simulated active session
      cleanup();
      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/dashboard'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(Dashboard, null)
          )
        )
      );

      // Verify Dashboard loads the simulated data without throwing errors
      expect(screen.getByText(/Aktuelle Auswertung/i)).toBeDefined();
      expect(screen.getByText(/Lernfortschritt & Analysen/i)).toBeDefined();

      // 7. Verify Printable Diagnostic Report readiness
      cleanup();
      render(
        React.createElement(
          TestSessionProvider,
          null,
          React.createElement(DiagnosticReportPrint, {
            sessionRecord: abSession!,
          })
        )
      );

      expect(screen.getAllByText(/Diagnosebericht/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Leon Neurodivergent/i)).toBeDefined();
      expect(screen.getByText(/Aufgabenstil-Vergleich/i)).toBeDefined();
      expect(screen.getAllByText(/26.6%/i).length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // SCENARIO 4: Question Content QA & Parameter Tweaking
  // =========================================================================
  describe('Scenario 4: Question Content QA & Parameter Tweaking', () => {
    it('filters catalog questions, tweaks question phrasing in live sandbox, submits answers, and logs question defect', async () => {
      // 1. Render Question Catalog Tab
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

      expect(screen.getByTestId('question-catalog-tab')).toBeDefined();

      // Verify question list is populated
      const questionsList = screen.getByTestId('catalog-questions-list');
      expect(questionsList.children.length).toBeGreaterThan(0);

      // 2. Filter for Mathematics Level 3
      const subjectFilter = screen.getByTestId('catalog-subject-filter') as HTMLSelectElement;
      fireEvent.change(subjectFilter, { target: { value: 'math' } });

      const levelFilter = screen.getByTestId('catalog-level-filter') as HTMLSelectElement;
      fireEvent.change(levelFilter, { target: { value: '3' } });

      // Verify filtered list updates
      await waitFor(() => {
        expect(screen.getByTestId('catalog-questions-list').children.length).toBeGreaterThan(0);
      });

      // 3. Select the first question in the list
      const firstItem = screen.getByTestId('catalog-questions-list').firstElementChild as HTMLElement;
      fireEvent.click(firstItem);

      // 4. Verify QuestionRenderer renders in sandbox
      expect(screen.getByTestId('question-sandbox-renderer-container')).toBeDefined();

      // 5. Live Text Tweaking: edit question text in textarea
      const textEditor = screen.getByTestId('tweaked-question-text-input') as HTMLTextAreaElement;
      const originalText = textEditor.value;
      const modifiedText = 'MODIFIED QUESTION QA: ' + originalText;
      fireEvent.change(textEditor, { target: { value: modifiedText } });

      // Verify QuestionRenderer updates with tweaked text in real time
      const sandboxContainer = screen.getByTestId('question-sandbox-renderer-container');
      expect(sandboxContainer.textContent).toContain('MODIFIED QUESTION QA:');

      // 6. Toggle Mode Variant in Sandbox
      const directModeBtn = screen.getByTestId('sandbox-mode-direct-btn');
      fireEvent.click(directModeBtn);

      const standardModeBtn = screen.getByTestId('sandbox-mode-standard-btn');
      fireEvent.click(standardModeBtn);

      // 7. Submit an answer in the sandbox (test evaluation)
      const numberInput = sandboxContainer.querySelector('input[type="number"], input[type="text"]') as HTMLInputElement;
      if (numberInput) {
        fireEvent.change(numberInput, { target: { value: '999999' } });
        const submitBtn = sandboxContainer.querySelector('button[type="submit"]') || sandboxContainer.querySelector('button');
        if (submitBtn) {
          fireEvent.click(submitBtn);
        }
      }

      // 8. Click "Log Issue" on the question to open DevNoteModal with question prefill
      const logIssueBtn = screen.getByTestId('log-question-issue-btn');
      fireEvent.click(logIssueBtn);

      // Verify DevNoteModal opened with questionMetadata prefill
      await waitFor(() => {
        expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      });

      const noteTitleInput = screen.getByTestId('dev-note-title-input') as HTMLInputElement;
      expect(noteTitleInput.value).toContain('[Question');

      const saveNoteBtn = screen.getByTestId('dev-note-save-btn');
      fireEvent.click(saveNoteBtn);

      // Verify note was saved into storage
      const notes = getDevNotes();
      expect(notes.length).toBe(1);
      expect(notes[0].category).toBe('question_content');
      expect(notes[0].questionMetadata).toBeDefined();
    });
  });

  // =========================================================================
  // SCENARIO 5: Accessibility & UX Sandbox Stress Testing
  // =========================================================================
  describe('Scenario 5: Accessibility & UX Sandbox Stress Testing', () => {
    it('triggers minigame overlays, previews system modals, and executes 4-way A11y matrix class toggling', async () => {
      // 1. Render UX Sandbox Tab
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

      expect(screen.getByTestId('ux-sandbox-tab')).toBeDefined();

      // 2. Launch Apple Catcher Minigame Overlay
      const launchAppleBtn = screen.getByTestId('launch-apple-catcher-btn');
      fireEvent.click(launchAppleBtn);

      expect(screen.getByTestId('minigame-overlay-modal')).toBeDefined();
      expect(screen.getByTestId('apple-catcher-mock')).toBeDefined();

      // Close minigame overlay
      const closeMinigameBtn = screen.getByTestId('close-minigame-btn');
      fireEvent.click(closeMinigameBtn);
      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();

      // 3. Launch Bubble Popper Minigame Overlay
      const launchBubbleBtn = screen.getByTestId('launch-bubble-popper-btn');
      fireEvent.click(launchBubbleBtn);
      expect(screen.getByTestId('bubble-popper-mock')).toBeDefined();
      fireEvent.click(screen.getByTestId('close-minigame-btn'));
      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();

      // 4. Launch Meditative Intermission with completion callback
      const launchMeditationBtn = screen.getByTestId('launch-meditation-btn');
      fireEvent.click(launchMeditationBtn);
      expect(screen.getByTestId('meditation-mock')).toBeDefined();

      const finishMeditationBtn = screen.getByTestId('complete-meditation-btn');
      fireEvent.click(finishMeditationBtn);
      expect(screen.queryByTestId('minigame-overlay-modal')).toBeNull();

      // 5. Test Modal Dialog Previews
      // 5.1 Did You Know Modal
      const didYouKnowBtn = screen.getByTestId('preview-did-you-know-btn');
      fireEvent.click(didYouKnowBtn);
      expect(screen.getByText(/Wusstest du schon/i)).toBeDefined();
      const continueBtn = screen.getByRole('button', { name: /Weiter geht's!/i });
      fireEvent.click(continueBtn);

      // 5.2 Avatar Customizer Modal
      const avatarShopBtn = screen.getByTestId('preview-avatar-customizer-btn');
      fireEvent.click(avatarShopBtn);
      const avatarHeading = screen.getByText(/Avatar Anpassen/i);
      expect(avatarHeading).toBeDefined();
      const modalHeader = avatarHeading.closest('div')!.parentElement!;
      const closeAvatarBtn = modalHeader.querySelector('button')!;
      fireEvent.click(closeAvatarBtn);

      // 5.3 Time Up Banner
      const timeUpBtn = screen.getByTestId('preview-time-up-btn');
      fireEvent.click(timeUpBtn);
      expect(screen.getByText(/Richtzeit überschritten/i)).toBeDefined();

      // 6. Test 4-Way Accessibility Matrix Toggling on document.documentElement
      const dyslexicToggle = screen.getByTestId('toggle-dyslexic-font').querySelector('input')!;
      const highContrastToggle = screen.getByTestId('toggle-high-contrast').querySelector('input')!;
      const reducedSensoryToggle = screen.getByTestId('toggle-reduced-sensory').querySelector('input')!;
      const largeTextToggle = screen.getByTestId('toggle-large-text').querySelector('input')!;

      // Toggle Dyslexic Font
      fireEvent.click(dyslexicToggle);
      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(true);

      // Toggle High Contrast
      fireEvent.click(highContrastToggle);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(true);

      // Toggle Reduced Sensory
      fireEvent.click(reducedSensoryToggle);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(true);

      // Toggle Large Text
      fireEvent.click(largeTextToggle);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(true);

      // Verify all 4 classes active simultaneously
      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(true);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(true);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(true);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(true);

      // Click "Reset A11y Overrides"
      const resetA11yBtn = screen.getByTestId('reset-a11y-matrix-btn');
      fireEvent.click(resetA11yBtn);

      // Verify all classes removed cleanly
      expect(document.documentElement.classList.contains('font-dyslexic')).toBe(false);
      expect(document.documentElement.classList.contains('theme-high-contrast')).toBe(false);
      expect(document.documentElement.classList.contains('reduced-sensory')).toBe(false);
      expect(document.documentElement.classList.contains('text-scale-large')).toBe(false);
    });
  });

  // =========================================================================
  // SCENARIO 6: JSON Backup Portability & Disaster Recovery
  // =========================================================================
  describe('Scenario 6: JSON Backup Portability & Disaster Recovery', () => {
    it('executes full developer state backup export, disaster storage wipe, and 100% loss-free backup restoration', () => {
      // 1. Populate rich developer state
      const note1 = saveDevNote({
        title: 'Fraction Pie Geometry Alignment Bug',
        description: 'Canvas slice angles offset by 15 degrees on iOS Safari.',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/math',
        component: 'FractionPieQuestion',
        domSelector: '#fraction-pie-canvas',
        snapshotDataUrl: 'data:image/png;base64,sample123',
        questionMetadata: {
          questionId: 'math_frac_1',
          subject: 'math',
          topic: 'Bruchrechnen',
          level: 4,
          correctAnswer: '3/4',
        },
      });

      saveDevNote({
        title: 'Add Dark Mode Accent Theme',
        description: 'Feature request for OLED high-contrast dark theme in practice mode.',
        category: 'feature',
        priority: 'medium',
        status: 'in_progress',
        route: '/practice',
      });

      saveDevNote({
        title: 'Grammar Drag-Sort Touch Target Size',
        description: 'Chips should have min 44px height for mobile ergonomics.',
        category: 'ux',
        priority: 'low',
        status: 'resolved',
        route: '/english',
      });

      // Save feature test verification statuses
      saveFeatureTestStatus('FT-ND-01', 'passed');
      saveFeatureTestStatus('FT-AB-01', 'passed');
      saveFeatureTestStatus('FT-LAB-01', 'needs_revision');
      saveFeatureTestStatus('FT-DEV-01', 'passed');

      // 2. Export developer backup JSON payload
      const exportedJson = exportDevDataJson();
      expect(typeof exportedJson).toBe('string');

      const parsed = JSON.parse(exportedJson);
      expect(parsed.version).toBe('1.0');
      expect(parsed.notes.length).toBe(3);
      expect(Object.keys(parsed.featureTestStatuses).length).toBe(4);
      expect(parsed.featureTestStatuses['FT-ND-01']).toBe('passed');
      expect(parsed.featureTestStatuses['FT-LAB-01']).toBe('needs_revision');

      // 3. Disaster Simulation: Wipe storage completely
      clearDevNotes();
      clearFeatureTestStatuses();
      if (typeof localStorage !== 'undefined') {
        localStorage.clear();
      }

      // Verify storage is completely empty
      expect(getDevNotes().length).toBe(0);
      expect(Object.keys(getFeatureTestStatuses()).length).toBe(0);

      // 4. Disaster Recovery: Import the backup JSON payload
      const importResult = importDevDataJson(exportedJson);
      expect(importResult.success).toBe(true);
      expect(importResult.notesCount).toBe(3);

      // 5. Verify 100% data fidelity restored
      const restoredNotes = getDevNotes();
      expect(restoredNotes.length).toBe(3);

      const restoredNote1 = restoredNotes.find((n) => n.id === note1.id);
      expect(restoredNote1).toBeDefined();
      expect(restoredNote1?.title).toBe('Fraction Pie Geometry Alignment Bug');
      expect(restoredNote1?.category).toBe('bug');
      expect(restoredNote1?.priority).toBe('high');
      expect(restoredNote1?.snapshotDataUrl).toBe('data:image/png;base64,sample123');
      expect(restoredNote1?.questionMetadata?.questionId).toBe('math_frac_1');

      const restoredStatuses = getFeatureTestStatuses();
      expect(restoredStatuses['FT-ND-01']).toBe('passed');
      expect(restoredStatuses['FT-AB-01']).toBe('passed');
      expect(restoredStatuses['FT-LAB-01']).toBe('needs_revision');
      expect(restoredStatuses['FT-DEV-01']).toBe('passed');

      // 6. Corrupted Payload Disaster Handling
      const corruptedJson1 = '{ broken: json';
      const corruptRes1 = importDevDataJson(corruptedJson1);
      expect(corruptRes1.success).toBe(false);

      const corruptedJson2 = JSON.stringify({ invalidStructure: true });
      const corruptRes2 = importDevDataJson(corruptedJson2);
      expect(corruptRes2.success).toBe(false);

      // Verify corrupted payloads did not destroy restored state
      expect(getDevNotes().length).toBe(3);
    });

    it('generates a comprehensive Markdown QA Batch Report covering notes and feature matrix', () => {
      // Create test notes and statuses
      saveDevNote({
        title: 'Active Dev Note QA Check',
        description: 'Verifying batch markdown summary compilation.',
        category: 'general',
        priority: 'medium',
        status: 'open',
        route: '/dev',
      });

      saveFeatureTestStatus('FT-ND-01', 'passed');
      saveFeatureTestStatus('FT-AB-01', 'passed');

      const notes = getDevNotes();
      const testCases = getAllFeatureTestCases();

      const markdownReport = generateBatchMarkdownReport(notes, testCases);
      expect(markdownReport).toContain('# 📊 Nachhilfe Test Dashboard — Developer & QA Report');
      expect(markdownReport).toContain('Active Dev Note QA Check');
      expect(markdownReport).toContain('FT-ND-01');
      expect(markdownReport).toContain('Feature Verification Matrix');
    });
  });
});
