import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DailyMissionHeroCard } from '../components/pythagoras/DailyMissionHeroCard';
import { DailyMissionArena } from '../components/pythagoras/DailyMissionArena';
import {
  addDaysToDayKey,
  coachResetDebugDays,
  coachShiftDebugDays,
  computeNextSpacedRepetitionState,
  DAILY_INSTANT_SPEED_BONUS_MINUTES,
  DAILY_INSTANT_SPEED_BONUS_XP,
  DAILY_RECALL_BASE_MINUTES,
  DAILY_RECALL_BASE_XP,
  diffDayKeys,
  formatCountdownHms,
  generateDailyRecallQuestion,
  getDailyCadencePercent,
  getDailyRecallSummary,
  getEffectiveNow,
  getMsUntilNextMidnight,
  getNextDayCadencePercent,
  getResolvedSpacedRepetitionMap,
  recordDailyRecallTopicOutcome,
  SR_INTERVALS,
  toLocalDayKey,
} from '../pythagoras/viceCityDailyEngine';
import { evaluateMissionRun } from '../pythagoras/viceCityEngine';
import { createInitialViceCityState } from '../pythagoras/viceCityStorage';
import type { SpacedRepetitionRecord, ViceCityGameState } from '../pythagoras/viceCityTypes';

describe('Vice City Tagesmission (Spaced Repetition & FOMO Cadence)', () => {
  beforeEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('handles local calendar day math, DST-safe diffs, and midnight countdown formatting', () => {
    const d = new Date(2026, 2, 28, 22, 30, 0); // Day before EU DST spring-forward
    expect(toLocalDayKey(d)).toBe('2026-03-28');
    expect(addDaysToDayKey('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDaysToDayKey('2026-03-28', 3)).toBe('2026-03-31');
    expect(diffDayKeys('2026-03-31', '2026-03-28')).toBe(3);
    expect(diffDayKeys('2026-03-29', '2026-03-30')).toBe(-1);

    const almostMidnight = new Date(2026, 5, 10, 23, 58, 55);
    const msLeft = getMsUntilNextMidnight(almostMidnight);
    expect(msLeft).toBe(65 * 1000);
    expect(formatCountdownHms(msLeft)).toBe('00:01:05');
  });

  it('enforces the exact FOMO cadence curve (200% / 150% / 100% / 75%)', () => {
    expect(getDailyCadencePercent(-2)).toBe(200);
    expect(getDailyCadencePercent(0)).toBe(200);
    expect(getDailyCadencePercent(1)).toBe(150);
    expect(getDailyCadencePercent(2)).toBe(100);
    expect(getDailyCadencePercent(3)).toBe(75);
    expect(getDailyCadencePercent(10)).toBe(75);

    expect(getNextDayCadencePercent(0)).toBe(150);
    expect(getNextDayCadencePercent(1)).toBe(100);
    expect(getNextDayCadencePercent(2)).toBe(75);
    expect(getNextDayCadencePercent(5)).toBe(75);
  });

  it('follows FSRS-style progression 1->3->7->14->30, partial drop on mistakes, and Tier-1 crash reset', () => {
    const base: SpacedRepetitionRecord = {
      stepId: 'py-01',
      stageIndex: 0,
      intervalDays: 1,
      lastReviewedDay: '2026-12-01',
      dueDay: '2026-12-02',
      highestPassedTier: 3,
      reviewCount: 0,
      longTermMastered: false,
    };

    // Clean progression up the full ladder
    const s1 = computeNextSpacedRepetitionState(base, { cleanFirstTry: true, droppedToTier1AndFailed: false }, '2026-12-02');
    expect(s1.stageIndex).toBe(1);
    expect(s1.intervalDays).toBe(3);
    expect(s1.dueDay).toBe('2026-12-05');
    expect(s1.longTermMastered).toBe(false);

    const s2 = computeNextSpacedRepetitionState(s1, { cleanFirstTry: true, droppedToTier1AndFailed: false }, '2026-12-05');
    expect(s2.intervalDays).toBe(7);

    const s3 = computeNextSpacedRepetitionState(s2, { cleanFirstTry: true, droppedToTier1AndFailed: false }, '2026-12-12');
    expect(s3.intervalDays).toBe(14);

    const s4 = computeNextSpacedRepetitionState(s3, { cleanFirstTry: true, droppedToTier1AndFailed: false }, '2026-12-26');
    expect(s4.intervalDays).toBe(30);
    expect(s4.longTermMastered).toBe(false);

    const s5 = computeNextSpacedRepetitionState(s4, { cleanFirstTry: true, droppedToTier1AndFailed: false }, '2027-01-25');
    expect(s5.intervalDays).toBe(30);
    expect(s5.longTermMastered).toBe(true);

    // Partial drop by 1 stage on higher-tier mistake
    expect(
      computeNextSpacedRepetitionState(s5, { cleanFirstTry: false, droppedToTier1AndFailed: false }, '2027-02-24').intervalDays
    ).toBe(14);
    expect(
      computeNextSpacedRepetitionState(s3, { cleanFirstTry: false, droppedToTier1AndFailed: false }, '2026-12-26').intervalDays
    ).toBe(7);
    expect(
      computeNextSpacedRepetitionState(s2, { cleanFirstTry: false, droppedToTier1AndFailed: false }, '2026-12-12').intervalDays
    ).toBe(3);
    expect(
      computeNextSpacedRepetitionState(s1, { cleanFirstTry: false, droppedToTier1AndFailed: false }, '2026-12-05').intervalDays
    ).toBe(1);

    // Deep drop to Tier 1 and failed there -> full reset to 1 day
    const crashed = computeNextSpacedRepetitionState(
      s5,
      { cleanFirstTry: false, droppedToTier1AndFailed: true },
      '2027-02-24'
    );
    expect(crashed.stageIndex).toBe(0);
    expect(crashed.intervalDays).toBe(SR_INTERVALS[0]);
    expect(crashed.longTermMastered).toBe(false);
  });

  it('never applies weekly-curve damping to Daily Mission payouts even at >= 150 weekly minutes', () => {
    const now = new Date(2026, 11, 24, 10, 0, 0);
    const todayKey = toLocalDayKey(now);

    const state: ViceCityGameState = {
      ...createInitialViceCityState('u1', 'Alex'),
      transactions: [
        {
          id: 'tx_heavy_week',
          timestamp: now.toISOString(),
          type: 'mission_clear',
          minutes: 180,
          label: 'Heavy Week',
          stepId: 'py-01',
        },
      ],
      spacedRepetition: {
        'py-01': {
          stepId: 'py-01',
          stageIndex: 0,
          intervalDays: 1,
          lastReviewedDay: addDaysToDayKey(todayKey, -1),
          dueDay: todayKey,
          highestPassedTier: 2,
          reviewCount: 0,
        },
      },
    };

    const { report, updatedState } = recordDailyRecallTopicOutcome(
      state,
      {
        stepId: 'py-01',
        startingTier: 2,
        resolvedTier: 2,
        cleanFirstTry: true,
        wasFast: true,
        droppedToTier1AndFailed: false,
      },
      now
    );

    const expectedBaseMinutes = DAILY_RECALL_BASE_MINUTES * 2;
    const expectedBaseXp = DAILY_RECALL_BASE_XP * 2;

    expect(report.cadencePercent).toBe(200);
    expect(report.earnedMinutes).toBe(expectedBaseMinutes);
    expect(report.instantBonusMinutes).toBe(DAILY_INSTANT_SPEED_BONUS_MINUTES);
    expect(report.respectEarned).toBe(expectedBaseXp + DAILY_INSTANT_SPEED_BONUS_XP);
    expect(updatedState.vaultMinutes).toBe(expectedBaseMinutes + DAILY_INSTANT_SPEED_BONUS_MINUTES);
    expect(updatedState.lastDailyMissionCompletedDay).toBe(todayKey);
    expect(updatedState.transactions[0].type).toBe('daily_recall');
  });

  it('migrates legacy clearedMissions and prevents same-day replay from advancing SR schedule', () => {
    const day0 = new Date(2026, 11, 20, 14, 0, 0);
    const legacyState: ViceCityGameState = {
      ...createInitialViceCityState('u2', 'Mia'),
      clearedMissions: {
        'py-02': {
          stepId: 'py-02',
          bestScore: 4,
          cleanSweepClaimed: true,
          fastTracked: false,
          attempts: 1,
          clearedAt: day0.toISOString(),
        },
        'py-03': {
          stepId: 'py-03',
          bestScore: 0,
          cleanSweepClaimed: false,
          fastTracked: true, // Fast-tracked should NOT migrate
          attempts: 0,
          clearedAt: day0.toISOString(),
        },
      },
      missionTiers: { 'py-02': 3 },
    };

    const resolved = getResolvedSpacedRepetitionMap(legacyState);
    expect(resolved['py-02']).toBeDefined();
    expect(resolved['py-02'].dueDay).toBe('2026-12-21');
    expect(resolved['py-02'].highestPassedTier).toBe(2);
    expect(resolved['py-03']).toBeUndefined();

    // Same-day mission pass raises highestPassedTier without changing dueDay or stageIndex
    const pass1 = evaluateMissionRun(createInitialViceCityState('u3', 'Lukas'), 'py-01', 4, 4, 4, 40, day0);
    expect(pass1.updatedState.spacedRepetition?.['py-01'].dueDay).toBe('2026-12-21');
    expect(pass1.updatedState.spacedRepetition?.['py-01'].highestPassedTier).toBe(1);

    const pass2 = evaluateMissionRun(pass1.updatedState, 'py-01', 4, 4, 4, 40, day0);
    expect(pass2.updatedState.spacedRepetition?.['py-01'].dueDay).toBe('2026-12-21');
    expect(pass2.updatedState.spacedRepetition?.['py-01'].stageIndex).toBe(0);
    expect(pass2.updatedState.spacedRepetition?.['py-01'].highestPassedTier).toBe(2);
  });

  it('supports Coach debug day shifting and generates unique per-slot question IDs', () => {
    const base = new Date(2026, 11, 24, 9, 0, 0);
    const s0 = createInitialViceCityState('u4', 'Ben');
    const s1 = coachShiftDebugDays(s0, 1);
    expect(s1.debugDayOffset).toBe(1);
    expect(toLocalDayKey(getEffectiveNow(s1, base))).toBe('2026-12-25');
    const sReset = coachResetDebugDays(s1);
    expect(sReset.debugDayOffset).toBe(0);

    const q1 = generateDailyRecallQuestion('py-05', 2, 1);
    const q2 = generateDailyRecallQuestion('py-05', 2, 2);
    expect(q1.id).not.toBe(q2.id);
    expect(q1.id.startsWith('daily-py-05-t2-')).toBe(true);
  });

  it('renders DailyMissionHeroCard across teaser, caught-up, and active FOMO states', () => {
    // 1. Empty state -> teaser
    const emptyState = createInitialViceCityState('u5', 'Sara');
    const rEmpty = render(React.createElement(DailyMissionHeroCard, { gameState: emptyState }));
    expect(rEmpty.getByTestId('daily-mission-teaser')).toBeTruthy();
    cleanup();

    // 2. Tracked, due tomorrow -> caught-up
    const now = new Date();
    const todayKey = toLocalDayKey(now);
    const tomorrowState: ViceCityGameState = {
      ...emptyState,
      spacedRepetition: {
        'py-01': {
          stepId: 'py-01',
          stageIndex: 0,
          intervalDays: 1,
          lastReviewedDay: todayKey,
          dueDay: addDaysToDayKey(todayKey, 1),
          highestPassedTier: 1,
          reviewCount: 0,
        },
      },
    };
    const rCaughtUp = render(React.createElement(DailyMissionHeroCard, { gameState: tomorrowState }));
    expect(rCaughtUp.getByTestId('daily-mission-caught-up')).toBeTruthy();
    cleanup();

    // 3. Due today -> prominent FOMO card with countdown + loss warning + CTA
    const dueState: ViceCityGameState = {
      ...emptyState,
      spacedRepetition: {
        'py-01': {
          stepId: 'py-01',
          stageIndex: 0,
          intervalDays: 1,
          lastReviewedDay: addDaysToDayKey(todayKey, -1),
          dueDay: todayKey,
          highestPassedTier: 2,
          reviewCount: 0,
        },
      },
    };
    const onStart = vi.fn();
    const rDue = render(
      React.createElement(DailyMissionHeroCard, {
        gameState: dueState,
        onStartDailyMission: onStart,
      })
    );
    expect(rDue.getByTestId('daily-mission-hero-card')).toBeTruthy();
    expect(rDue.getByTestId('daily-mission-countdown')).toBeTruthy();
    expect(rDue.getByTestId('daily-mission-loss-warning').textContent).toContain('200%');
    expect(rDue.getByTestId('daily-mission-loss-warning').textContent).toContain('150%');
    fireEvent.click(rDue.getByTestId('start-daily-mission-btn'));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('DailyMissionArena awards instant points on fast 2/2 and enforces zero-spoiler drop-down recovery on wrong answers', () => {
    const now = new Date(2026, 11, 24, 10, 0, 0);
    const todayKey = toLocalDayKey(now);
    const state: ViceCityGameState = {
      ...createInitialViceCityState('u6', 'Tom'),
      spacedRepetition: {
        'py-06': {
          stepId: 'py-06',
          stageIndex: 1,
          intervalDays: 3,
          lastReviewedDay: addDaysToDayKey(todayKey, -3),
          dueDay: todayKey,
          highestPassedTier: 2,
          reviewCount: 1,
        },
      },
    };

    const summary = getDailyRecallSummary(state, now);
    expect(summary.dueTopics).toHaveLength(1);

    const onCompleteTopic = vi.fn((input) => ({
      stepId: input.stepId,
      startingTier: input.startingTier,
      resolvedTier: input.resolvedTier,
      cleanFirstTry: input.cleanFirstTry,
      wasFast: input.wasFast,
      droppedToTier1AndFailed: input.droppedToTier1AndFailed,
      daysOverdue: 0,
      cadencePercent: 200 as const,
      prevIntervalDays: 3 as const,
      nextIntervalDays: input.cleanFirstTry ? (7 as const) : (1 as const),
      longTermMastered: false,
      earnedMinutes: input.cleanFirstTry ? 12 : 6,
      instantBonusMinutes: input.cleanFirstTry && input.wasFast ? 2 : 0,
      respectEarned: input.cleanFirstTry ? 240 : 40,
    }));

    // Wrong answer flow: zero spoilers + tier drop-down recovery banner
    const r = render(
      React.createElement(DailyMissionArena, {
        dueTopics: summary.dueTopics,
        studentName: 'Tom',
        calmFx: false,
        onCompleteTopic,
        onBackToBoard: vi.fn(),
      })
    );

    const firstQ = generateDailyRecallQuestion('py-06', 2, 1);
    // Tier 2 must render abstract visual aid (zero readable/countable spoilers)
    expect(r.getByTestId('square-grid-abstract')).toBeTruthy();

    // Submit a wrong answer (handles both choice and number input modes)
    if (firstQ.inputMode === 'choice' && firstQ.options) {
      const wrongIdx = firstQ.options.findIndex((o) => o !== firstQ.correctAnswer);
      fireEvent.click(r.getByTestId(`daily-choice-${wrongIdx}`));
    } else {
      const wrongInput = r.getByTestId('daily-answer-input') as HTMLInputElement;
      fireEvent.change(wrongInput, { target: { value: '999999' } });
      fireEvent.click(r.getByTestId('daily-submit-btn'));
    }

    const feedbackText = r.getByTestId('daily-question-feedback').textContent ?? '';
    expect(feedbackText).not.toContain(`Richtige Lösung`);
    expect(feedbackText).not.toContain(`Lösung:`);
    // Ensure wrong answer feedback does not leak the strategy-bypassing exact label
    expect(feedbackText).toContain('Strategie-Tipp:');

    // Continue -> drops from Tier 2 down to Tier 1 recovery
    fireEvent.click(r.getByTestId('daily-continue-btn'));
    expect(r.getByTestId('daily-recovery-banner')).toBeTruthy();
    expect(r.getByTestId('daily-recovery-banner').textContent).toContain('Tier 1');

    // Now answer correctly at Tier 1 to resolve topic
    const recoveryQ = generateDailyRecallQuestion('py-06', 1, 4);
    if (recoveryQ.inputMode === 'choice' && recoveryQ.options) {
      const rightIdx = recoveryQ.options.findIndex((o) => o === recoveryQ.correctAnswer);
      fireEvent.click(r.getByTestId(`daily-choice-${rightIdx}`));
    } else {
      const recInput = r.getByTestId('daily-answer-input') as HTMLInputElement;
      fireEvent.change(recInput, { target: { value: recoveryQ.correctAnswer } });
      fireEvent.click(r.getByTestId('daily-submit-btn'));
    }

    expect(onCompleteTopic).toHaveBeenCalledTimes(1);
    expect(onCompleteTopic).toHaveBeenCalledWith(
      expect.objectContaining({
        stepId: 'py-06',
        startingTier: 2,
        resolvedTier: 1,
        cleanFirstTry: false,
        droppedToTier1AndFailed: false,
      })
    );
    expect(r.getByTestId('daily-topic-result')).toBeTruthy();
    cleanup();

    // Fast 2/2 Instant-Treffer flow
    const onCompleteFast = vi.fn((input) => ({
      stepId: input.stepId,
      startingTier: input.startingTier,
      resolvedTier: input.resolvedTier,
      cleanFirstTry: input.cleanFirstTry,
      wasFast: input.wasFast,
      droppedToTier1AndFailed: input.droppedToTier1AndFailed,
      daysOverdue: 0,
      cadencePercent: 200 as const,
      prevIntervalDays: 3 as const,
      nextIntervalDays: 7 as const,
      longTermMastered: false,
      earnedMinutes: 12,
      instantBonusMinutes: 2,
      respectEarned: 240,
    }));

    const rFast = render(
      React.createElement(DailyMissionArena, {
        dueTopics: summary.dueTopics,
        studentName: 'Tom',
        calmFx: false,
        onCompleteTopic: onCompleteFast,
        onBackToBoard: vi.fn(),
      })
    );

    const qSlot0 = generateDailyRecallQuestion('py-06', 2, 1);
    if (qSlot0.inputMode === 'choice' && qSlot0.options) {
      fireEvent.click(rFast.getByTestId(`daily-choice-${qSlot0.options.indexOf(qSlot0.correctAnswer)}`));
    } else {
      fireEvent.change(rFast.getByTestId('daily-answer-input'), { target: { value: qSlot0.correctAnswer } });
      fireEvent.click(rFast.getByTestId('daily-submit-btn'));
    }
    fireEvent.click(rFast.getByTestId('daily-continue-btn'));

    // Second question uses seed = 0 + 3 + 1 = 4
    const qSlot1 = generateDailyRecallQuestion('py-06', 2, 4);
    if (qSlot1.inputMode === 'choice' && qSlot1.options) {
      fireEvent.click(rFast.getByTestId(`daily-choice-${qSlot1.options.indexOf(qSlot1.correctAnswer)}`));
    } else {
      fireEvent.change(rFast.getByTestId('daily-answer-input'), { target: { value: qSlot1.correctAnswer } });
      fireEvent.click(rFast.getByTestId('daily-submit-btn'));
    }

    expect(onCompleteFast).toHaveBeenCalledWith(
      expect.objectContaining({
        stepId: 'py-06',
        startingTier: 2,
        resolvedTier: 2,
        cleanFirstTry: true,
        wasFast: true,
        droppedToTier1AndFailed: false,
      })
    );
    expect(rFast.getByTestId('daily-topic-result').textContent).toContain('INSTANT-TREFFER');
  });
});
