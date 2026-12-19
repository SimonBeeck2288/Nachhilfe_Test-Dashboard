import React from 'react';
import { render, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { PYTHAGORAS_STEPS } from '../microsteps/pythagorasCurriculum';
import { isMicroAnswerCorrect } from '../microsteps/engine';
import { ViceMissionScene } from '../components/pythagoras/ViceMissionScene';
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
  awardBreakdownBonus,
  BOSS_RUN_LENGTH,
  clampQuestionSeconds,
  coachAdjustVault,
  coachToggleMissionCleared,
  evaluateBossRun,
  evaluateMissionRun,
  generateDistrictBossQuestions,
  generateMissionRunQuestions,
  getCampaignStats,
  getMissionTier,
  getNextPendingBossDistrictId,
  getNextRecommendedAction,
  getNextRecommendedStepId,
  getWeeklyCurveMultiplier,
  getWeeklyEarnedMinutes,
  isDistrictBossUnlocked,
  MISSION_RUN_LENGTH,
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
    const bossRes = evaluateBossRun(state, 'py_grundlagen', 5, 5, 240, monday);
    expect(bossRes.passed).toBe(true);
    expect(bossRes.earnedMinutes).toBeGreaterThanOrEqual(5);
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
    expect(GEMINI_APP_URL).toContain('gemini.google.com');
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

    // After conquering the boss, progression advances to district 2's first mission
    state = evaluateBossRun(state, firstDistrict.id, 5, 5, 240, monday).updatedState;
    expect(getNextPendingBossDistrictId(state)).toBeNull();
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
});
