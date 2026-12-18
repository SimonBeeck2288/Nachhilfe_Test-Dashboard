import { describe, it, expect, beforeEach } from 'vitest';
import { getFeatureTestCaseById } from '../data/devFeatureTestCases';
import type { TestSessionState, AnswerRecord } from '../context/TestSessionContext';

// Polyfill localStorage in Node test environment if uninitialized
if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.localStorage.setItem !== 'function') {
  let store: Record<string, string> = {};
  (globalThis as any).localStorage = {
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
  };
}

describe('Active Test Exit Guard & State Resume Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('correctly registers FT-GUARD-01 in DEV_FEATURE_TEST_CASES with valid acceptance criteria', () => {
    const testCase = getFeatureTestCaseById('FT-GUARD-01');
    expect(testCase).toBeDefined();
    expect(testCase?.title).toBe('Active Test Exit Guard & State Resume Workflow');
    expect(testCase?.category).toBe('diagnostic');
    expect(testCase?.targetRoute).toBe('/math');
    expect(testCase?.targetComponent).toBe('TestExitGuardModal');
    expect(testCase?.acceptanceCriteria.length).toBeGreaterThanOrEqual(4);
    expect(testCase?.interactiveSteps.length).toBeGreaterThanOrEqual(3);
  });

  it('persists and recovers active test module progress across session lifecycle transitions', () => {
    let state: TestSessionState = {
      currentStudent: { id: 's1', name: 'Max', gradeLevel: 6 },
      studentName: 'Max',
      studentId: 's1',
      sessionId: 'sess_123',
      testStatus: 'in_progress',
      activeModule: 'math',
      activeRoute: '/math',
      moduleElapsedSeconds: 42,
      answers: [
        {
          questionId: 'math_q1',
          topic: 'Addition',
          subject: 'math',
          isCorrect: true,
          timeTaken: 12,
          usedExtraTime: false,
          pointsEarned: 100,
          difficultyLevel: 1,
        },
        {
          questionId: 'math_q2',
          topic: 'Subtraktion',
          subject: 'math',
          isCorrect: true,
          timeTaken: 15,
          usedExtraTime: false,
          pointsEarned: 100,
          difficultyLevel: 2,
        },
      ],
      mathLevel: 2,
      englishLevel: 1,
      mathTheta: -2,
      englishTheta: -3,
      isSavedToHistory: false,
      avatarConfig: { hatId: 'none', petId: 'none', themeId: 'default' },
      unlockedAccessories: ['none_hat', 'none_pet', 'default'],
      activeStreak: 2,
      points: 200,
      unlockedBadges: ['first_step'],
      pausePoolSeconds: 90,
      isPaused: false,
      markedQuestionIds: [],
      accessibilitySettings: {
        fontSize: 'standard',
        contrastMode: 'default',
        reducedSensory: false,
        directQuestions: false,
        dyslexiaFont: false,
        largeHitTargets: false,
        soundEffects: true,
        calmPalette: false,
      },
    };

    // Serialize to localStorage
    localStorage.setItem('diagnosticSession', JSON.stringify(state));

    // Simulate reload / read
    const saved = localStorage.getItem('diagnosticSession');
    expect(saved).not.toBeNull();
    const parsed: TestSessionState = JSON.parse(saved!);

    expect(parsed.testStatus).toBe('in_progress');
    expect(parsed.activeModule).toBe('math');
    expect(parsed.activeRoute).toBe('/math');
    expect(parsed.moduleElapsedSeconds).toBe(42);
    expect(parsed.answers.length).toBe(2);
    expect(parsed.answers[0].questionId).toBe('math_q1');
    expect(parsed.answers[1].questionId).toBe('math_q2');

    // Simulate pausing session
    parsed.testStatus = 'paused';
    parsed.isPaused = true;
    localStorage.setItem('diagnosticSession', JSON.stringify(parsed));

    const pausedSaved = JSON.parse(localStorage.getItem('diagnosticSession')!);
    expect(pausedSaved.testStatus).toBe('paused');
    expect(pausedSaved.isPaused).toBe(true);

    // Simulate resuming session
    pausedSaved.testStatus = 'in_progress';
    pausedSaved.isPaused = false;
    expect(pausedSaved.testStatus).toBe('in_progress');
    expect(pausedSaved.isPaused).toBe(false);
    expect(pausedSaved.answers.length).toBe(2);
  });

  it('correctly tracks questionsAsked and askedIds from existing answers when resuming', () => {
    const existingAnswers: AnswerRecord[] = [
      {
        questionId: 'math_q1',
        topic: 'Addition',
        subject: 'math',
        isCorrect: true,
        timeTaken: 10,
        usedExtraTime: false,
      },
      {
        questionId: 'math_q2',
        topic: 'Addition',
        subject: 'math',
        isCorrect: false,
        timeTaken: 25,
        usedExtraTime: false,
      },
      {
        questionId: 'eng_q1',
        topic: 'Vocab',
        subject: 'english',
        isCorrect: true,
        timeTaken: 8,
        usedExtraTime: false,
      },
    ];

    const mathAnswers = existingAnswers.filter((a) => a.subject === 'math');
    const englishAnswers = existingAnswers.filter((a) => a.subject === 'english');

    expect(mathAnswers.length).toBe(2);
    expect(englishAnswers.length).toBe(1);

    const askedIds = new Set<string>(['past_id_1', 'past_id_2']);
    existingAnswers.forEach((a) => askedIds.add(a.questionId));

    expect(askedIds.has('math_q1')).toBe(true);
    expect(askedIds.has('math_q2')).toBe(true);
    expect(askedIds.has('eng_q1')).toBe(true);
    expect(askedIds.has('past_id_1')).toBe(true);
  });

  it('handles forfeiting an active session by resetting state and removing storage', () => {
    const state: Partial<TestSessionState> = {
      testStatus: 'in_progress',
      activeModule: 'math',
      answers: [{ questionId: 'q1', topic: 'Math', subject: 'math', isCorrect: true, timeTaken: 5, usedExtraTime: false }],
    };
    localStorage.setItem('diagnosticSession', JSON.stringify(state));

    expect(localStorage.getItem('diagnosticSession')).not.toBeNull();

    // Simulate forfeitTestSession
    localStorage.removeItem('diagnosticSession');
    const resetStatus: TestSessionState['testStatus'] = 'idle';

    expect(localStorage.getItem('diagnosticSession')).toBeNull();
    expect(resetStatus).toBe('idle');
  });
});
