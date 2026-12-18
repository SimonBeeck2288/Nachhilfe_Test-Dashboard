import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AB_TWIN_PAIRS, saveAbTestSession, getSavedAbTestSessions } from '../data/abTestPairs';
import { AbTestPage, getStartingLevelForGrade } from '../pages/AbTestPage';
import { TestSessionProvider } from '../context/TestSessionContext';
import { saveStudentProfile, getStudentRoster, clearStudentRoster } from '../utils/studentRoster';
import type { AbTestSessionRecord } from '../types/abTest';

// Polyfill localStorage if needed
let store: Record<string, string> = {};
const mockStorage = {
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

if (typeof globalThis !== 'undefined') {
  (globalThis as any).localStorage = mockStorage;
}
if (typeof window !== 'undefined') {
  (window as any).localStorage = mockStorage;
}

describe('Standalone A/B Twin Test System with Pair-Based Regulation', () => {
  beforeEach(() => {
    mockStorage.clear();
    clearStudentRoster();
  });

  describe('1. Starting Level Grade Mapping & Data Integrity', () => {
    it('maps student grade levels correctly to starting difficulty levels', () => {
      expect(getStartingLevelForGrade(1)).toBe(1);
      expect(getStartingLevelForGrade(2)).toBe(1);
      expect(getStartingLevelForGrade(3)).toBe(2);
      expect(getStartingLevelForGrade(4)).toBe(2);
      expect(getStartingLevelForGrade(5)).toBe(3);
      expect(getStartingLevelForGrade(6)).toBe(3);
      expect(getStartingLevelForGrade(7)).toBe(4);
      expect(getStartingLevelForGrade(8)).toBe(4);
      expect(getStartingLevelForGrade(9)).toBe(5);
      expect(getStartingLevelForGrade(10)).toBe(5);
      expect(getStartingLevelForGrade(11)).toBe(6);
      expect(getStartingLevelForGrade(undefined)).toBe(2);
    });

    it('contains balanced pairs across Levels 1 through 6', () => {
      expect(AB_TWIN_PAIRS.length).toBeGreaterThanOrEqual(20);

      const levelsFound = new Set(AB_TWIN_PAIRS.map((p) => p.level));
      expect(levelsFound.has(1)).toBe(true);
      expect(levelsFound.has(2)).toBe(true);
      expect(levelsFound.has(3)).toBe(true);
      expect(levelsFound.has(4)).toBe(true);
      expect(levelsFound.has(5)).toBe(true);
      expect(levelsFound.has(6)).toBe(true);

      AB_TWIN_PAIRS.forEach((pair) => {
        expect(pair.pairId).toBeDefined();
        expect(pair.topic).toBeDefined();
        expect(['math', 'english']).toContain(pair.subject);
        expect(pair.standard.variant).toBe('standard');
        expect(pair.direct.variant).toBe('direct');
        expect(pair.standard.correctAnswer).toBeDefined();
        expect(pair.direct.correctAnswer).toBeDefined();
      });
    });
  });

  describe('2. A/B Test Session Storage Persistence with Level Progression', () => {
    it('persists session records including startingLevel, adaptedLevel, and levelProgression', () => {
      const mockRecord: AbTestSessionRecord = {
        id: 'ab_123',
        timestamp: new Date().toISOString(),
        studentName: 'Simon',
        startingLevel: 2,
        adaptedLevel: 3,
        durationMinutes: 5,
        actualDurationSeconds: 300,
        subject: 'math',
        pairResults: [
          {
            pairId: 'ab_math_l2_mul',
            topic: 'Multiplikation',
            subject: 'math',
            level: 2,
            conceptDescription: 'Einmaleins Multiplikation',
            pairOutcome: 'both_correct',
            standard: {
              questionId: 'ab_m_l2_mul_std',
              pairId: 'ab_math_l2_mul',
              topic: 'Multiplikation',
              subject: 'math',
              level: 2,
              variant: 'standard',
              text: 'Lisa verkauft 6 Gläser für 4 Euro...',
              userAnswer: '24',
              correctAnswer: '24',
              isCorrect: true,
              timeTaken: 15,
              answeredAtTimestamp: Date.now() - 10000,
            },
            direct: {
              questionId: 'ab_m_l2_mul_dir',
              pairId: 'ab_math_l2_mul',
              topic: 'Multiplikation',
              subject: 'math',
              level: 2,
              variant: 'direct',
              text: 'Berechne: 7 * 4 = ?',
              userAnswer: '28',
              correctAnswer: '28',
              isCorrect: true,
              timeTaken: 4,
              answeredAtTimestamp: Date.now() - 5000,
            },
          },
        ],
        summary: {
          standardTotal: 1,
          standardCorrect: 1,
          standardAccuracy: 1.0,
          standardAvgTime: 15,
          directTotal: 1,
          directCorrect: 1,
          directAccuracy: 1.0,
          directAvgTime: 4,
          accuracyGainPercent: 0,
          speedupSeconds: 11,
          speedupPercent: 73.3,
          startingLevel: 2,
          adaptedLevel: 3,
          levelProgression: [
            {
              pairId: 'ab_math_l2_mul',
              topic: 'Multiplikation',
              previousLevel: 2,
              newLevel: 3,
              reason: 'Beide Varianten richtig gelöst! Schwierigkeit steigt auf Level 3.',
              outcome: 'both_correct',
              timestamp: Date.now() - 5000,
            },
          ],
          attentionAnalysis: {
            firstHalfAccuracy: 1.0,
            firstHalfAvgTime: 15,
            secondHalfAccuracy: 1.0,
            secondHalfAvgTime: 4,
            accuracyDeltaPercent: 0,
            textFatigueObservation: 'Die Konzentration blieb stabil.',
          },
          verdict: 'recommend_direct',
          verdictTitle: '💡 Direkte Aufgabenstellungen funktionieren deutlich besser',
          verdictDescription: 'Mit sachlich-direkten Aufgaben sparst du durchschnittlich 11s pro Aufgabe.',
        },
      };

      saveAbTestSession(mockRecord);
      const saved = getSavedAbTestSessions();
      expect(saved.length).toBe(1);
      expect(saved[0].studentName).toBe('Simon');
      expect(saved[0].startingLevel).toBe(2);
      expect(saved[0].adaptedLevel).toBe(3);
      expect(saved[0].summary.levelProgression?.length).toBe(1);
    });
  });

  describe('3. AbTestPage User Journey & UI Controls', () => {
    it('renders the intro screen with difficulty regulation selector, subject, and student selection', () => {
      saveStudentProfile({
        name: 'Julia',
        gradeLevel: 6,
        favoriteSubject: 'Mathematik',
        problemSubject: 'Englisch',
        notes: '',
      });

      const { unmount } = render(
        React.createElement(
          TestSessionProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/ab-test'] },
            React.createElement(
              Routes,
              null,
              React.createElement(Route, { path: '/ab-test', element: React.createElement(AbTestPage, null) })
            )
          )
        )
      );

      expect(screen.getByText(/Aufgaben-Check: Textaufgaben vs. Direkte Aufgaben/i)).toBeDefined();
      expect(screen.getByText(/So funktioniert die automatische Schwierigkeits-Regulierung/i)).toBeDefined();
      expect(screen.getByText(/Start-Schwierigkeit:/i)).toBeDefined();
      expect(screen.getByText('Level 1')).toBeDefined();
      expect(screen.getByText('Level 2')).toBeDefined();
      expect(screen.getByText('Level 3')).toBeDefined();
      expect(screen.getByText('Mathematik')).toBeDefined();
      expect(screen.getByText('5 Minuten')).toBeDefined();
      expect(screen.getByText(/Aufgaben-Check jetzt starten/i)).toBeDefined();

      unmount();
    });

    it('starts test and presents active level badge and countdown', async () => {
      saveStudentProfile({
        name: 'Felix',
        gradeLevel: 3,
        favoriteSubject: 'Mathematik',
        problemSubject: '',
        notes: '',
      });

      const { unmount } = render(
        React.createElement(
          TestSessionProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/ab-test'] },
            React.createElement(
              Routes,
              null,
              React.createElement(Route, { path: '/ab-test', element: React.createElement(AbTestPage, null) })
            )
          )
        )
      );

      const startBtn = await screen.findByText(/Aufgaben-Check jetzt starten/i);
      fireEvent.click(startBtn);

      // Question 1 should be active with task counter, level badge, and countdown
      const taskLabel = await screen.findByText(/Aufgabe #1/i);
      expect(taskLabel).toBeDefined();
      expect(screen.getAllByText(/Level 2/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Verbleibende Zeit:/i)).toBeDefined();
      expect(screen.getByText(/Test beenden & Auswerten/i)).toBeDefined();

      unmount();
    });

    it('displays dedicated results screen with difficulty progression banner and 1-click activation', async () => {
      const student = saveStudentProfile({
        name: 'Hannah',
        gradeLevel: 4,
        favoriteSubject: 'Mathematik',
        problemSubject: '',
        notes: '',
      });

      // Save a completed session for Hannah
      saveAbTestSession({
        id: 'ab_session_test',
        timestamp: new Date().toISOString(),
        studentId: student.id,
        studentName: 'Hannah',
        startingLevel: 2,
        adaptedLevel: 3,
        durationMinutes: 5,
        actualDurationSeconds: 300,
        subject: 'math',
        pairResults: [
          {
            pairId: 'ab_math_l1_add',
            topic: 'Addition',
            subject: 'math',
            level: 1,
            conceptDescription: 'Addition zweier Zahlen',
            pairOutcome: 'both_correct',
            standard: {
              questionId: 'ab_m_l1_add_std',
              pairId: 'ab_math_l1_add',
              topic: 'Addition',
              subject: 'math',
              level: 1,
              variant: 'standard',
              text: 'Tim hat 7 Murmeln...',
              userAnswer: '13',
              correctAnswer: '13',
              isCorrect: true,
              timeTaken: 16,
              answeredAtTimestamp: Date.now() - 10000,
            },
            direct: {
              questionId: 'ab_m_l1_add_dir',
              pairId: 'ab_math_l1_add',
              topic: 'Addition',
              subject: 'math',
              level: 1,
              variant: 'direct',
              text: 'Berechne: 8 + 5 = ?',
              userAnswer: '13',
              correctAnswer: '13',
              isCorrect: true,
              timeTaken: 4,
              answeredAtTimestamp: Date.now() - 5000,
            },
          },
        ],
        summary: {
          standardTotal: 1,
          standardCorrect: 1,
          standardAccuracy: 1.0,
          standardAvgTime: 16,
          directTotal: 1,
          directCorrect: 1,
          directAccuracy: 1.0,
          directAvgTime: 4,
          accuracyGainPercent: 0,
          speedupSeconds: 12,
          speedupPercent: 75,
          startingLevel: 2,
          adaptedLevel: 3,
          levelProgression: [
            {
              pairId: 'ab_math_l1_add',
              topic: 'Addition',
              previousLevel: 2,
              newLevel: 3,
              reason: 'Beide richtig',
              outcome: 'both_correct',
              timestamp: Date.now(),
            },
          ],
          attentionAnalysis: {
            firstHalfAccuracy: 1.0,
            firstHalfAvgTime: 16,
            secondHalfAccuracy: 1.0,
            secondHalfAvgTime: 4,
            accuracyDeltaPercent: 0,
            textFatigueObservation: 'Die Konzentration blieb stabil.',
          },
          verdict: 'recommend_direct',
          verdictTitle: '💡 Direkte Aufgabenstellungen funktionieren deutlich besser',
          verdictDescription: 'Mit sachlich-direkten Aufgaben sparst du durchschnittlich 12s pro Aufgabe.',
        },
      });

      const { unmount } = render(
        React.createElement(
          TestSessionProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/ab-test?results=latest'] },
            React.createElement(
              Routes,
              null,
              React.createElement(Route, { path: '/ab-test', element: React.createElement(AbTestPage, null) })
            )
          )
        )
      );

      // Verify verdict banner & difficulty regulation badge
      expect(screen.getByText(/Auswertung für Hannah/i)).toBeDefined();
      expect(screen.getByText(/💡 Direkte Aufgabenstellungen funktionieren deutlich besser/i)).toBeDefined();
      expect(screen.getByText('Schwierigkeits-Regulierung:')).toBeDefined();
      expect(screen.getByText(/Gestartet auf/i)).toBeDefined();
      expect(screen.getByText(/Konzentrations- & Ausdauer-Verlauf über die Testzeit/i)).toBeDefined();
      expect(screen.getByText(/Gegenüberstellung der beiden Aufgabenstile:/i)).toBeDefined();

      // Click 1-click activate button
      const activateBtn = screen.getByText(/Direkte Aufgabenstellungen für Hannah aktivieren/i);
      fireEvent.click(activateBtn);

      // Verify profile updated in localStorage
      const updatedRoster = getStudentRoster();
      const updatedHannah = updatedRoster.find((s) => s.id === student.id);
      expect(updatedHannah?.accessibilitySettings?.directQuestions).toBe(true);
      expect(updatedHannah?.accessibilitySettings?.reducedSensory).toBe(true);

      // Verify button changes to activated state
      expect(screen.getByText(/aktiviert ✓/i)).toBeDefined();

      unmount();
    });
  });
});
