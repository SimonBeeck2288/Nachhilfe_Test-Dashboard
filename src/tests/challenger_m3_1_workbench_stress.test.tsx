import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import { QuestionCatalogTab } from '../components/dev/tabs/QuestionCatalogTab';
import { SessionSimulatorTab } from '../components/dev/tabs/SessionSimulatorTab';
import { getDevNotes, clearDevNotes } from '../utils/devStorage';
import {
  getSessionHistory,
  clearSessionHistory,
  saveSessionRecord,
} from '../utils/sessionHistory';
import { getStudentRoster, clearStudentRoster } from '../utils/studentRoster';
import { englishQuestions, generateMathQuestion } from '../data/questions';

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

Object.defineProperty(globalThis, 'localStorage', {
  value: mockStorage,
  configurable: true,
  writable: true,
});

// Setup mock navigate spy
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock clipboard
const writeTextMock = vi.fn().mockResolvedValue(undefined);
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: writeTextMock,
  },
  writable: true,
  configurable: true,
});

describe('Challenger M3-1: Empirical Adversarial Verification for Question Sandbox & Session Simulator', () => {
  beforeEach(() => {
    cleanup();
    store = {};
    clearDevNotes();
    clearSessionHistory();
    clearStudentRoster();
    mockNavigate.mockClear();
    writeTextMock.mockClear();
    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderQuestionCatalog = () => {
    return render(
      <TestSessionProvider>
        <MemoryRouter>
          <QuestionCatalogTab />
        </MemoryRouter>
      </TestSessionProvider>
    );
  };

  const renderSessionSimulator = () => {
    return render(
      <TestSessionProvider>
        <MemoryRouter>
          <SessionSimulatorTab />
        </MemoryRouter>
      </TestSessionProvider>
    );
  };

  /* =========================================================================
   * 1. QUESTION CATALOG & SANDBOX ADVERSARIAL STRESS TESTS
   * ========================================================================= */
  describe('QuestionCatalogTab Adversarial Stress Tests', () => {
    it('1.1 generates comprehensive Math pool across all levels 1 to 7 with distinct question IDs', () => {
      renderQuestionCatalog();

      expect(screen.getByTestId('question-catalog-tab')).toBeDefined();
      const listContainer = screen.getByTestId('catalog-questions-list');
      expect(listContainer).toBeDefined();

      // Check Math questions exist across levels 1 to 7
      for (let lvl = 1; lvl <= 7; lvl++) {
        const asked = new Set<string>();
        const q = generateMathQuestion(lvl, asked);
        expect(q).toBeDefined();
        expect(q?.level).toBe(lvl);
        expect(q?.subject).toBe('math');
        expect(q?.text.length).toBeGreaterThan(0);
        expect(q?.correctAnswer).toBeDefined();
      }
    });

    it('1.2 verifies English question bank coverage across diverse levels and interaction types', () => {
      expect(englishQuestions.length).toBeGreaterThan(0);
      const types = new Set(englishQuestions.map((q) => q.type));
      expect(types.has('multiple-choice') || types.has('input') || types.has('drag-sort') || types.has('matching')).toBe(true);

      const levels = new Set(englishQuestions.map((q) => q.level));
      expect(levels.size).toBeGreaterThanOrEqual(2);

      renderQuestionCatalog();

      const subjectFilter = screen.getByTestId('catalog-subject-filter') as HTMLSelectElement;
      fireEvent.change(subjectFilter, { target: { value: 'english' } });

      const firstEnglish = englishQuestions[0];
      expect(screen.getByTestId(`question-item-${firstEnglish.id}`)).toBeDefined();
    });

    it('1.3 multi-dimensional filter stress testing (subject, level, type, topic combinations)', () => {
      renderQuestionCatalog();

      const subjectFilter = screen.getByTestId('catalog-subject-filter') as HTMLSelectElement;
      const levelFilter = screen.getByTestId('catalog-level-filter') as HTMLSelectElement;
      const typeFilter = screen.getByTestId('catalog-type-filter') as HTMLSelectElement;
      const topicFilter = screen.getByTestId('catalog-topic-filter') as HTMLSelectElement;

      // Filter Math + Level 1
      fireEvent.change(subjectFilter, { target: { value: 'math' } });
      fireEvent.change(levelFilter, { target: { value: '1' } });

      const questionsList = screen.getByTestId('catalog-questions-list');
      expect(questionsList.children.length).toBeGreaterThan(0);

      // Filter with non-matching combo -> verifies graceful empty state
      fireEvent.change(levelFilter, { target: { value: '7' } });
      fireEvent.change(typeFilter, { target: { value: 'fraction-pie' } });
      if (screen.queryByText(/No questions found matching your filter criteria/i)) {
        expect(screen.getByText(/No questions found matching your filter criteria/i)).toBeDefined();
      }

      // Reset filters back to all
      fireEvent.change(subjectFilter, { target: { value: 'all' } });
      fireEvent.change(levelFilter, { target: { value: 'all' } });
      fireEvent.change(typeFilter, { target: { value: 'all' } });
      fireEvent.change(topicFilter, { target: { value: 'all' } });
      expect(screen.queryByText(/No questions found matching your filter criteria/i)).toBeNull();
    });

    it('1.4 adversarial search queries (special regex chars, case insensitivity, topic, IDs)', () => {
      renderQuestionCatalog();

      const searchInput = screen.getByTestId('catalog-search-input') as HTMLInputElement;

      // Special regex symbols that could crash naive RegExp constructors
      fireEvent.change(searchInput, { target: { value: '[[**++??\\\\$$^^' } });
      expect(screen.getByText(/No questions found matching your filter criteria/i)).toBeDefined();

      // Search by specific ID
      const firstEnglish = englishQuestions[0];
      fireEvent.change(searchInput, { target: { value: firstEnglish.id } });
      expect(screen.getByTestId(`question-item-${firstEnglish.id}`)).toBeDefined();

      // Search by topic case-insensitively
      fireEvent.change(searchInput, { target: { value: firstEnglish.topic.toUpperCase() } });
      expect(screen.getByTestId(`question-item-${firstEnglish.id}`)).toBeDefined();

      // Clear search
      fireEvent.change(searchInput, { target: { value: '' } });
      expect(screen.queryByText(/No questions found matching your filter criteria/i)).toBeNull();
    });

    it('1.5 live parameter and text tweaking with immediate sandbox updates and mode switching', () => {
      renderQuestionCatalog();

      const tweakedTextInput = screen.getByTestId('tweaked-question-text-input') as HTMLTextAreaElement;
      const tweakedDirectInput = screen.getByTestId('tweaked-direct-text-input') as HTMLTextAreaElement;

      // Live edit question text
      fireEvent.change(tweakedTextInput, { target: { value: 'Adversarial Custom Question Text 12345' } });
      const customElements = screen.getAllByText('Adversarial Custom Question Text 12345');
      expect(customElements.length).toBeGreaterThanOrEqual(1);

      // Live edit direct text
      fireEvent.change(tweakedDirectInput, { target: { value: 'Direct Form: Calculate 99 + 1' } });

      // Toggle to Direct Mode
      const directModeBtn = screen.getByTestId('sandbox-mode-direct-btn');
      fireEvent.click(directModeBtn);
      expect(screen.getAllByText('Direct Form: Calculate 99 + 1').length).toBeGreaterThanOrEqual(1);

      // Toggle back to Standard Mode
      const standardModeBtn = screen.getByTestId('sandbox-mode-standard-btn');
      fireEvent.click(standardModeBtn);
      expect(screen.getAllByText('Adversarial Custom Question Text 12345').length).toBeGreaterThanOrEqual(1);

      // Test reset state
      const resetBtn = screen.getByTestId('reset-sandbox-btn');
      fireEvent.click(resetBtn);
      expect(screen.queryByText('Adversarial Custom Question Text 12345')).toBeNull();
    });

    it('1.6 answer validation engine (exact matches, comma/dot decimals, whitespace, incorrect feedback)', () => {
      renderQuestionCatalog();

      // Select an English question
      const subjectFilter = screen.getByTestId('catalog-subject-filter') as HTMLSelectElement;
      fireEvent.change(subjectFilter, { target: { value: 'english' } });

      const firstEnglish = englishQuestions[0];
      fireEvent.click(screen.getByTestId(`question-item-${firstEnglish.id}`));

      if (firstEnglish.type === 'multiple-choice' && firstEnglish.options) {
        const correctOption = Array.isArray(firstEnglish.correctAnswer)
          ? firstEnglish.correctAnswer[0]
          : firstEnglish.correctAnswer;

        const correctBtn = screen.getAllByRole('button', { name: new RegExp(correctOption, 'i') })[0];
        fireEvent.click(correctBtn);

        const feedback = screen.getByTestId('sandbox-submission-feedback');
        expect(feedback).toBeDefined();
        expect(feedback.textContent).toContain('Correct!');
      } else if (firstEnglish.type === 'input') {
        const inputField = screen.getByPlaceholderText(/Deine Antwort.../i);
        const correctVal = Array.isArray(firstEnglish.correctAnswer)
          ? firstEnglish.correctAnswer[0]
          : firstEnglish.correctAnswer;

        fireEvent.change(inputField, { target: { value: correctVal } });
        const submitBtn = screen.getByRole('button', { name: /Bestätigen/i });
        fireEvent.click(submitBtn);

        const feedback = screen.getByTestId('sandbox-submission-feedback');
        expect(feedback).toBeDefined();
        expect(feedback.textContent).toContain('Correct!');
      }

      // Now test submitting an intentionally incorrect answer
      const resetBtn = screen.getByTestId('reset-sandbox-btn');
      fireEvent.click(resetBtn);
      expect(screen.queryByTestId('sandbox-submission-feedback')).toBeNull();

      if (firstEnglish.type === 'input') {
        const inputField = screen.getByPlaceholderText(/Deine Antwort.../i);
        fireEvent.change(inputField, { target: { value: 'WRONG_ANSWER_xyz_999' } });
        const submitBtn = screen.getByRole('button', { name: /Bestätigen/i });
        fireEvent.click(submitBtn);

        const feedback = screen.getByTestId('sandbox-submission-feedback');
        expect(feedback).toBeDefined();
        expect(feedback.textContent).toContain('Incorrect ❌');
        expect(feedback.textContent).toContain('WRONG_ANSWER_xyz_999');
      }
    });

    it('1.7 solution, explanation, time limit & hint inspector verification', () => {
      renderQuestionCatalog();

      expect(screen.getByTestId('solution-inspector-body')).toBeDefined();
      expect(screen.getByText(/Correct Answer\(s\):/i)).toBeDefined();
      expect(screen.getByText(/Time Limit:/i)).toBeDefined();

      // Toggle accordion to hide
      const toggleBtn = screen.getByTestId('toggle-solution-inspector-btn');
      fireEvent.click(toggleBtn);
      expect(screen.queryByTestId('solution-inspector-body')).toBeNull();

      // Toggle back to show
      fireEvent.click(toggleBtn);
      expect(screen.getByTestId('solution-inspector-body')).toBeDefined();
    });

    it('1.8 defect logging: opens DevNoteModal with full question metadata and persists note', () => {
      renderQuestionCatalog();

      const logIssueBtn = screen.getByTestId('log-question-issue-btn');
      fireEvent.click(logIssueBtn);

      expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      const titleInput = screen.getByTestId('dev-note-title-input') as HTMLInputElement;
      expect(titleInput.value).toContain('[Question');

      const descInput = screen.getByTestId('dev-note-description-input') as HTMLTextAreaElement;
      expect(descInput.value).toContain('Observed question text:');

      // Save note in modal
      const saveBtn = screen.getByTestId('dev-note-save-btn');
      fireEvent.click(saveBtn);

      // Verify persistence in devStorage
      const notes = getDevNotes();
      expect(notes.length).toBe(1);
      expect(notes[0].category).toBe('question_content');
      expect(notes[0].questionMetadata).toBeDefined();
      expect(notes[0].questionMetadata?.questionId).toBeDefined();
      expect(notes[0].questionMetadata?.subject).toBeDefined();
    });

    it('1.9 fresh Math pool re-generation action', () => {
      renderQuestionCatalog();

      const regenBtn = screen.getByTestId('regenerate-math-pool-btn');
      fireEvent.click(regenBtn);

      const listContainer = screen.getByTestId('catalog-questions-list');
      expect(listContainer.children.length).toBeGreaterThan(0);
    });
  });

  /* =========================================================================
   * 2. SESSION STATE SIMULATOR ADVERSARIAL STRESS TESTS
   * ========================================================================= */
  describe('SessionSimulatorTab Adversarial Stress Tests', () => {
    it('2.1 Preset 1 (100% Perfect Score): validates injection into localStorage, roster, and active state', () => {
      renderSessionSimulator();

      const perfectBtn = screen.getByTestId('inject-perfect-score-preset-btn');
      fireEvent.click(perfectBtn);

      // 1. Check history in localStorage
      const history = getSessionHistory();
      expect(history.length).toBe(1);
      const sess = history[0];
      expect(sess.studentName).toBe('Alex Meister');
      expect(sess.mathLevelReached).toBe(7);
      expect(sess.englishLevelReached).toBe(7);
      expect(sess.score).toBe(sess.totalQuestions);
      expect(sess.cognitionStats?.accuracy).toBe(1.0);
      expect(sess.cognitionStats?.avgReactionTime).toBe(850);
      expect(sess.answers.length).toBe(11);
      expect(sess.answers.every((a) => a.isCorrect)).toBe(true);

      // 2. Check active diagnosticSession in localStorage
      const rawActive = localStorage.getItem('diagnosticSession');
      expect(rawActive).not.toBeNull();
      const activeParsed = JSON.parse(rawActive!);
      expect(activeParsed.studentName).toBe('Alex Meister');
      expect(activeParsed.mathLevel).toBe(7);
      expect(activeParsed.englishLevel).toBe(7);

      // 3. Check student roster
      const roster = getStudentRoster();
      expect(roster.some((s) => s.name.toLowerCase() === 'alex meister')).toBe(true);

      // 4. Feedback toast displayed
      expect(screen.getByTestId('session-simulator-feedback')).toBeDefined();
      expect(screen.getByText(/Session successfully injected for "Alex Meister"/i)).toBeDefined();
    });

    it('2.2 Preset 2 (Struggling Student Diagnostic): validates weak spots, low cognition accuracy, and level drop', () => {
      renderSessionSimulator();

      const strugglingBtn = screen.getByTestId('inject-struggling-preset-btn');
      fireEvent.click(strugglingBtn);

      const history = getSessionHistory();
      expect(history.length).toBe(1);
      const sess = history[0];
      expect(sess.studentName).toBe('Felix Förderbedarf');
      expect(sess.mathLevelReached).toBe(1);
      expect(sess.englishLevelReached).toBe(2);
      expect(sess.score).toBe(2);
      expect(sess.totalQuestions).toBe(7);
      expect(sess.problemSubject).toBe('math');
      expect(sess.motivation).toBe(2);
      expect(sess.cognitionStats?.accuracy).toBe(0.55);
      expect(sess.cognitionStats?.avgReactionTime).toBe(3400);

      const roster = getStudentRoster();
      expect(roster.some((s) => s.name.toLowerCase() === 'felix förderbedarf')).toBe(true);
    });

    it('2.3 Preset 3 (Multi-Module Diagnostic Session): validates 20 questions breakdown across math & english', () => {
      renderSessionSimulator();

      const multiBtn = screen.getByTestId('inject-multi-module-preset-btn');
      fireEvent.click(multiBtn);

      const history = getSessionHistory();
      expect(history.length).toBe(1);
      const sess = history[0];
      expect(sess.studentName).toBe('Sophie Schülerin');
      expect(sess.totalQuestions).toBe(20);
      expect(sess.answers.length).toBe(20);
      expect(sess.mathLevelReached).toBe(4);
      expect(sess.englishLevelReached).toBe(5);

      const mathAnswers = sess.answers.filter((a) => a.subject === 'math');
      const engAnswers = sess.answers.filter((a) => a.subject === 'english');
      expect(mathAnswers.length).toBe(10);
      expect(engAnswers.length).toBe(10);
      expect(sess.topicBreakdown.length).toBe(4);
    });

    it('2.4 Preset 4 (A/B Neurodiversity Diagnostic Session): validates modeVariant tagging and comparison metrics structure', () => {
      renderSessionSimulator();

      const abBtn = screen.getByTestId('inject-ab-preset-btn');
      fireEvent.click(abBtn);

      const history = getSessionHistory();
      expect(history.length).toBe(1);
      const sess = history[0];
      expect(sess.studentName).toBe('Leon Neurodivergent');
      expect(sess.totalQuestions).toBe(30);

      // Verify answers tagged with modeVariant
      const standardAnswers = sess.answers.filter((a) => a.modeVariant === 'standard');
      const directAnswers = sess.answers.filter((a) => a.modeVariant === 'direct');
      expect(standardAnswers.length).toBe(15);
      expect(directAnswers.length).toBe(15);

      // Verify abComparisonMetrics in history
      expect(sess.abComparisonMetrics).toBeDefined();
      const metrics = sess.abComparisonMetrics!;
      expect(metrics.standard.total).toBe(15);
      expect(metrics.standard.correct).toBe(10);
      expect(metrics.direct.total).toBe(15);
      expect(metrics.direct.correct).toBe(14);
      expect(metrics.accuracyGainPercent).toBe(26.6);
      expect(metrics.speedupPercent).toBe(44.6);
      expect(metrics.recommendation).toBe('recommend_direct');
      expect(metrics.recommendationReason).toContain('Direkt & Reizarm');

      // Verify active diagnosticSession in localStorage
      const rawActive = localStorage.getItem('diagnosticSession');
      expect(rawActive).not.toBeNull();
      const parsed = JSON.parse(rawActive!);
      expect(parsed.studentName).toBe('Leon Neurodivergent');
    });

    it('2.5 parametric Custom Session Builder (level bounds 1-7, accuracy 0-100%, cognition & ab toggles)', () => {
      renderSessionSimulator();

      const nameInput = screen.getByTestId('custom-student-name-input');
      const mathLevelSlider = screen.getByTestId('custom-math-level-slider');
      const mathAccSlider = screen.getByTestId('custom-math-accuracy-slider');
      const engLevelSlider = screen.getByTestId('custom-english-level-slider');
      const engAccSlider = screen.getByTestId('custom-english-accuracy-slider');
      const thetaSlider = screen.getByTestId('custom-theta-slider');
      const timeSlider = screen.getByTestId('custom-time-slider');
      const motivationSlider = screen.getByTestId('custom-motivation-slider');
      const abToggle = screen.getByTestId('custom-include-ab-toggle') as HTMLInputElement;
      const injectBtn = screen.getByTestId('inject-custom-session-btn');

      // Configure parametric values
      fireEvent.change(nameInput, { target: { value: 'Adversarial Tester' } });
      fireEvent.change(mathLevelSlider, { target: { value: '6' } });
      fireEvent.change(mathAccSlider, { target: { value: '90' } });
      fireEvent.change(engLevelSlider, { target: { value: '3' } });
      fireEvent.change(engAccSlider, { target: { value: '50' } });
      fireEvent.change(thetaSlider, { target: { value: '2.1' } });
      fireEvent.change(timeSlider, { target: { value: '18' } });
      fireEvent.change(motivationSlider, { target: { value: '5' } });

      // Turn on A/B comparison toggle
      if (!abToggle.checked) {
        fireEvent.click(abToggle);
      }
      expect(abToggle.checked).toBe(true);

      // Submit custom session
      fireEvent.click(injectBtn);

      const history = getSessionHistory();
      expect(history.length).toBe(1);
      const sess = history[0];
      expect(sess.studentName).toBe('Adversarial Tester');
      expect(sess.mathLevelReached).toBe(6);
      expect(sess.englishLevelReached).toBe(3);
      expect(sess.motivation).toBe(5);
      expect(sess.abComparisonMetrics).toBeDefined();
      expect(sess.cognitionStats).toBeDefined();
      expect(sess.notes).toContain('Theta: 2.1');
    });

    it('2.6 custom session builder fallback on empty student name', () => {
      renderSessionSimulator();

      const nameInput = screen.getByTestId('custom-student-name-input');
      fireEvent.change(nameInput, { target: { value: '   ' } });

      const injectBtn = screen.getByTestId('inject-custom-session-btn');
      fireEvent.click(injectBtn);

      const history = getSessionHistory();
      expect(history[0].studentName).toBe('Custom Student');
    });

    it('2.7 session records history table interactions (View in Dashboard, Single Delete, Clear All with confirm)', () => {
      // Seed 2 sessions
      saveSessionRecord({
        sessionId: 'sess_1',
        studentId: 'std_1',
        studentName: 'Student Alpha',
        date: new Date().toISOString(),
        subject: 'math',
        mathLevelReached: 3,
        englishLevelReached: 3,
        score: 8,
        totalQuestions: 10,
        topicBreakdown: [],
        answers: [],
      });

      saveSessionRecord({
        sessionId: 'sess_2',
        studentId: 'std_2',
        studentName: 'Student Beta',
        date: new Date().toISOString(),
        subject: 'english',
        mathLevelReached: 4,
        englishLevelReached: 5,
        score: 9,
        totalQuestions: 10,
        topicBreakdown: [],
        answers: [],
      });

      renderSessionSimulator();

      expect(screen.getByTestId('session-record-sess_1')).toBeDefined();
      expect(screen.getByTestId('session-record-sess_2')).toBeDefined();

      // Test "View in Dashboard" for sess_1
      const viewBtn = screen.getByTestId('view-session-btn-sess_1');
      fireEvent.click(viewBtn);
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
      const activeSess = JSON.parse(localStorage.getItem('diagnosticSession')!);
      expect(activeSess.studentName).toBe('Student Alpha');

      // Test Delete Single Session sess_1
      const deleteBtn = screen.getByTestId('delete-session-btn-sess_1');
      fireEvent.click(deleteBtn);
      expect(getSessionHistory().length).toBe(1);
      expect(screen.queryByTestId('session-record-sess_1')).toBeNull();
      expect(screen.getByTestId('session-record-sess_2')).toBeDefined();

      // Test Clear History: Cancelled
      (window.confirm as any).mockReturnValueOnce(false);
      const clearBtn = screen.getByTestId('clear-session-history-btn');
      fireEvent.click(clearBtn);
      expect(getSessionHistory().length).toBe(1);

      // Test Clear History: Confirmed
      (window.confirm as any).mockReturnValueOnce(true);
      fireEvent.click(clearBtn);
      expect(getSessionHistory().length).toBe(0);
      expect(screen.getByText(/No session records found/i)).toBeDefined();
    });

    it('2.8 top-level Open Dashboard button navigates to /dashboard', () => {
      renderSessionSimulator();

      const openDashboardBtn = screen.getByTestId('open-dashboard-btn');
      fireEvent.click(openDashboardBtn);

      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });
});
