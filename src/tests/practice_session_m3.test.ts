import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { checkAnswerCorrect, formatTime, PracticeSessionView } from '../components/PracticeSessionView';
import type { GeneratedExerciseItem, PracticeGeneratorConfig, PracticeSheet } from '../types/practice';
import { generatePracticeSheet } from '../utils/practiceGenerator';

describe('Milestone 3 — Interactive Practice & Print View Unit & Integration Tests', () => {
  describe('checkAnswerCorrect utility function', () => {
    const sampleExercise: GeneratedExerciseItem = {
      id: 'ex_test_1',
      originalQuestionId: 'orig_1',
      subject: 'math',
      topicId: 'Addition',
      topicName: 'Addition',
      level: 2,
      questionText: 'Was ist 12 + 15?',
      options: ['25', '27', '30'],
      correctAnswer: '27',
      explanation: '12 + 15 = 27',
      isVariation: false,
    };

    it('validates exact string match case-insensitively', () => {
      expect(checkAnswerCorrect('27', sampleExercise)).toBe(true);
      expect(checkAnswerCorrect(' 27 ', sampleExercise)).toBe(true);
      expect(checkAnswerCorrect('28', sampleExercise)).toBe(false);
    });

    it('supports comma and period decimal variations', () => {
      const decExercise: GeneratedExerciseItem = {
        ...sampleExercise,
        correctAnswer: '3,5',
      };
      expect(checkAnswerCorrect('3.5', decExercise)).toBe(true);
      expect(checkAnswerCorrect('3,50', decExercise)).toBe(true);
      expect(checkAnswerCorrect('3,4', decExercise)).toBe(false);
    });

    it('supports fraction answers matching numeric equivalents', () => {
      const fracExercise: GeneratedExerciseItem = {
        ...sampleExercise,
        correctAnswer: '0.5',
      };
      expect(checkAnswerCorrect('1/2', fracExercise)).toBe(true);
      expect(checkAnswerCorrect('2/4', fracExercise)).toBe(true);
    });

    it('accepts Unicode minus, Euro units, equation prefixes and rejects garbage suffixes', () => {
      const negExercise: GeneratedExerciseItem = {
        ...sampleExercise,
        correctAnswer: '-3',
      };
      const eurExercise: GeneratedExerciseItem = {
        ...sampleExercise,
        correctAnswer: '3,5',
      };
      expect(checkAnswerCorrect('−3', negExercise)).toBe(true);
      expect(checkAnswerCorrect('–3', negExercise)).toBe(true);
      expect(checkAnswerCorrect('3,50 €', eurExercise)).toBe(true);
      expect(checkAnswerCorrect('€ 3.5', eurExercise)).toBe(true);
      expect(checkAnswerCorrect('x = 27', sampleExercise)).toBe(true);
      expect(checkAnswerCorrect('27abc', sampleExercise)).toBe(false);
    });

    it('hides the solution on wrong answer in PracticeSessionView until explicitly revealed', () => {
      const sheet: PracticeSheet = {
        id: 'sheet_anti_spoiler',
        createdAt: new Date().toISOString(),
        config: {
          studentId: 'std_test',
          subjectFilter: 'math',
          topics: [{ topicId: 'Addition', topicName: 'Addition', subject: 'math', selected: true, targetLevel: 2, isWeakSpot: false }],
          questionCount: 1,
          isTimerDisabled: true,
        },
        exercises: [
          {
            ...sampleExercise,
            mascotTip: 'Rechne erst die Zehner, dann die Einer.',
          },
        ],
      };

      const { getByRole, getByTestId, container } = render(
        React.createElement(PracticeSessionView, {
          sheet,
          onFinishSession: vi.fn(),
          onBackToConfig: vi.fn(),
        })
      );

      // Pick wrong choice "25" and submit
      fireEvent.click(getByRole('button', { name: /25/ }));
      fireEvent.click(getByRole('button', { name: /Antwort überprüfen/i }));

      // No automatic solution reveal & unchosen right option "27" is NOT highlighted green
      expect(container.textContent).not.toContain('Richtige Antwort:');
      expect(container.textContent).not.toContain('12 + 15 = 27');
      const rightBtn = getByRole('button', { name: /27/ });
      expect(rightBtn.getAttribute('style') ?? '').not.toMatch(/#dcfce7|rgb\(220,\s*252,\s*231\)/i);

      // Opt-in reveal button exposes solution, explanation, and green highlight
      fireEvent.click(getByTestId('practice-reveal-solution-btn'));
      expect(container.textContent).toContain('Richtige Antwort:');
      expect(container.textContent).toContain('12 + 15 = 27');
      expect(rightBtn.getAttribute('style') ?? '').toMatch(/#dcfce7|rgb\(220,\s*252,\s*231\)/i);
      cleanup();
    });
  });

  describe('formatTime utility function', () => {
    it('formats seconds into MM:SS format', () => {
      expect(formatTime(0)).toBe('00:00');
      expect(formatTime(65)).toBe('01:05');
      expect(formatTime(600)).toBe('10:00');
      expect(formatTime(3599)).toBe('59:59');
    });
  });

  describe('Practice Sheet Generation for Interactive & Print Views', () => {
    const testConfig: PracticeGeneratorConfig = {
      studentId: 'test_student_m3',
      subjectFilter: 'both',
      topics: [
        { topicId: 'Addition', topicName: 'Addition', subject: 'math', selected: true, targetLevel: 2, isWeakSpot: true },
        { topicId: 'Vokabeln', topicName: 'Vokabeln', subject: 'english', selected: true, targetLevel: 3, isWeakSpot: false },
      ],
      questionCount: 10,
      isTimerDisabled: true,
      seed: 12345,
    };

    it('generates a practice sheet ready for PracticeSessionView and PrintableWorksheet', () => {
      const sheet = generatePracticeSheet(testConfig);
      expect(sheet).toBeDefined();
      expect(sheet.exercises.length).toBe(10);
      expect(sheet.config.isTimerDisabled).toBe(true);

      const mathExercises = sheet.exercises.filter((e) => e.subject === 'math');
      const englishExercises = sheet.exercises.filter((e) => e.subject === 'english');

      expect(mathExercises.length).toBeGreaterThan(0);
      expect(englishExercises.length).toBeGreaterThan(0);

      sheet.exercises.forEach((ex) => {
        expect(ex.questionText).toBeTruthy();
        expect(ex.correctAnswer).toBeTruthy();
        expect(ex.explanation).toBeTruthy();
      });
    });

    it('handles timer toggle configuration cleanly', () => {
      const disabledTimerConfig: PracticeGeneratorConfig = {
        ...testConfig,
        isTimerDisabled: true,
      };
      const enabledTimerConfig: PracticeGeneratorConfig = {
        ...testConfig,
        isTimerDisabled: false,
      };

      const sheetDisabled = generatePracticeSheet(disabledTimerConfig);
      const sheetEnabled = generatePracticeSheet(enabledTimerConfig);

      expect(sheetDisabled.config.isTimerDisabled).toBe(true);
      expect(sheetEnabled.config.isTimerDisabled).toBe(false);
    });
  });
});
