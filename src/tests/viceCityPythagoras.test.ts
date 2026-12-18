import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { PYTHAGORAS_STAGES, PYTHAGORAS_STEPS } from '../microsteps/pythagorasCurriculum';
import { ViceMissionScene } from '../components/pythagoras/ViceMissionScene';
import { isMicroAnswerCorrect } from '../microsteps/engine';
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
  BOSS_RUN_LENGTH,
  clampQuestionSeconds,
  coachAdjustVault,
  coachToggleMissionCleared,
  evaluateBossRun,
  evaluateMissionRun,
  generateDistrictBossQuestions,
  generateMissionRunQuestions,
  getCampaignStats,
  getNextRecommendedStepId,
  getWeeklyCurveMultiplier,
  getWeeklyEarnedMinutes,
  isDistrictBossUnlocked,
  MISSION_RUN_LENGTH,
  redeemVaultMinutes,
} from '../pythagoras/viceCityEngine';
import {
  createInitialViceCityState,
  loadViceCityState,
  resetViceCityState,
  saveViceCityState,
} from '../pythagoras/viceCityStorage';

describe('Vice City: Pythagoras Data & Mapping', () => {
  it('maps all 7 Pythagoras stages and all 26 atomic steps cleanly', () => {
    expect(VICE_DISTRICTS).toHaveLength(PYTHAGORAS_STAGES.length);

    const mappedIds = VICE_DISTRICTS.flatMap((d) => d.stepIds);
    expect(mappedIds).toHaveLength(PYTHAGORAS_STEPS.length);

    for (const step of PYTHAGORAS_STEPS) {
      expect(mappedIds).toContain(step.id);
      expect(VICE_MISSIONS[step.id]).toBeDefined();
      const meta = getViceMissionMeta(step.id);
      expect(meta.codename.length).toBeGreaterThan(2);
      expect(meta.heistContext.length).toBeGreaterThan(10);
      expect(meta.proTip.length).toBeGreaterThan(10);
      expect(getDistrictForStep(step.id).id).toBe(step.stageId);
    }
  });

  it('generates 4 valid questions per mission and 5 mixed questions per district boss', () => {
    for (const step of PYTHAGORAS_STEPS) {
      const qs = generateMissionRunQuestions(step.id, 0);
      expect(qs).toHaveLength(MISSION_RUN_LENGTH);
      qs.forEach((q) => {
        expect(q.stepId).toBe(step.id);
        expect(isMicroAnswerCorrect(q, q.correctAnswer)).toBe(true);
      });
    }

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

describe('Vice City: Effort-Based Diminishing GTA 6 Economy', () => {
  let baseState = createInitialViceCityState('student_vc_1', 'Max');
  const monday = new Date('2026-11-23T15:00:00.000Z');

  beforeEach(() => {
    baseState = createInitialViceCityState('student_vc_1', 'Max');
  });

  it('awards front-loaded first-clear minutes + clean sweep bonus', () => {
    // 4/4 clean sweep on py-01 (Ocean Beach base = 12 Min) + 2 Min clean sweep
    const res = evaluateMissionRun(baseState, 'py-01', 4, 4, 4, 180, monday);
    expect(res.passed).toBe(true);
    expect(res.isFirstClear).toBe(true);
    expect(res.isCleanSweep).toBe(true);
    expect(res.earnedMinutes).toBe(12);
    expect(res.cleanSweepMinutes).toBe(2);
    expect(res.totalLootMinutes).toBe(14);
    expect(res.updatedState.vaultMinutes).toBe(14);
    expect(res.updatedState.respectXp).toBeGreaterThan(0);
  });

  it('rewards honest effort on failed runs and replays without making replays more lucrative than new missions', () => {
    // Failed run (2/4) taking 4 minutes of honest effort -> Effort Loot (4 Min, never 0!)
    const failed = evaluateMissionRun(baseState, 'py-01', 2, 4, 1, 240, monday);
    expect(failed.passed).toBe(false);
    expect(failed.earnedMinutes).toBe(4);
    expect(failed.updatedState.vaultMinutes).toBe(4);

    // First clear of py-01 (12 Min)
    const cleared = evaluateMissionRun(failed.updatedState, 'py-01', 3, 4, 2, 180, monday);
    expect(cleared.passed).toBe(true);
    expect(cleared.isFirstClear).toBe(true);
    expect(cleared.earnedMinutes).toBe(12);

    // Replay of py-01 (3/4, 2 min effort) -> Replay bonus (3..6 Min), clearly smaller than new mission (12 Min)
    const replay = evaluateMissionRun(cleared.updatedState, 'py-01', 3, 4, 2, 120, monday);
    expect(replay.passed).toBe(true);
    expect(replay.isFirstClear).toBe(false);
    expect(replay.earnedMinutes).toBeGreaterThanOrEqual(3);
    expect(replay.earnedMinutes).toBeLessThan(cleared.earnedMinutes);
  });

  it('flattens the weekly curve gently after 60 and 110 weekly earned minutes while staying >= 1 Min', () => {
    expect(getWeeklyCurveMultiplier(0)).toBe(1.0);
    expect(getWeeklyCurveMultiplier(59)).toBe(1.0);
    expect(getWeeklyCurveMultiplier(60)).toBe(0.65);
    expect(getWeeklyCurveMultiplier(109)).toBe(0.65);
    expect(getWeeklyCurveMultiplier(110)).toBe(0.35);

    expect(applyWeeklyCurve(12, 20)).toBe(12);
    expect(applyWeeklyCurve(12, 75)).toBe(8);
    expect(applyWeeklyCurve(12, 130)).toBe(4);
    expect(applyWeeklyCurve(1, 200)).toBe(1);

    // Simulate a big week with 6 missions + 1 boss + fast-track
    let state = baseState;
    for (const id of ['py-01', 'py-02', 'py-03', 'py-04', 'py-05']) {
      state = evaluateMissionRun(state, id, 4, 4, 4, 180, monday).updatedState;
    }
    const weeklyAfter5 = getWeeklyEarnedMinutes(state, monday);
    expect(weeklyAfter5).toBeGreaterThanOrEqual(60);
    expect(weeklyAfter5).toBeLessThan(120);

    // Boss unlocked only after all 5 missions in Ocean Beach are cleared
    expect(isDistrictBossUnlocked(state, 'py_grundlagen')).toBe(true);
    const bossRes = evaluateBossRun(state, 'py_grundlagen', 5, 5, 240, monday);
    expect(bossRes.passed).toBe(true);
    expect(bossRes.isFirstClear).toBe(true);
    // Curve applies (0.65 of 15 = 10)
    expect(bossRes.earnedMinutes).toBe(10);
  });

  it('clamps active question seconds safely and handles Fast-Track Calibration without vault inflation', () => {
    expect(clampQuestionSeconds(0)).toBe(5);
    expect(clampQuestionSeconds(300)).toBe(90);

    const { updatedState, bonusMinutes } = applyFastTrackCalibration(
      baseState,
      ['py-01', 'py-02', 'py-03', 'py-04', 'py-05'],
      monday
    );
    expect(bonusMinutes).toBe(10);
    expect(updatedState.vaultMinutes).toBe(10);
    expect(getNextRecommendedStepId(updatedState)).toBe('py-06');

    // Second calibration does not pay the one-time bonus again
    const second = applyFastTrackCalibration(updatedState, ['py-06'], monday);
    expect(second.bonusMinutes).toBe(0);
  });

  it('supports Coach vault redemption (never negative), manual adjustment, and mission override', () => {
    let state = evaluateMissionRun(baseState, 'py-01', 4, 4, 4, 180, monday).updatedState;
    expect(state.vaultMinutes).toBe(14);

    state = redeemVaultMinutes(state, 10, 'GTA 6 Session', monday);
    expect(state.vaultMinutes).toBe(4);
    expect(state.totalRedeemedMinutes).toBe(10);

    // Redeeming more than available clamps at 0
    state = redeemVaultMinutes(state, 50, 'Rest', monday);
    expect(state.vaultMinutes).toBe(0);
    expect(state.totalRedeemedMinutes).toBe(14);

    state = coachAdjustVault(state, 15, 'Bonus', monday);
    expect(state.vaultMinutes).toBe(15);

    state = coachToggleMissionCleared(state, 'py-02', monday);
    expect(state.clearedMissions['py-02']).toBeDefined();
    state = coachToggleMissionCleared(state, 'py-02', monday);
    expect(state.clearedMissions['py-02']).toBeUndefined();

    const stats = getCampaignStats(state);
    expect(stats.totalMissionsCount).toBe(26);
    expect(stats.totalBossesCount).toBe(7);
    expect(getRespectRank(state.respectXp).id).toBe('rookie');
  });
});

describe('Vice City: Storage & Calm-FX Persistence', () => {
  it('persists vault, cleared missions, and calmFx preference per student', () => {
    const fresh = resetViceCityState('vc_persist_1', 'Lena', true);
    expect(fresh.calmFx).toBe(true);

    const afterRun = evaluateMissionRun(fresh, 'py-01', 3, 4, 2, 120).updatedState;
    saveViceCityState({ ...afterRun, calmFx: false });

    const reloaded = loadViceCityState('vc_persist_1', 'Lena', true);
    expect(reloaded.calmFx).toBe(false);
    expect(reloaded.vaultMinutes).toBe(afterRun.vaultMinutes);
    expect(reloaded.clearedMissions['py-01']).toBeDefined();
  });
});

describe('Vice City: Story Beats, District Artwork & 26 Live Visual Scenes', () => {
  it('provides chapter story, boss story, and artwork paths for all 7 districts and 26 missions', () => {
    for (const district of VICE_DISTRICTS) {
      expect(district.imagePath).toMatch(/^\/assets\/vice-city\/[a-z-]+\.png$/);
      expect(district.chapterTitle.length).toBeGreaterThan(5);
      expect(district.storyHook.length).toBeGreaterThan(15);
      expect(district.bossStoryIntro.length).toBeGreaterThan(10);
      expect(district.bossStoryOutro.length).toBeGreaterThan(10);
    }

    for (const step of PYTHAGORAS_STEPS) {
      const meta = getViceMissionMeta(step.id);
      expect(['Rico', 'Sora']).toContain(meta.speaker);
      expect(meta.storyIntro.length).toBeGreaterThan(10);
      expect(meta.storyOutro.length).toBeGreaterThan(10);
      expect(meta.sceneBadge.length).toBeGreaterThan(2);
    }
  });

  it('renders a live ViceMissionScene for every single Pythagoras mission (py-01..py-26)', () => {
    for (const step of PYTHAGORAS_STEPS) {
      const q = step.generateQuestion(0);
      const { getByTestId } = render(
        React.createElement(ViceMissionScene, {
          question: q,
          stepId: step.id,
          isSolved: false,
          isCorrect: false,
        })
      );
      expect(getByTestId(`vice-scene-${step.id}`)).toBeTruthy();
      cleanup();
    }
  });
});
