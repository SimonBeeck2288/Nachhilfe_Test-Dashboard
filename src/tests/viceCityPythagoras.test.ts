import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PYTHAGORAS_STEPS } from '../microsteps/pythagorasCurriculum';
import { isMicroAnswerCorrect } from '../microsteps/engine';
import { ViceMissionScene } from '../components/pythagoras/ViceMissionScene';
import { BreakdownMinigame } from '../components/pythagoras/BreakdownMinigame';
import { HeistRunArena } from '../components/pythagoras/HeistRunArena';
import { DistrictMissionBoard } from '../components/pythagoras/DistrictMissionBoard';
import { DistrictRecapArena } from '../components/pythagoras/DistrictRecapArena';
import {
  getDistrictForStep,
  getRespectRank,
  getViceMissionMeta,
  VICE_DISTRICTS,
  VICE_MISSIONS,
} from '../pythagoras/viceCityData';
import {
  applyFastTrackCalibration,
  applyWeeklyCurve,
  awardBossRecoveryMinutes,
  awardBreakdownBonus,
  BOSS_EQUIPMENT_CATALOG,
  BOSS_RUN_LENGTH,
  clampQuestionSeconds,
  coachAdjustVault,
  coachToggleDistrictUnlocked,
  coachToggleMissionCleared,
  commitBossEntry,
  distributeRecoveryShares,
  evaluateBossRun,
  evaluateDistrictRecap,
  evaluateMissionRun,
  generateDistrictBossQuestions,
  generateDistrictRecapQuestions,
  generateEquipmentPrepQuestions,
  generateMissionRunQuestions,
  getBossWagerBounds,
  getCampaignStats,
  getDistrictAccessStatus,
  getDistrictEarnedMinutes,
  getMissionTier,
  getNextPendingBossDistrictId,
  getNextRecommendedAction,
  getNextRecommendedStepId,
  getPreparedBossEquipment,
  getPreviousDistrict,
  getWeeklyCurveMultiplier,
  getWeeklyEarnedMinutes,
  grantPreparedBossEquipment,
  isDistrictBossUnlocked,
  MISSION_RUN_LENGTH,
  RECAP_BONUS_MINUTES,
  RECAP_RUN_LENGTH,
  redeemVaultMinutes,
} from '../pythagoras/viceCityEngine';
import {
  ALL_VICE_STEP_IDS,
  generateTieredMissionQuestions,
  getMissionTitle,
} from '../pythagoras/viceCityTiers';
import { buildTaskBreakdown } from '../pythagoras/breakdownGenerator';
import { buildStagnationTeacherPrompt, GEMINI_APP_URL } from '../pythagoras/viceCityPromptBuilder';
import {
  getSavedGeminiApiKey,
  getSavedGeminiModel,
  saveGeminiApiKey,
  saveGeminiModel,
  sendGeminiCoachTurn,
} from '../pythagoras/viceCityGeminiClient';
import {
  clearCoachPin,
  createInitialViceCityState,
  hasCoachPin,
  loadViceCityState,
  resetViceCityState,
  saveViceCityState,
  setCoachPin,
  verifyCoachPin,
} from '../pythagoras/viceCityStorage';
import type { MissionTier } from '../pythagoras/viceCityTypes';

describe('Vice City: 8 Districts, 32 Atomic Missions & 4 Adaptive Tiers', () => {
  it('maps all 8 districts and all 32 atomic missions cleanly including all 26 Pythagoras steps', () => {
    expect(VICE_DISTRICTS).toHaveLength(8);
    const mappedIds = VICE_DISTRICTS.flatMap((d) => d.stepIds);
    expect(mappedIds).toHaveLength(32);
    expect(ALL_VICE_STEP_IDS).toHaveLength(32);

    for (const step of PYTHAGORAS_STEPS) {
      expect(mappedIds).toContain(step.id);
    }

    for (const stepId of ALL_VICE_STEP_IDS) {
      expect(mappedIds).toContain(stepId);
      expect(VICE_MISSIONS[stepId]).toBeDefined();
      const meta = getViceMissionMeta(stepId);
      expect(meta.codename.length).toBeGreaterThan(2);
      expect(meta.heistContext.length).toBeGreaterThan(10);
      expect(meta.proTip.length).toBeGreaterThan(10);
      expect(getMissionTitle(stepId).length).toBeGreaterThan(3);
      expect(getDistrictForStep(stepId).stepIds).toContain(stepId);
    }
  });

  it('generates 4 valid questions across all 4 Tiers for every mission and keeps decimals & negatives strictly separated first', () => {
    const tiers: MissionTier[] = [1, 2, 3, 4];
    for (const stepId of ALL_VICE_STEP_IDS) {
      for (const tier of tiers) {
        const qs = generateTieredMissionQuestions(stepId, tier, 0, MISSION_RUN_LENGTH);
        expect(qs).toHaveLength(MISSION_RUN_LENGTH);
        qs.forEach((q) => {
          expect(q.stepId).toBe(stepId);
          expect(isMicroAnswerCorrect(q, q.correctAnswer)).toBe(true);

          // Strict separation check: vc-dec-1 & vc-dec-2 must never produce negative answers
          if (stepId === 'vc-dec-1' || stepId === 'vc-dec-2') {
            expect(Number(q.correctAnswer.replace(',', '.'))).toBeGreaterThanOrEqual(0);
          }
          // Strict separation check: vc-neg-1 & vc-neg-2 must never contain decimal commas
          if (stepId === 'vc-neg-1' || stepId === 'vc-neg-2') {
            expect(q.prompt).not.toContain(',');
          }
        });
      }
    }

    // Tier 1 subtraction (py-03) stays in gentle 0-9 range
    const py03Tier1 = generateTieredMissionQuestions('py-03', 1, 0);
    py03Tier1.forEach((q) => {
      const nums = (q.prompt.match(/\d+/g) ?? []).map(Number);
      expect(Math.max(...nums)).toBeLessThanOrEqual(9);
    });

    for (const district of VICE_DISTRICTS) {
      const bossQs = generateDistrictBossQuestions(district.id, 0);
      expect(bossQs).toHaveLength(BOSS_RUN_LENGTH);
      bossQs.forEach((q) => {
        expect(district.stepIds).toContain(q.stepId);
        expect(isMicroAnswerCorrect(q, q.correctAnswer)).toBe(true);
      });
    }
  });
});

describe('Vice City: Adaptive Tier Scaling, Stagnation & Effort-Based Economy', () => {
  let baseState = createInitialViceCityState('student_vc_1', 'Max');
  const monday = new Date('2026-12-14T15:00:00.000Z');

  beforeEach(() => {
    baseState = createInitialViceCityState('student_vc_1', 'Max');
  });

  it('climbs tier on pass, drops tier on fail, and flags stagnation after 2 consecutive fails', () => {
    expect(getMissionTier(baseState, 'py-03')).toBe(1);

    // Pass Tier 1 -> climbs to Tier 2
    const pass1 = evaluateMissionRun(baseState, 'py-03', 4, 4, 4, 120, monday);
    expect(pass1.passed).toBe(true);
    expect(pass1.tier).toBe(1);
    expect(pass1.nextTier).toBe(2);
    expect(pass1.isStagnating).toBe(false);
    expect(getMissionTier(pass1.updatedState, 'py-03')).toBe(2);

    // Fail Tier 2 -> drops back to Tier 1, consecutiveFails = 1 (not stagnating yet)
    const fail1 = evaluateMissionRun(pass1.updatedState, 'py-03', 1, 4, 1, 180, monday);
    expect(fail1.passed).toBe(false);
    expect(fail1.tier).toBe(2);
    expect(fail1.nextTier).toBe(1);
    expect(fail1.consecutiveFails).toBe(1);
    expect(fail1.isStagnating).toBe(false);

    // Fail again -> stays at Tier 1, consecutiveFails = 2 -> stagnation triggered!
    const fail2 = evaluateMissionRun(fail1.updatedState, 'py-03', 2, 4, 1, 180, monday);
    expect(fail2.passed).toBe(false);
    expect(fail2.nextTier).toBe(1);
    expect(fail2.consecutiveFails).toBe(2);
    expect(fail2.isStagnating).toBe(true);

    // Breakdown bonus adds +1 Min & Respect
    const bd = awardBreakdownBonus(fail2.updatedState, 'py-03', monday);
    expect(bd.earnedMinutes).toBe(1);
    expect(bd.updatedState.vaultMinutes).toBe(fail2.updatedState.vaultMinutes + 1);
  });

  it('awards front-loaded first-clear minutes + clean sweep bonus and effort loot on fails/replays', () => {
    const failed = evaluateMissionRun(baseState, 'py-01', 2, 4, 1, 240, monday);
    expect(failed.passed).toBe(false);
    expect(failed.earnedMinutes).toBe(4);

    const cleared = evaluateMissionRun(failed.updatedState, 'py-01', 4, 4, 4, 180, monday);
    expect(cleared.passed).toBe(true);
    expect(cleared.isFirstClear).toBe(true);
    expect(cleared.earnedMinutes).toBe(12);
    expect(cleared.cleanSweepMinutes).toBe(2);

    const replay = evaluateMissionRun(cleared.updatedState, 'py-01', 3, 4, 2, 120, monday);
    expect(replay.passed).toBe(true);
    expect(replay.isFirstClear).toBe(false);
    expect(replay.earnedMinutes).toBeGreaterThanOrEqual(3);
    expect(replay.earnedMinutes).toBeLessThan(cleared.earnedMinutes);
  });

  it('flattens the weekly curve gently after 60 and 110 weekly earned minutes while staying >= 1 Min', () => {
    expect(getWeeklyCurveMultiplier(0)).toBe(1.0);
    expect(getWeeklyCurveMultiplier(60)).toBe(0.65);
    expect(getWeeklyCurveMultiplier(110)).toBe(0.35);
    expect(applyWeeklyCurve(12, 20)).toBe(12);
    expect(applyWeeklyCurve(12, 75)).toBe(8);
    expect(applyWeeklyCurve(12, 130)).toBe(4);
    expect(applyWeeklyCurve(1, 200)).toBe(1);

    let state = baseState;
    for (const id of ['py-01', 'py-02', 'py-03', 'vc-mix-1', 'py-04', 'py-05']) {
      state = evaluateMissionRun(state, id, 4, 4, 4, 180, monday).updatedState;
    }
    expect(getWeeklyEarnedMinutes(state, monday)).toBeGreaterThanOrEqual(60);
    expect(isDistrictBossUnlocked(state, 'py_grundlagen')).toBe(true);
    const bounds = getBossWagerBounds(state, 'py_grundlagen');
    const committed = commitBossEntry(state, 'py_grundlagen', bounds.maxWager, monday);
    const bossRes = evaluateBossRun(
      committed.updatedState,
      'py_grundlagen',
      6,
      BOSS_RUN_LENGTH,
      240,
      committed.wagerMinutes,
      monday
    );
    expect(bossRes.passed).toBe(true);
    expect(bossRes.returnedMinutes).toBe(committed.wagerMinutes * 2);
    expect(bossRes.netMinutesDelta).toBe(committed.wagerMinutes);
  });

  it('clamps seconds, supports Fast-Track, Coach vault redemption, and mission override', () => {
    expect(clampQuestionSeconds(0)).toBe(5);
    expect(clampQuestionSeconds(300)).toBe(90);

    const { updatedState, bonusMinutes } = applyFastTrackCalibration(
      baseState,
      ['py-01', 'py-02', 'py-03', 'vc-mix-1', 'py-04', 'py-05'],
      monday
    );
    expect(bonusMinutes).toBe(10);
    expect(getNextRecommendedStepId(updatedState)).toBe('vc-dec-1');

    let state = redeemVaultMinutes(updatedState, 50, 'Session', monday);
    expect(state.vaultMinutes).toBe(0);

    state = coachAdjustVault(state, 15, 'Bonus', monday);
    expect(state.vaultMinutes).toBe(15);

    state = coachToggleMissionCleared(state, 'vc-dec-1', monday);
    expect(state.clearedMissions['vc-dec-1']).toBeDefined();

    const stats = getCampaignStats(state);
    expect(stats.totalMissionsCount).toBe(32);
    expect(stats.totalBossesCount).toBe(8);
    expect(getRespectRank(state.respectXp).id).toBe('rookie');
  });
});

describe('Vice City: Foolproof Breakdown Minigame & Gemini KI-Coach Prompt', () => {
  it('generates mathematically exact mini-lock steps and foolproof explanations across all operation types', () => {
    const cases: Array<{ stepId: string; prompt: string; expectedFinal: string; minSteps: number }> = [
      { stepId: 'py-03', prompt: '46 − 14 = ?', expectedFinal: '32', minSteps: 3 },
      { stepId: 'py-03', prompt: '64 − 28 = ?', expectedFinal: '36', minSteps: 3 },
      { stepId: 'py-02', prompt: '24 + 15 = ?', expectedFinal: '39', minSteps: 3 },
      { stepId: 'py-02', prompt: '36 + 27 = ?', expectedFinal: '63', minSteps: 3 },
      { stepId: 'vc-dec-1', prompt: '0,3 + 1,7 = ?', expectedFinal: '2', minSteps: 2 },
      { stepId: 'vc-dec-2', prompt: '6,4 − 2,8 = ?', expectedFinal: '3,6', minSteps: 2 },
      { stepId: 'vc-neg-1', prompt: '-5 + (-5) = ?', expectedFinal: '-10', minSteps: 2 },
      { stepId: 'vc-neg-1', prompt: '-5 + 3 = ?', expectedFinal: '-2', minSteps: 2 },
      { stepId: 'vc-neg-1', prompt: '-5 + 8 = ?', expectedFinal: '3', minSteps: 2 },
      { stepId: 'vc-neg-2', prompt: '3 − 5 = ?', expectedFinal: '-2', minSteps: 2 },
      { stepId: 'vc-neg-2', prompt: '-2 − 4 = ?', expectedFinal: '-6', minSteps: 2 },
      { stepId: 'py-04', prompt: '7 · 6 = ?', expectedFinal: '42', minSteps: 3 },
      { stepId: 'py-09', prompt: '3² + 4² = ?', expectedFinal: '25', minSteps: 3 },
      { stepId: 'py-14', prompt: 'a² + 16 = 25   →   a = ?', expectedFinal: '3', minSteps: 2 },
    ];

    for (const c of cases) {
      const bd = buildTaskBreakdown(
        {
          id: 'test-q',
          stepId: c.stepId,
          prompt: c.prompt,
          inputMode: 'number',
          correctAnswer: c.expectedFinal,
          hint: 'Schritt für Schritt.',
        },
        c.stepId
      );
      expect(bd.steps.length).toBeGreaterThanOrEqual(c.minSteps);
      expect(bd.steps[bd.steps.length - 1].answer).toBe(c.expectedFinal);
      expect(bd.whyItWorks.length).toBeGreaterThan(25);
    }
  });

  it('builds a tailored Socratic German teacher prompt for Gemini on stagnation', () => {
    expect(GEMINI_APP_URL).toBe('https://gemini.google.com/notebook/e1da75f1-404a-4cc6-9229-05554e0ffbbe');
    const prompt = buildStagnationTeacherPrompt({
      studentName: 'Max',
      missionCodename: 'Cut & Drop (−)',
      stepTitle: 'Minus rechnen bis 100',
      tier: 3,
      consecutiveFails: 2,
      missedQuestions: [{ prompt: '64 − 28 = ?', userAnswer: '44', correctAnswer: '36' }],
    });
    expect(prompt).toContain('Max');
    expect(prompt).toContain('64 − 28 = ?');
    expect(prompt).toContain('44');
    expect(prompt).toContain('36');
    expect(prompt).toContain('NIEMALS DIE FERTIGE LÖSUNG VERRATEN');
  });

  it('builds clear single-digit decimal breakdowns with explicit acceptedAnswers including dot and trailing zeros', () => {
    const decimalCases = [
      { prompt: '0,2 + 0,5 = ?', stepId: 'vc-dec-1', intermediate: '7', final: '0,7', accepted: ['0,7', '0.7', '0,70', '0.70'] },
      { prompt: '0,2 + 0,3 = ?', stepId: 'vc-dec-1', intermediate: '5', final: '0,5', accepted: ['0,5', '0.5', '0,50', '0.50'] },
      { prompt: '0,3 + 0,2 = ?', stepId: 'vc-dec-1', intermediate: '5', final: '0,5', accepted: ['0,5', '0.5', '0,50', '0.50'] },
      { prompt: '0,8 − 0,3 = ?', stepId: 'vc-dec-2', intermediate: '5', final: '0,5', accepted: ['0,5', '0.5', '0,50', '0.50'] },
      { prompt: '0.2 + 0.5 = ?', stepId: 'vc-dec-1', intermediate: '7', final: '0,7', accepted: ['0,7', '0.7', '0,70', '0.70'] },
    ];

    for (const c of decimalCases) {
      const bd = buildTaskBreakdown(
        {
          id: `dec-${c.prompt}`,
          stepId: c.stepId,
          prompt: c.prompt,
          inputMode: 'number',
          correctAnswer: c.final,
          hint: 'Euro & 10-Cent-Stücke.',
        },
        c.stepId
      );
      expect(bd.steps).toHaveLength(2);
      expect(bd.steps[0].answer).toBe(c.intermediate);
      expect(bd.steps[1].answer).toBe(c.final);
      expect(bd.steps[1].prompt).toContain('0,…');
      for (const acc of c.accepted) {
        expect(bd.steps[1].acceptedAnswers).toContain(acc);
      }
    }
  });

  it('guides decimal Safe-Cracker steps cleanly, accepts comma/dot/trailing-zero answers, and supports direct crack', () => {
    const makeOutcome = (id: string, prompt: string, correctAnswer: string) => ({
      question: {
        id,
        stepId: 'vc-dec-1',
        prompt,
        inputMode: 'number' as const,
        correctAnswer,
        hint: 'Denk an Euro & 10-Cent-Stücke.',
        numericTolerance: 0.01,
      },
      userAnswer: '0,9',
      isCorrect: false,
      elapsedSeconds: 10,
      proTip: 'Euro & 10-Cent-Stücke.',
    });

    // 1. Two-step flow for 0,2 + 0,5 = ? across all accepted formats
    for (const finalInput of ['0,7', '0.7', '0,70', '0.70']) {
      const onTaskCracked = vi.fn(() => 1);
      const { getByRole, getByTestId, getByText } = render(
        React.createElement(BreakdownMinigame, {
          missedItems: [makeOutcome('q-02-05', '0,2 + 0,5 = ?', '0,7')],
          onTaskCracked,
          onAskKiCoach: vi.fn(),
        })
      );

      const input = getByRole('textbox');
      const submitBtn = getByRole('button', { name: /Knacken/i });

      // Wrong answer displays clear error feedback and keeps safe locked
      fireEvent.change(input, { target: { value: '9' } });
      fireEvent.click(submitBtn);
      expect(getByTestId('breakdown-wrong-feedback').textContent).toContain('9');
      expect(onTaskCracked).not.toHaveBeenCalled();

      // Correct intermediate step unlocks Schloss 1 with explicit confirmation
      fireEvent.change(input, { target: { value: '7' } });
      fireEvent.click(submitBtn);
      expect(getByTestId('breakdown-step-unlocked').textContent).toContain('Schloss 1 geknackt');

      // Final step accepts comma, dot, and trailing zeros
      fireEvent.change(input, { target: { value: finalInput } });
      fireEvent.click(submitBtn);
      expect(onTaskCracked).toHaveBeenCalledTimes(1);
      expect(getByText(/SAFE GEKNACKT/i)).toBeTruthy();
      cleanup();
    }

    // 2. Direct-crack shortcut when final answer is entered on Schloss 1
    for (const earlyInput of ['0,7', '0.70']) {
      const onTaskCracked = vi.fn(() => 1);
      const { getByRole, getByTestId } = render(
        React.createElement(BreakdownMinigame, {
          missedItems: [makeOutcome('q-02-05-direct', '0,2 + 0,5 = ?', '0,7')],
          onTaskCracked,
          onAskKiCoach: vi.fn(),
        })
      );

      fireEvent.change(getByRole('textbox'), { target: { value: earlyInput } });
      fireEvent.click(getByRole('button', { name: /Knacken/i }));
      expect(getByTestId('breakdown-final-early-banner').textContent).toContain(
        'ist schon das richtige Endergebnis'
      );
      expect(onTaskCracked).not.toHaveBeenCalled();

      fireEvent.click(getByTestId('breakdown-crack-direct-btn'));
      expect(onTaskCracked).toHaveBeenCalledTimes(1);
      cleanup();
    }

    // 3. Same flow for 0,2 + 0,3 = ? (both two-step and direct crack)
    for (const finalInput of ['0,5', '0.5', '0,50', '0.50']) {
      const onTaskCracked = vi.fn(() => 1);
      const { getByRole, getByTestId } = render(
        React.createElement(BreakdownMinigame, {
          missedItems: [makeOutcome('q-02-03', '0,2 + 0,3 = ?', '0,5')],
          onTaskCracked,
          onAskKiCoach: vi.fn(),
        })
      );

      const input = getByRole('textbox');
      const submitBtn = getByRole('button', { name: /Knacken/i });
      fireEvent.change(input, { target: { value: '5' } });
      fireEvent.click(submitBtn);
      expect(getByTestId('breakdown-step-unlocked').textContent).toContain('Schloss 1 geknackt');

      fireEvent.change(input, { target: { value: finalInput } });
      fireEvent.click(submitBtn);
      expect(onTaskCracked).toHaveBeenCalledTimes(1);
      cleanup();
    }

    const onDirectCracked = vi.fn(() => 1);
    const { getByRole, getByTestId } = render(
      React.createElement(BreakdownMinigame, {
        missedItems: [makeOutcome('q-02-03-direct', '0,2 + 0,3 = ?', '0,5')],
        onTaskCracked: onDirectCracked,
        onAskKiCoach: vi.fn(),
      })
    );
    fireEvent.change(getByRole('textbox'), { target: { value: '0,5' } });
    fireEvent.click(getByRole('button', { name: /Knacken/i }));
    fireEvent.click(getByTestId('breakdown-crack-direct-btn'));
    expect(onDirectCracked).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it('guides decimal subtraction Safe-Cracker steps (vc-dec-2 & vc-mix-2) cleanly and supports direct crack', () => {
    const makeSubOutcome = (id: string, stepId: string, prompt: string, correctAnswer: string) => ({
      question: {
        id,
        stepId,
        prompt,
        inputMode: 'number' as const,
        correctAnswer,
        hint: 'Denk an Euro & 10-Cent-Stücke.',
        numericTolerance: 0.01,
      },
      userAnswer: '9,9',
      isCorrect: false,
      elapsedSeconds: 10,
      proTip: 'Euro & 10-Cent-Stücke.',
    });

    const cases = [
      {
        id: 'sub-t1',
        stepId: 'vc-dec-2',
        prompt: '0,8 − 0,3 = ?',
        correctAnswer: '0,5',
        step1: '5',
        finalInputs: ['0,5', '0.5', '0,50', '0.50'],
        directInputs: ['0,5', '0.50'],
      },
      {
        id: 'sub-t2',
        stepId: 'vc-dec-2',
        prompt: '1 − 0,3 = ?',
        correctAnswer: '0,7',
        step1: '7',
        finalInputs: ['0,7', '0.70'],
        directInputs: ['0,7'],
      },
      {
        id: 'sub-t4',
        stepId: 'vc-dec-2',
        prompt: '6,4 − 2,8 = ?',
        correctAnswer: '3,6',
        step1: '36',
        finalInputs: ['3,6', '3.60'],
        directInputs: ['3,6'],
      },
      {
        id: 'sub-mix',
        stepId: 'vc-mix-2',
        prompt: '1,0 − 2,5 = ?',
        correctAnswer: '-1,5',
        step1: '1,5',
        finalInputs: ['−1,5'],
        directInputs: ['-1.50'],
      },
    ];

    for (const c of cases) {
      for (const finalInput of c.finalInputs) {
        const onTaskCracked = vi.fn(() => 1);
        const { getByRole, getByTestId, getByText } = render(
          React.createElement(BreakdownMinigame, {
            missedItems: [makeSubOutcome(`${c.id}-${finalInput}`, c.stepId, c.prompt, c.correctAnswer)],
            onTaskCracked,
            onAskKiCoach: vi.fn(),
          })
        );

        const input = getByRole('textbox');
        const submitBtn = getByRole('button', { name: /Knacken/i });
        fireEvent.change(input, { target: { value: c.step1 } });
        fireEvent.click(submitBtn);
        expect(getByTestId('breakdown-step-unlocked').textContent).toContain('Schloss 1 geknackt');

        fireEvent.change(input, { target: { value: finalInput } });
        fireEvent.click(submitBtn);
        expect(onTaskCracked).toHaveBeenCalledTimes(1);
        expect(getByText(/SAFE GEKNACKT/i)).toBeTruthy();
        cleanup();
      }

      for (const directInput of c.directInputs) {
        const onTaskCracked = vi.fn(() => 1);
        const { getByRole, getByTestId } = render(
          React.createElement(BreakdownMinigame, {
            missedItems: [makeSubOutcome(`${c.id}-direct-${directInput}`, c.stepId, c.prompt, c.correctAnswer)],
            onTaskCracked,
            onAskKiCoach: vi.fn(),
          })
        );

        fireEvent.change(getByRole('textbox'), { target: { value: directInput } });
        fireEvent.click(getByRole('button', { name: /Knacken/i }));
        expect(getByTestId('breakdown-final-early-banner').textContent).toContain(
          'ist schon das richtige Endergebnis'
        );
        expect(onTaskCracked).not.toHaveBeenCalled();

        fireEvent.click(getByTestId('breakdown-crack-direct-btn'));
        expect(onTaskCracked).toHaveBeenCalledTimes(1);
        cleanup();
      }
    }
  });

  it('generates 6 unique boss question IDs for every district including 5-step Coral Keys', () => {
    for (const district of VICE_DISTRICTS) {
      const bossQs = generateDistrictBossQuestions(district.id, 0);
      expect(bossQs).toHaveLength(BOSS_RUN_LENGTH);
      const ids = bossQs.map((q) => q.id);
      expect(new Set(ids).size).toBe(BOSS_RUN_LENGTH);
    }
  });

  it('normalizes Unicode minus signs and trailing numeric words without breaking choice options', () => {
    expect(
      isMicroAnswerCorrect(
        { id: 'u1', stepId: 'vc-neg-2', prompt: '3 − 5 = ?', inputMode: 'number', correctAnswer: '-2', hint: '' },
        '−2'
      )
    ).toBe(true);
    expect(
      isMicroAnswerCorrect(
        { id: 'u2', stepId: 'vc-dec-1', prompt: '2 + 5 = ?', inputMode: 'number', correctAnswer: '7', hint: '' },
        '7 Zehntel'
      )
    ).toBe(true);
    expect(
      isMicroAnswerCorrect(
        { id: 'u3', stepId: 'vc-dec-1', prompt: '0,2 + 0,5 = ?', inputMode: 'number', correctAnswer: '0,7', hint: '' },
        '0,7 Euro'
      )
    ).toBe(true);
    expect(
      isMicroAnswerCorrect(
        { id: 'u4', stepId: 'py-16', prompt: 'Rechtwinklig?', inputMode: 'choice', options: ['Ja, rechtwinklig', 'Nein, nicht rechtwinklig'], correctAnswer: 'Ja, rechtwinklig', hint: '' },
        'Ja, rechtwinklig'
      )
    ).toBe(true);
    expect(
      isMicroAnswerCorrect(
        { id: 'u5', stepId: 'py-16', prompt: 'Rechtwinklig?', inputMode: 'choice', options: ['Ja, rechtwinklig', 'Nein, nicht rechtwinklig'], correctAnswer: 'Ja, rechtwinklig', hint: '' },
        'Nein, nicht rechtwinklig'
      )
    ).toBe(false);
  });
});

describe('Vice City: Storage, Story Beats & 32 Live Visual Scenes', () => {
  it('persists vault, tiers, fails, and calmFx preference per student', () => {
    const fresh = resetViceCityState('vc_persist_1', 'Lena', true);
    expect(fresh.calmFx).toBe(true);

    const afterRun = evaluateMissionRun(fresh, 'py-01', 4, 4, 4, 120).updatedState;
    saveViceCityState({ ...afterRun, calmFx: false });

    const reloaded = loadViceCityState('vc_persist_1', 'Lena', true);
    expect(reloaded.calmFx).toBe(false);
    expect(reloaded.missionTiers['py-01']).toBe(2);

    // Coach PIN hash verification
    clearCoachPin();
    expect(hasCoachPin()).toBe(false);
    expect(setCoachPin('12')).toBe(false); // too short
    expect(setCoachPin('4290')).toBe(true);
    expect(hasCoachPin()).toBe(true);
    expect(verifyCoachPin('4290')).toBe(true);
    expect(verifyCoachPin('0000')).toBe(false);
    clearCoachPin();
  });

  it('renders a live ViceMissionScene for all 32 missions', () => {
    for (const stepId of ALL_VICE_STEP_IDS) {
      const [q] = generateMissionRunQuestions(stepId, 0, 2);
      const { getByTestId } = render(
        React.createElement(ViceMissionScene, {
          question: q,
          stepId,
          isSolved: false,
          isCorrect: false,
        })
      );
      expect(getByTestId(`vice-scene-${stepId}`)).toBeTruthy();
      cleanup();
    }
  });

  it('does not spoil solutions on wrong answers in ViceMissionScene, HeistRunArena, or Breakdown hints', () => {
    // 1. ViceMissionScene: wrong keeps ? / ?,? €, correct reveals value
    const decQ = {
      id: 'spoiler-dec',
      stepId: 'vc-dec-1',
      prompt: '0,2 + 0,5 = ?',
      inputMode: 'number' as const,
      correctAnswer: '0,7',
      hint: 'Denk an Euro & 10-Cent-Stücke.',
    };
    const decWrong = render(
      React.createElement(ViceMissionScene, {
        question: decQ,
        stepId: 'vc-dec-1',
        isSolved: true,
        isCorrect: false,
      })
    );
    expect(decWrong.container.textContent).toContain('RECALIBRATED');
    expect(decWrong.container.textContent).toContain('?,? €');
    expect(decWrong.container.textContent).not.toContain('0,70 €');
    cleanup();

    const decRight = render(
      React.createElement(ViceMissionScene, {
        question: decQ,
        stepId: 'vc-dec-1',
        isSolved: true,
        isCorrect: true,
      })
    );
    expect(decRight.container.textContent).toContain('LOCKED IN ✓');
    expect(decRight.container.textContent).toContain('0,70 €');
    cleanup();

    const addQ = {
      id: 'spoiler-add',
      stepId: 'py-02',
      prompt: '24 + 15 = ?',
      inputMode: 'number' as const,
      correctAnswer: '39',
      hint: 'Erst die Zehner, dann die Einer.',
    };
    const addWrong = render(
      React.createElement(ViceMissionScene, {
        question: addQ,
        stepId: 'py-02',
        isSolved: true,
        isCorrect: false,
      })
    );
    expect(addWrong.container.textContent).toContain('RECALIBRATED');
    expect(addWrong.container.textContent).toContain('TRESOR: ?');
    expect(addWrong.container.textContent).not.toContain('$39');
    cleanup();

    const addRight = render(
      React.createElement(ViceMissionScene, {
        question: addQ,
        stepId: 'py-02',
        isSolved: true,
        isCorrect: true,
      })
    );
    expect(addRight.container.textContent).toContain('LOCKED IN ✓');
    expect(addRight.container.textContent).toContain('$39');
    cleanup();

    // 2. HeistRunArena: wrong numeric answer hides solution text and scene value
    const arenaNum = render(
      React.createElement(HeistRunArena, {
        mode: 'mission',
        stepId: 'vc-dec-1',
        districtId: 'vc_komma_neg',
        tier: 1,
        studentName: 'Max',
        questions: [decQ],
        calmFx: true,
        onCompleteMission: vi.fn(),
        onCompleteBoss: vi.fn(),
        onBreakdownCracked: vi.fn(() => 1),
        onBackToBoard: vi.fn(),
        onRetry: vi.fn(),
        onContinueNext: vi.fn(),
      })
    );
    fireEvent.change(arenaNum.getByRole('textbox'), { target: { value: '0,9' } });
    fireEvent.click(arenaNum.getByRole('button', { name: /Check/i }));
    const feedbackText = arenaNum.getByTestId('run-question-feedback').textContent ?? '';
    expect(feedbackText).not.toContain('Richtige Lösung');
    expect(feedbackText).not.toContain('0,7');
    expect(arenaNum.getByTestId('vice-scene-vc-dec-1').textContent).not.toContain('0,70 €');
    cleanup();

    // 3. HeistRunArena: wrong choice answer does not highlight unchosen correct button green (#00E676)
    const choiceQ = {
      id: 'spoiler-choice',
      stepId: 'py-01',
      prompt: 'Welche Zahl ist am größten: 3, 8 oder 5?',
      inputMode: 'choice' as const,
      options: ['3', '8', '5'],
      correctAnswer: '8',
      hint: 'Vergleiche zuerst die vorderste Stelle.',
    };
    const arenaChoice = render(
      React.createElement(HeistRunArena, {
        mode: 'mission',
        stepId: 'py-01',
        districtId: 'py_grundlagen',
        tier: 1,
        studentName: 'Max',
        questions: [choiceQ],
        calmFx: true,
        onCompleteMission: vi.fn(),
        onCompleteBoss: vi.fn(),
        onBreakdownCracked: vi.fn(() => 1),
        onBackToBoard: vi.fn(),
        onRetry: vi.fn(),
        onContinueNext: vi.fn(),
      })
    );
    fireEvent.click(arenaChoice.getByRole('button', { name: /^1\s*3$/ }));
    const correctBtn = arenaChoice.getByRole('button', { name: /^2\s*8$/ });
    expect(correctBtn.getAttribute('style') ?? '').not.toMatch(/#00e676|rgb\(0,\s*230,\s*118\)/i);
    cleanup();

    // 4. All buildTaskBreakdown hints across 32 missions x 4 tiers never use fallback spoiler text
    for (const sId of ALL_VICE_STEP_IDS) {
      for (const tier of [1, 2, 3, 4] as const) {
        for (const q of generateTieredMissionQuestions(sId, tier, 0, 4)) {
          const bd = buildTaskBreakdown(q, sId);
          for (const st of bd.steps) {
            expect(st.hint).not.toContain('Die richtige Lösung lautet');
          }
        }
      }
    }

    // Specific key breakdown cases do not leak the target step answer in hints or labels
    const antiSpoilerCases: Array<{ stepId: string; prompt: string; correctAnswer: string; forbiddenInStepHintOrLabel: Array<RegExp> }> = [
      {
        stepId: 'vc-dec-1',
        prompt: '0,2 + 0,5 = ?',
        correctAnswer: '0,7',
        forbiddenInStepHintOrLabel: [/=\s*7\b/, /→\s*0,7\b/],
      },
      {
        stepId: 'vc-dec-2',
        prompt: '0,8 − 0,3 = ?',
        correctAnswer: '0,5',
        forbiddenInStepHintOrLabel: [/=\s*5\b/, /→\s*0,5\b/],
      },
      {
        stepId: 'vc-neg-1',
        prompt: '-5 + (-5) = ?',
        correctAnswer: '-10',
        forbiddenInStepHintOrLabel: [/→\s*-10\b/],
      },
      {
        stepId: 'py-03',
        prompt: '64 − 28 = ?',
        correctAnswer: '36',
        forbiddenInStepHintOrLabel: [/\(40\)/, /\b36\b/],
      },
      {
        stepId: 'py-02',
        prompt: '36 + 27 = ?',
        correctAnswer: '63',
        forbiddenInStepHintOrLabel: [/\(60\)/, /\b63\b/],
      },
      {
        stepId: 'py-14',
        prompt: 'a² + 16 = 25   →   a = ?',
        correctAnswer: '3',
        forbiddenInStepHintOrLabel: [/3\s*·\s*3\s*=\s*9/],
      },
    ];
    for (const sc of antiSpoilerCases) {
      const bd = buildTaskBreakdown(
        {
          id: `as-${sc.stepId}`,
          stepId: sc.stepId,
          prompt: sc.prompt,
          inputMode: 'number',
          correctAnswer: sc.correctAnswer,
          hint: 'Schritt für Schritt.',
        },
        sc.stepId
      );
      for (const st of bd.steps) {
        const text = `${st.label} ${st.hint}`;
        for (const pat of sc.forbiddenInStepHintOrLabel) {
          expect(text).not.toMatch(pat);
        }
      }
    }
  });

  it('fades countable/readable diagrams to abstract schematics on Tier 2+ while preserving Tier 1 scaffolding', () => {
    // 1. py-11 (sqrt 25)
    const sqrtQ = {
      id: 'vis-py-11',
      stepId: 'py-11',
      prompt: 'Ein Quadrat hat 25 Kästchen. Wie lang ist eine Seite (√25)?',
      inputMode: 'number' as const,
      correctAnswer: '5',
      hint: 'Welche Zahl mal sich selbst ergibt 25?',
      visualAid: { type: 'square_grid' as const, side: 5, ask: 'side' as const },
    };
    const t1Sqrt = render(
      React.createElement(ViceMissionScene, { question: sqrtQ, stepId: 'py-11', tier: 1 })
    );
    expect(t1Sqrt.getByTestId('square-grid-cells').children.length).toBe(25);
    expect(t1Sqrt.container.innerHTML).not.toContain('Seitenlänge 5');
    expect(t1Sqrt.container.innerHTML).toContain('Fläche 25');
    cleanup();

    const t2SqrtUnsolved = render(
      React.createElement(ViceMissionScene, { question: sqrtQ, stepId: 'py-11', tier: 2, isSolved: false, isCorrect: false })
    );
    expect(t2SqrtUnsolved.getByTestId('square-grid-abstract')).toBeTruthy();
    expect(t2SqrtUnsolved.queryByTestId('square-grid-cells')).toBeNull();
    expect(t2SqrtUnsolved.container.textContent).toContain('25');
    expect(t2SqrtUnsolved.container.textContent).toContain('?');
    cleanup();

    const t2SqrtWrong = render(
      React.createElement(ViceMissionScene, { question: sqrtQ, stepId: 'py-11', tier: 2, isSolved: true, isCorrect: false })
    );
    expect(t2SqrtWrong.getByTestId('square-grid-abstract')).toBeTruthy();
    expect(t2SqrtWrong.queryByTestId('square-grid-cells')).toBeNull();
    cleanup();

    const t2SqrtRight = render(
      React.createElement(ViceMissionScene, { question: sqrtQ, stepId: 'py-11', tier: 2, isSolved: true, isCorrect: true })
    );
    expect(t2SqrtRight.getByTestId('square-grid-cells').children.length).toBe(25);
    cleanup();

    // 2. py-06 (4²)
    const sqQ = {
      id: 'vis-py-06',
      stepId: 'py-06',
      prompt: 'Wie viele Kästchen hat dieses Quadrat (4²)?',
      inputMode: 'number' as const,
      correctAnswer: '16',
      hint: '4 · 4',
      visualAid: { type: 'square_grid' as const, side: 4, ask: 'area' as const },
    };
    const t1Sq = render(
      React.createElement(ViceMissionScene, { question: sqQ, stepId: 'py-06', tier: 1 })
    );
    expect(t1Sq.getByTestId('square-grid-cells')).toBeTruthy();
    cleanup();

    const t2Sq = render(
      React.createElement(ViceMissionScene, { question: sqQ, stepId: 'py-06', tier: 2 })
    );
    expect(t2Sq.getByTestId('square-grid-abstract')).toBeTruthy();
    cleanup();

    // 3. py-04 (7 · 6 = ?)
    const multQ = {
      id: 'vis-py-04',
      stepId: 'py-04',
      prompt: '7 · 6 = ?',
      inputMode: 'number' as const,
      correctAnswer: '42',
      hint: 'Zerlegen.',
    };
    const t1Mult = render(
      React.createElement(ViceMissionScene, { question: multQ, stepId: 'py-04', tier: 1 })
    );
    expect(t1Mult.getByTestId('nitro-grid')).toBeTruthy();
    cleanup();

    const t2Mult = render(
      React.createElement(ViceMissionScene, { question: multQ, stepId: 'py-04', tier: 2 })
    );
    expect(t2Mult.getByTestId('nitro-schematic')).toBeTruthy();
    expect(t2Mult.queryByTestId('nitro-grid')).toBeNull();
    cleanup();

    // 4. py-01 (25, 42, 38) — Tier 2 unsolved gives uniform bar heights (56px)
    const cmpQ = {
      id: 'vis-py-01',
      stepId: 'py-01',
      prompt: 'Welche Zahl ist am größten: 25, 42 oder 38?',
      inputMode: 'choice' as const,
      options: ['25', '42', '38'],
      correctAnswer: '42',
      hint: 'Vergleiche die Zehner.',
    };
    const t2Cmp = render(
      React.createElement(ViceMissionScene, { question: cmpQ, stepId: 'py-01', tier: 2 })
    );
    const bars = Array.from(t2Cmp.container.querySelectorAll('div')).filter((el) =>
      el.getAttribute('style')?.includes('width: 44px')
    );
    expect(bars).toHaveLength(3);
    for (const bar of bars) {
      expect(bar.getAttribute('style')).toContain('height: 56px');
    }
    cleanup();

    // 5. py-15 (90°) — Tier 2 unsolved uses neutral abstract arc without dot giveaway
    const angQ = {
      id: 'vis-py-15',
      stepId: 'py-15',
      prompt: 'Ist das ein rechter Winkel (90°)?',
      inputMode: 'choice' as const,
      options: ['Ja, genau 90°', 'Nein, kein rechter Winkel'],
      correctAnswer: 'Ja, genau 90°',
      hint: 'Vergleiche mit einem Blatt Papier.',
      visualAid: { type: 'angle_check' as const, degrees: 90 },
    };
    const t2Ang = render(
      React.createElement(ViceMissionScene, { question: angQ, stepId: 'py-15', tier: 2 })
    );
    expect(t2Ang.getByTestId('angle-check-abstract')).toBeTruthy();
    expect(t2Ang.container.querySelectorAll('circle')).toHaveLength(1); // only vertex dot, no 90° dot
    cleanup();
  });
});

describe('Vice City: In-Game Gemini KI-Coach Client', () => {
  it('persists API key & model locally and sends valid multi-turn Gemini REST requests', async () => {
    saveGeminiApiKey('test-key-123');
    saveGeminiModel('gemini-2.0-flash');
    expect(getSavedGeminiApiKey()).toBe('test-key-123');
    expect(getSavedGeminiModel()).toBe('gemini-2.0-flash');

    let capturedUrl = '';
    let capturedBody = '';
    const mockFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedBody = String(init?.body ?? '');
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Hey Max! Was ist 40 minus 10?' }],
              },
            },
          ],
        }),
      } as Response;
    }) as typeof fetch;

    const res = await sendGeminiCoachTurn({
      apiKey: 'test-key-123',
      model: 'gemini-helium',
      systemInstruction: 'Du bist ein geduldiger Coach.',
      messages: [],
      fetchImpl: mockFetch,
    });

    expect(res.replyText).toContain('40 minus 10');
    expect(capturedUrl).toContain('gemini-helium:generateContent');
    expect(capturedBody).toContain('system_instruction');
    expect(capturedBody).toContain('maxOutputTokens');

    // Error handling: empty key & 403 rejected key
    await expect(
      sendGeminiCoachTurn({
        apiKey: '',
        systemInstruction: 'test',
        messages: [],
        fetchImpl: mockFetch,
      })
    ).rejects.toThrow('Kein Gemini API-Key');

    const mock403 = (async () => ({ ok: false, status: 403 }) as Response) as typeof fetch;
    await expect(
      sendGeminiCoachTurn({
        apiKey: 'bad-key',
        systemInstruction: 'test',
        messages: [],
        fetchImpl: mock403,
      })
    ).rejects.toThrow('abgelehnt');

    saveGeminiApiKey('');
  });
});

describe('Vice City: Update-safe Campaign Progression & Legacy Saves', () => {
  it('continues forward after the furthest cleared mission instead of resetting to newly inserted earlier steps', () => {
    const base = createInitialViceCityState('legacy-student', 'Max');
    const now = '2026-12-01T12:00:00.000Z';

    // Pre-update player cleared py-01..py-06, missing newly inserted vc-mix-1 and Coral Keys
    const clearedPreUpdate: ViceCityGameState['clearedMissions'] = {};
    for (const id of ['py-01', 'py-02', 'py-03', 'py-04', 'py-05', 'py-06']) {
      clearedPreUpdate[id] = {
        stepId: id,
        bestScore: 4,
        cleanSweepClaimed: true,
        attempts: 1,
        clearedAt: now,
      };
    }

    const legacyState: ViceCityGameState = {
      ...base,
      clearedMissions: clearedPreUpdate,
      missionTiers: {},
    };

    expect(getNextRecommendedStepId(legacyState)).toBe('py-07');

    // Player with py-01..py-04 cleared (missing vc-mix-1) advances to py-05
    const midOceanState: ViceCityGameState = {
      ...base,
      clearedMissions: {
        'py-01': clearedPreUpdate['py-01'],
        'py-02': clearedPreUpdate['py-02'],
        'py-03': clearedPreUpdate['py-03'],
        'py-04': clearedPreUpdate['py-04'],
      },
    };
    expect(getNextRecommendedStepId(midOceanState)).toBe('py-05');

    // Once the final mission py-26 is cleared, wraps around to earlier uncleared missions
    const finishedTailState: ViceCityGameState = {
      ...legacyState,
      clearedMissions: {
        ...clearedPreUpdate,
        'py-26': {
          stepId: 'py-26',
          bestScore: 4,
          cleanSweepClaimed: false,
          attempts: 1,
          clearedAt: now,
        },
      },
    };
    expect(getNextRecommendedStepId(finishedTailState)).toBe('vc-mix-1');
  });

  it('keeps conquered district bosses unlocked when new missions are added to that district', () => {
    const base = createInitialViceCityState('legacy-boss', 'Max');
    const now = '2026-12-01T12:00:00.000Z';

    const stateWithConqueredBoss: ViceCityGameState = {
      ...base,
      clearedMissions: {
        'py-01': { stepId: 'py-01', bestScore: 4, cleanSweepClaimed: true, attempts: 1, clearedAt: now },
        'py-02': { stepId: 'py-02', bestScore: 4, cleanSweepClaimed: true, attempts: 1, clearedAt: now },
        'py-03': { stepId: 'py-03', bestScore: 4, cleanSweepClaimed: true, attempts: 1, clearedAt: now },
        'py-04': { stepId: 'py-04', bestScore: 4, cleanSweepClaimed: true, attempts: 1, clearedAt: now },
        'py-05': { stepId: 'py-05', bestScore: 4, cleanSweepClaimed: true, attempts: 1, clearedAt: now },
      },
      clearedBosses: {
        py_grundlagen: {
          districtId: 'py_grundlagen',
          bestScore: 5,
          attempts: 1,
          clearedAt: now,
        },
      },
    };

    expect(isDistrictBossUnlocked(stateWithConqueredBoss, 'py_grundlagen')).toBe(true);
  });

  it('defaults legacy cleared missions without missionTiers entry to tier 2', () => {
    const base = createInitialViceCityState('legacy-tier', 'Max');
    const now = '2026-12-01T12:00:00.000Z';

    const legacyState: ViceCityGameState = {
      ...base,
      clearedMissions: {
        'py-01': { stepId: 'py-01', bestScore: 4, cleanSweepClaimed: true, fastTracked: false, attempts: 1, clearedAt: now },
        'py-02': { stepId: 'py-02', bestScore: 4, cleanSweepClaimed: false, fastTracked: true, attempts: 0, clearedAt: now },
      },
      missionTiers: {},
    };

    expect(getMissionTier(legacyState, 'py-01')).toBe(2);
    expect(getMissionTier(legacyState, 'py-02')).toBe(1);
    expect(getMissionTier(legacyState, 'py-03')).toBe(1);
  });

  it('recommends unlocked district bosses before moving to the next district', () => {
    const monday = new Date('2026-12-07T12:00:00.000Z');
    let state = createInitialViceCityState('boss-flow', 'Max');
    const firstDistrict = VICE_DISTRICTS[0];
    const secondDistrict = VICE_DISTRICTS[1];

    // Before all missions in the district are cleared, recommends the next mission
    expect(getNextPendingBossDistrictId(state)).toBeNull();
    expect(getNextRecommendedAction(state)).toEqual({
      kind: 'mission',
      stepId: firstDistrict.stepIds[0],
    });

    // Clear all missions in district 1 via normal runs
    for (const stepId of firstDistrict.stepIds) {
      state = evaluateMissionRun(state, stepId, 4, 4, 4, 120, monday).updatedState;
    }

    // Now the district boss should take priority over district 2's first mission
    expect(isDistrictBossUnlocked(state, firstDistrict.id)).toBe(true);
    expect(getNextPendingBossDistrictId(state)).toBe(firstDistrict.id);
    expect(getNextRecommendedAction(state)).toEqual({
      kind: 'boss',
      districtId: firstDistrict.id,
    });

    // After conquering the boss, district 2 requires the "Weißt du noch?" recap before missions open
    state = evaluateBossRun(state, firstDistrict.id, 6, BOSS_RUN_LENGTH, 240, 10, monday).updatedState;
    expect(getNextPendingBossDistrictId(state)).toBeNull();
    expect(getDistrictAccessStatus(state, secondDistrict.id)).toBe('recap_required');
    expect(getNextRecommendedAction(state)).toEqual({
      kind: 'recap',
      districtId: secondDistrict.id,
    });

    // After passing the recap (>= 2/3), progression advances to district 2's first mission
    state = evaluateDistrictRecap(state, secondDistrict.id, 2, RECAP_RUN_LENGTH, monday).updatedState;
    expect(getDistrictAccessStatus(state, secondDistrict.id)).toBe('open');
    expect(getNextRecommendedAction(state)).toEqual({
      kind: 'mission',
      stepId: secondDistrict.stepIds[0],
    });
  });

  it('does not force fast-tracked-only district bosses ahead of the current mission', () => {
    const monday = new Date('2026-12-07T12:00:00.000Z');
    const firstDistrict = VICE_DISTRICTS[0];
    const secondDistrict = VICE_DISTRICTS[1];
    let state = createInitialViceCityState('boss-fasttrack', 'Max');

    state = applyFastTrackCalibration(state, firstDistrict.stepIds, monday).updatedState;

    // Boss is unlocked manually, but should not interrupt the flow ahead of the next mission
    expect(isDistrictBossUnlocked(state, firstDistrict.id)).toBe(true);
    expect(getNextPendingBossDistrictId(state)).toBeNull();
    expect(getNextRecommendedAction(state)).toEqual({
      kind: 'mission',
      stepId: secondDistrict.stepIds[0],
    });
  });

  it('tracks district earnings and computes boss wager bounds (10%-50%) capped by vault', () => {
    const monday = new Date('2026-12-07T12:00:00.000Z');
    let state = createInitialViceCityState('boss-wager-bounds', 'Max');
    const firstDistrict = VICE_DISTRICTS[0];

    for (const stepId of firstDistrict.stepIds) {
      state = evaluateMissionRun(state, stepId, 4, 4, 4, 180, monday).updatedState;
    }

    const districtEarned = getDistrictEarnedMinutes(state, firstDistrict.id);
    expect(districtEarned).toBeGreaterThan(0);
    expect(state.districtEarnedMinutes[firstDistrict.id]).toBe(districtEarned);

    const bounds = getBossWagerBounds(state, firstDistrict.id);
    expect(bounds.districtEarnedMinutes).toBe(districtEarned);
    expect(bounds.maxWager).toBe(Math.floor(districtEarned * 0.5));
    expect(bounds.minWager).toBe(Math.ceil(districtEarned * 0.1));

    // If vault < 50% of district earnings, maxWager clamps to vault
    const tightState: ViceCityGameState = { ...state, vaultMinutes: 8 };
    const tightBounds = getBossWagerBounds(tightState, firstDistrict.id);
    expect(tightBounds.availableVaultMinutes).toBe(8);
    expect(tightBounds.maxWager).toBe(8);

    // Zero-vault fallback prevents soft-lock
    const emptyState: ViceCityGameState = { ...state, vaultMinutes: 0 };
    const emptyBounds = getBossWagerBounds(emptyState, firstDistrict.id);
    expect(emptyBounds.minWager).toBe(0);
    expect(emptyBounds.maxWager).toBe(0);
  });

  it('earns boss equipment via Heist-Prep challenges at 0 Min cost and consumes it on boss start', () => {
    const monday = new Date('2026-12-07T12:00:00.000Z');
    const district = VICE_DISTRICTS[0];
    let state: ViceCityGameState = {
      ...createInitialViceCityState('boss-prep-earn', 'Max'),
      vaultMinutes: 50,
      districtEarnedMinutes: { [district.id]: 60 },
    };

    expect(BOSS_EQUIPMENT_CATALOG.map((item) => [item.id, item.prepPassThreshold, item.prepQuestionCount])).toEqual([
      ['crew_hint', 2, 2],
      ['one_time_calculator', 3, 3],
      ['error_shield', 3, 4],
    ]);

    for (const item of BOSS_EQUIPMENT_CATALOG) {
      const qs = generateEquipmentPrepQuestions(district.id, item.id, 1);
      expect(qs).toHaveLength(item.prepQuestionCount);
      qs.forEach((q) => {
        expect(q.prompt.length).toBeGreaterThan(0);
        expect(q.correctAnswer.length).toBeGreaterThan(0);
      });
    }

    // Granting earned equipment never costs vault minutes and persists per district
    state = grantPreparedBossEquipment(state, district.id, 'one_time_calculator', monday);
    state = grantPreparedBossEquipment(state, district.id, 'crew_hint', monday);
    expect(state.vaultMinutes).toBe(50);
    expect(getPreparedBossEquipment(state, district.id)).toEqual(['crew_hint', 'one_time_calculator']);
    expect(getPreparedBossEquipment(state, VICE_DISTRICTS[1].id)).toEqual([]);

    // Committing boss entry deducts ONLY wager and consumes earned equipment for that run
    const committed = commitBossEntry(state, district.id, 20, monday);
    expect(committed.wagerMinutes).toBe(20);
    expect(committed.purchasedEquipment).toEqual(['crew_hint', 'one_time_calculator']);
    expect(committed.updatedState.vaultMinutes).toBe(30); // 50 - 20 (0 Min equipment cost)
    expect(committed.updatedState.transactions.some((t) => t.type === 'boss_wager')).toBe(true);
    expect(committed.updatedState.transactions.some((t) => t.type === 'boss_equipment')).toBe(false);
    expect(getPreparedBossEquipment(committed.updatedState, district.id)).toEqual([]);

    expect(BOSS_RUN_LENGTH).toBe(6);

    // 0/6 -> -100%
    const zero = evaluateBossRun(committed.updatedState, district.id, 0, 6, 180, 20, monday);
    expect(zero.passed).toBe(false);
    expect(zero.returnedMinutes).toBe(0);
    expect(zero.netMinutesDelta).toBe(-20);
    expect(zero.lostMinutes).toBe(20);
    expect(zero.maxRecoverableMinutes).toBe(10);
    expect(zero.updatedState.vaultMinutes).toBe(30);

    // 3/6 -> break-even (±0%)
    const half = evaluateBossRun(committed.updatedState, district.id, 3, 6, 180, 20, monday);
    expect(half.passed).toBe(false);
    expect(half.returnedMinutes).toBe(20);
    expect(half.netMinutesDelta).toBe(0);
    expect(half.lostMinutes).toBe(0);
    expect(half.maxRecoverableMinutes).toBe(0);
    expect(half.updatedState.vaultMinutes).toBe(50);

    // 4/6 -> conquers district + positive return
    const four = evaluateBossRun(committed.updatedState, district.id, 4, 6, 180, 20, monday);
    expect(four.passed).toBe(true);
    expect(four.returnedMinutes).toBe(Math.round((20 * 2 * 4) / 6)); // 27
    expect(four.netMinutesDelta).toBe(7);
    expect(four.updatedState.clearedBosses[district.id]).toBeTruthy();

    // 6/6 -> doubled (+100%)
    const perfect = evaluateBossRun(committed.updatedState, district.id, 6, 6, 180, 20, monday);
    expect(perfect.passed).toBe(true);
    expect(perfect.returnedMinutes).toBe(40);
    expect(perfect.netMinutesDelta).toBe(20);
    expect(perfect.updatedState.vaultMinutes).toBe(70); // 30 + 40
  });

  it('caps boss loss recovery in Safe-Cracker at exactly 50% of lost minutes', () => {
    const monday = new Date('2026-12-07T12:00:00.000Z');
    const district = VICE_DISTRICTS[0];
    const shares = distributeRecoveryShares(10, 6);
    expect(shares).toHaveLength(6);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(10);

    expect(distributeRecoveryShares(0, 3)).toEqual([0, 0, 0]);
    expect(distributeRecoveryShares(5, 0)).toEqual([]);

    const state: ViceCityGameState = {
      ...createInitialViceCityState('boss-recovery', 'Max'),
      vaultMinutes: 25,
    };
    const recovered = awardBossRecoveryMinutes(state, district.id, 2, monday);
    expect(recovered.earnedMinutes).toBe(2);
    expect(recovered.updatedState.vaultMinutes).toBe(27);
    expect(recovered.updatedState.transactions[0]?.type).toBe('boss_recovery');
  });
});

describe('Vice City: Sequential District Locking & „Weißt du noch?“ Recap Gate', () => {
  const monday = new Date('2026-12-07T12:00:00.000Z');

  it('locks Districts 2-8 until previous boss is cleared, preserves legacy saves, and supports Coach Override', () => {
    let state = createInitialViceCityState('lock-test', 'Max');
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[0].id)).toBe('open');
    for (const d of VICE_DISTRICTS.slice(1)) {
      expect(getDistrictAccessStatus(state, d.id)).toBe('locked');
    }

    // Clearing all missions in District 1 without beating Boss 1 keeps District 2 locked
    for (const stepId of VICE_DISTRICTS[0].stepIds) {
      state = evaluateMissionRun(state, stepId, 4, 4, 4, 120, monday).updatedState;
    }
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[1].id)).toBe('locked');

    // Conquering Boss 1 moves District 2 to recap_required while District 3 stays locked
    state = evaluateBossRun(state, VICE_DISTRICTS[0].id, 6, BOSS_RUN_LENGTH, 180, 10, monday).updatedState;
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[1].id)).toBe('recap_required');
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[2].id)).toBe('locked');

    // Coach override opens and re-locks a district
    state = coachToggleDistrictUnlocked(state, VICE_DISTRICTS[2].id, monday);
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[2].id)).toBe('open');
    state = coachToggleDistrictUnlocked(state, VICE_DISTRICTS[2].id, monday);
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[2].id)).toBe('locked');

    // District 1 cannot be locked by Coach override
    state = coachToggleDistrictUnlocked(state, VICE_DISTRICTS[0].id, monday);
    expect(getDistrictAccessStatus(state, VICE_DISTRICTS[0].id)).toBe('open');

    // Legacy save with any cleared mission in District 3 preserves access to Districts 1-3
    const base = createInitialViceCityState('legacy-unlock', 'Max');
    const legacyStep = VICE_DISTRICTS[2].stepIds[0];
    const legacyState: ViceCityGameState = {
      ...base,
      clearedMissions: {
        [legacyStep]: {
          stepId: legacyStep,
          bestScore: 4,
          cleanSweepClaimed: false,
          attempts: 1,
          clearedAt: monday.toISOString(),
        },
      },
    };
    expect(getDistrictAccessStatus(legacyState, VICE_DISTRICTS[0].id)).toBe('open');
    expect(getDistrictAccessStatus(legacyState, VICE_DISTRICTS[1].id)).toBe('open');
    expect(getDistrictAccessStatus(legacyState, VICE_DISTRICTS[2].id)).toBe('open');
    expect(getDistrictAccessStatus(legacyState, VICE_DISTRICTS[3].id)).toBe('locked');
  });

  it('generates 3 distinct Tier-2 recap questions from the previous district with unique IDs', () => {
    for (const district of VICE_DISTRICTS.slice(1)) {
      const prev = getPreviousDistrict(district.id)!;
      const qs = generateDistrictRecapQuestions(district.id, 0);
      expect(qs).toHaveLength(RECAP_RUN_LENGTH);
      const ids = qs.map((q) => q.id);
      expect(new Set(ids).size).toBe(RECAP_RUN_LENGTH);
      for (const q of qs) {
        expect(prev.stepIds).toContain(q.stepId);
        expect(q.prompt.length).toBeGreaterThan(0);
        expect(q.correctAnswer.length).toBeGreaterThan(0);
      }
    }
  });

  it('evaluates recap anti-farming: fail gives 0 Min, first pass unlocks + 2 Min, replay gives 0 Min', () => {
    const firstDistrict = VICE_DISTRICTS[0];
    const secondDistrict = VICE_DISTRICTS[1];
    let state = createInitialViceCityState('recap-eval', 'Max');
    state = evaluateBossRun(state, firstDistrict.id, 6, BOSS_RUN_LENGTH, 180, 0, monday).updatedState;
    const vaultBefore = state.vaultMinutes;

    // Fail (1/3) -> 0 Min, district remains recap_required
    const failRes = evaluateDistrictRecap(state, secondDistrict.id, 1, RECAP_RUN_LENGTH, monday);
    expect(failRes.passed).toBe(false);
    expect(failRes.isFirstClear).toBe(false);
    expect(failRes.earnedMinutes).toBe(0);
    expect(failRes.respectEarned).toBe(10);
    expect(failRes.updatedState.vaultMinutes).toBe(vaultBefore);
    expect(getDistrictAccessStatus(failRes.updatedState, secondDistrict.id)).toBe('recap_required');

    // First pass (2/3) -> unlocks District 2, awards one-time +2 Min + Respect XP
    const passRes = evaluateDistrictRecap(failRes.updatedState, secondDistrict.id, 2, RECAP_RUN_LENGTH, monday);
    expect(passRes.passed).toBe(true);
    expect(passRes.isFirstClear).toBe(true);
    expect(passRes.earnedMinutes).toBe(RECAP_BONUS_MINUTES);
    expect(passRes.respectEarned).toBe(90);
    expect(passRes.updatedState.vaultMinutes).toBe(vaultBefore + RECAP_BONUS_MINUTES);
    expect(passRes.updatedState.transactions[0]?.type).toBe('district_recap');
    expect(getDistrictAccessStatus(passRes.updatedState, secondDistrict.id)).toBe('open');

    // Replay pass (3/3) -> 0 Min bonus (no farming)
    const replayRes = evaluateDistrictRecap(passRes.updatedState, secondDistrict.id, 3, RECAP_RUN_LENGTH, monday);
    expect(replayRes.passed).toBe(true);
    expect(replayRes.isFirstClear).toBe(false);
    expect(replayRes.earnedMinutes).toBe(0);
    expect(replayRes.updatedState.vaultMinutes).toBe(passRes.updatedState.vaultMinutes);
    expect(replayRes.updatedState.completedDistrictRecaps?.[secondDistrict.id]?.bestScore).toBe(3);
  });

  it('renders lock banner on locked districts and Recap Gate banner after clearing previous boss', () => {
    const onSelectDistrict = vi.fn();
    const onStartMission = vi.fn();
    const onStartBoss = vi.fn();
    const onStartRecap = vi.fn();

    let state = createInitialViceCityState('board-lock-ui', 'Max');
    const secondDistrict = VICE_DISTRICTS[1];

    const lockedView = render(
      React.createElement(DistrictMissionBoard, {
        gameState: state,
        selectedDistrictId: secondDistrict.id,
        onSelectDistrict,
        onStartMission,
        onStartBoss,
        onStartRecap,
      })
    );
    expect(lockedView.getByTestId('district-locked-banner')).toBeTruthy();
    const disabledLockedBtns = lockedView
      .getAllByRole('button', { name: /Gesperrt/i })
      .filter((btn) => (btn as HTMLButtonElement).disabled);
    expect(disabledLockedBtns).toHaveLength(secondDistrict.stepIds.length + 1); // missions + boss
    expect(lockedView.getByTestId('start-next-mission-btn')).toBeTruthy(); // Hero stays on open District 1
    cleanup();

    // After clearing District 1 missions and conquering Boss 1, Recap Hero & Recap Gate banner appear
    for (const stepId of VICE_DISTRICTS[0].stepIds) {
      state = evaluateMissionRun(state, stepId, 4, 4, 4, 120, monday).updatedState;
    }
    state = evaluateBossRun(state, VICE_DISTRICTS[0].id, 6, BOSS_RUN_LENGTH, 180, 0, monday).updatedState;
    const recapView = render(
      React.createElement(DistrictMissionBoard, {
        gameState: state,
        selectedDistrictId: secondDistrict.id,
        onSelectDistrict,
        onStartMission,
        onStartBoss,
        onStartRecap,
      })
    );
    expect(recapView.getByTestId('start-next-recap-btn')).toBeTruthy();
    expect(recapView.getByTestId('district-recap-banner')).toBeTruthy();
    fireEvent.click(recapView.getByTestId('district-start-recap-btn'));
    expect(onStartRecap).toHaveBeenCalledWith(secondDistrict.id);
    cleanup();
  });

  it('DistrictRecapArena enforces Tier-2 abstract scenes, zero spoilers on wrong answers, and pass unlock', () => {
    const questions = [
      {
        id: 'recap-q1',
        stepId: 'py-01',
        prompt: 'Welche Zahl ist am größten: 25, 42 oder 38?',
        inputMode: 'choice' as const,
        options: ['25', '42', '38'],
        correctAnswer: '42',
        hint: 'Vergleiche zuerst die Zehner.',
      },
      {
        id: 'recap-q2',
        stepId: 'py-02',
        prompt: '24 + 15 = ?',
        inputMode: 'number' as const,
        correctAnswer: '39',
        hint: 'Erst die Zehner, dann die Einer.',
      },
      {
        id: 'recap-q3',
        stepId: 'py-03',
        prompt: '48 − 13 = ?',
        inputMode: 'number' as const,
        correctAnswer: '35',
        hint: 'Ziehe Zehner und Einer getrennt ab.',
      },
    ];

    let state = createInitialViceCityState('recap-arena-ui', 'Max');
    state = evaluateBossRun(state, VICE_DISTRICTS[0].id, 6, BOSS_RUN_LENGTH, 180, 0, monday).updatedState;
    const onEnterDistrict = vi.fn();
    const onRetryRecap = vi.fn();
    const onBackToBoard = vi.fn();
    const onCompleteRecap = vi.fn((dId, c, t) => evaluateDistrictRecap(state, dId, c, t, monday));

    const view = render(
      React.createElement(DistrictRecapArena, {
        targetDistrictId: VICE_DISTRICTS[1].id,
        questions,
        studentName: 'Max',
        calmFx: true,
        onCompleteRecap,
        onEnterDistrict,
        onRetryRecap,
        onBackToBoard,
      })
    );

    // Q1 (choice): Tier-2 py-01 bars are uniform height (56px, abstractMode)
    const bars = Array.from(view.container.querySelectorAll('div')).filter((el) =>
      el.getAttribute('style')?.includes('width: 44px')
    );
    expect(bars).toHaveLength(3);
    for (const bar of bars) {
      expect(bar.getAttribute('style')).toContain('height: 56px');
    }

    // Wrong choice does not reveal answer or highlight correct option green
    fireEvent.click(view.getByRole('button', { name: /^1\s*25$/ }));
    const fb = view.getByTestId('recap-question-feedback').textContent ?? '';
    expect(fb).not.toContain('42');
    expect(fb).not.toContain('Richtige Lösung');
    const unchosenCorrect = view.getByRole('button', { name: /^2\s*42$/ });
    expect(unchosenCorrect.getAttribute('style') ?? '').not.toMatch(/#00e676|rgb\(0,\s*230,\s*118\)/i);

    fireEvent.click(view.getByRole('button', { name: /Nächste/i }));

    // Q2: wrong numeric answer also hides solution
    fireEvent.change(view.getByRole('textbox'), { target: { value: '99' } });
    fireEvent.click(view.getByRole('button', { name: /Check/i }));
    const fb2 = view.getByTestId('recap-question-feedback').textContent ?? '';
    expect(fb2).not.toContain('39');
    expect(fb2).not.toContain('Richtige Lösung');
    expect(view.getByTestId('vice-scene-py-02').textContent).not.toContain('$39');

    fireEvent.click(view.getByRole('button', { name: /Nächste/i }));

    // Q3: correct -> finishes with 1/3 (fail), 0 Min bonus, practice-only breakdown
    fireEvent.change(view.getByRole('textbox'), { target: { value: '35' } });
    fireEvent.click(view.getByRole('button', { name: /Check/i }));
    fireEvent.click(view.getByRole('button', { name: /Auswertung/i }));

    expect(view.getByTestId('district-recap-result')).toBeTruthy();
    expect(onCompleteRecap).toHaveBeenCalledWith(VICE_DISTRICTS[1].id, 1, 3);
    expect(view.getByTestId('district-recap-result').textContent).toContain('NOCH NICHT FREI');
    expect(view.getByTestId('district-recap-result').textContent).toContain('0 Min');
    fireEvent.click(view.getByTestId('recap-retry-btn'));
    expect(onRetryRecap).toHaveBeenCalledWith(VICE_DISTRICTS[1].id);
    cleanup();
  });
});
