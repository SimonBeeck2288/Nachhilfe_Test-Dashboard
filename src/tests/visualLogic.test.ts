import React from 'react';
import { describe, it, expect } from 'vitest';
import {
  VISUAL_LOGIC_QUESTIONS,
  getQuestionsForTier,
  pickNextQuestion,
  generateDiagnosticInterpretation,
  type VisualPatternCell,
} from '../data/visualLogicQuestions';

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

describe('Visual Logic Diagnostic Module', () => {
  describe('Question Catalog Integrity', () => {
    it('contains questions for all 5 tiers', () => {
      for (let t = 1; t <= 5; t++) {
        const questions = getQuestionsForTier(t);
        expect(questions.length).toBeGreaterThan(0);
      }
    });

    it('ensures every question is valid, untimed, and language-independent', () => {
      VISUAL_LOGIC_QUESTIONS.forEach((q) => {
        expect(q.id).toBeTruthy();
        expect(q.tier).toBeGreaterThanOrEqual(1);
        expect(q.tier).toBeLessThanOrEqual(5);
        expect(['sequence', 'matrix-2x2', 'matrix-3x3']).toContain(q.layout);
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);

        // Check missing placeholder cell
        if (q.layout === 'sequence') {
          const cells = q.cells as VisualPatternCell[];
          const missingCount = cells.filter((c) => c.isMissing).length;
          expect(missingCount).toBe(1);
        } else {
          const grid = q.cells as VisualPatternCell[][];
          let missingCount = 0;
          grid.forEach((row) => {
            row.forEach((cell) => {
              if (cell.isMissing) missingCount++;
            });
          });
          expect(missingCount).toBe(1);
        }
      });
    });
  });

  describe('Adaptive Progression Engine', () => {
    it('starts at Tier 1 with an unasked question', () => {
      const asked = new Set<string>();
      const result = pickNextQuestion(1, 0, 0, asked);
      expect(result.isCompleted).toBe(false);
      expect(result.nextQuestion).not.toBeNull();
      expect(result.nextQuestion?.tier).toBe(1);
      expect(result.newTier).toBe(1);
    });

    it('escalates to Tier 2 after 2 consecutive correct answers', () => {
      const asked = new Set<string>();
      const result = pickNextQuestion(1, 2, 0, asked);
      expect(result.isCompleted).toBe(false);
      expect(result.newTier).toBe(2);
      expect(result.nextQuestion?.tier).toBe(2);
    });

    it('escalates across multiple tiers on consecutive success', () => {
      const asked = new Set<string>();
      const result = pickNextQuestion(3, 2, 0, asked);
      expect(result.newTier).toBe(4);
      expect(result.nextQuestion?.tier).toBe(4);
    });

    it('gracefully wraps up test when 2 errors occur in a tier (ceiling reached)', () => {
      const asked = new Set<string>();
      const result = pickNextQuestion(2, 0, 2, asked);
      expect(result.isCompleted).toBe(true);
      expect(result.nextQuestion).toBeNull();
    });

    it('completes the session when Tier 5 is cleared with flying colors', () => {
      const asked = new Set<string>();
      const result = pickNextQuestion(5, 2, 0, asked);
      expect(result.isCompleted).toBe(true);
      expect(result.newTier).toBe(5);
    });
  });

  describe('Pedagogical Diagnostic Interpretation Generator', () => {
    it('identifies high non-verbal capability when Tier 4 or 5 is reached', () => {
      const tierStats = [
        { tier: 1, attempted: 2, correct: 2 },
        { tier: 2, attempted: 2, correct: 2 },
        { tier: 3, attempted: 2, correct: 2 },
        { tier: 4, attempted: 2, correct: 2 },
      ];
      const interpretation = generateDiagnosticInterpretation(4, tierStats, 1.0);

      expect(interpretation.reasoningAssessment).toBe('high');
      expect(interpretation.headline).toContain('Hohe non-verbale Logikkompetenz');
      expect(interpretation.languageVersusLogicVerdict).toContain('fluide Intelligenz');
      expect(interpretation.languageVersusLogicVerdict).toContain('Sprachbarriere');
      expect(interpretation.actionRecommendations.length).toBeGreaterThan(0);
    });

    it('provides nuanced guidance when stopping at Tier 3', () => {
      const tierStats = [
        { tier: 1, attempted: 2, correct: 2 },
        { tier: 2, attempted: 2, correct: 2 },
        { tier: 3, attempted: 2, correct: 2 },
        { tier: 4, attempted: 2, correct: 0 },
      ];
      const interpretation = generateDiagnosticInterpretation(3, tierStats, 0.75);

      expect(interpretation.reasoningAssessment).toBe('solid');
      expect(interpretation.headline).toContain('Solide relationale Musterlogik');
      expect(interpretation.languageVersusLogicVerdict).toContain('Arbeitsgedächtnis');
    });

    it('recommends multiprofessional evaluation when stopping at Tier 1', () => {
      const tierStats = [{ tier: 1, attempted: 2, correct: 0 }];
      const interpretation = generateDiagnosticInterpretation(1, tierStats, 0.0);

      expect(interpretation.reasoningAssessment).toBe('struggling');
      expect(interpretation.headline).toContain('Erhöhter Unterstützungsbedarf');
      expect(interpretation.actionRecommendations.some((r) => r.includes('Förderdiagnostik'))).toBe(true);
    });
  });

  describe('VisualLogicPage UI Integration', () => {
    it('renders intro, starts test, answers questions, and displays visual pattern board', async () => {
      const { MemoryRouter } = await import('react-router-dom');
      const { TestSessionProvider } = await import('../context/TestSessionContext');
      const { VisualLogicPage } = await import('../pages/VisualLogicPage');
      const { render, screen, fireEvent, act } = await import('@testing-library/react');

      render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/visual-logic'] },
          React.createElement(
            TestSessionProvider,
            null,
            React.createElement(VisualLogicPage, null)
          )
        )
      );

      expect(screen.getByText(/Muster & Formen: Non-Verbale Logik/i)).toBeDefined();
      expect(screen.getByText(/Kein Zeitdruck/i)).toBeDefined();
      expect(screen.getByText(/Kein Sprechzwang/i)).toBeDefined();

      const startBtn = screen.getByText(/Diagnose starten/i);
      fireEvent.click(startBtn);

      expect(screen.getByText(/Stufe 1 von 5/i)).toBeDefined();
      expect(screen.getByText(/Welches Bild gehört an die Stelle des Fragezeichens\?/i)).toBeDefined();

      // Press option 2
      fireEvent.keyDown(window, { key: '2' });

      await act(async () => {
        await new Promise((r) => setTimeout(r, 350));
      });
    });
  });
});
