import type { MicroQuestion } from '../microsteps/types';
import { getDistrictById, getDistrictForStep, VICE_DISTRICTS } from './viceCityData';
import {
  ALL_VICE_STEP_IDS,
  generateTieredMissionQuestions,
  getMissionTitle,
} from './viceCityTiers';
import type {
  BossRunOutcome,
  MissionRunOutcome,
  MissionTier,
  NextRecommendedAction,
  VaultTransaction,
  VaultTransactionType,
  ViceCityGameState,
  ViceDistrictId,
} from './viceCityTypes';

export const MISSION_RUN_LENGTH = 4;
export const MISSION_PASS_THRESHOLD = 3;
export const BOSS_RUN_LENGTH = 5;
export const BOSS_PASS_THRESHOLD = 4;

export const WEEKLY_HOMEWORK_BASE_MINUTES = 100;
export const WEEKLY_TARGET_BUDGET_MINUTES = 240;

export const MIN_ACTIVE_SECONDS_PER_QUESTION = 5;
export const MAX_ACTIVE_SECONDS_PER_QUESTION = 90;

export const CALIBRATION_BONUS_MINUTES = 10;
export const CLEAN_SWEEP_BONUS_MINUTES = 2;

/**
 * Clamps per-question active time so AFK breaks don't inflate loot and slow thinking isn't penalized.
 */
export function clampQuestionSeconds(elapsedSeconds: number): number {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) {
    return MIN_ACTIVE_SECONDS_PER_QUESTION;
  }
  return Math.max(
    MIN_ACTIVE_SECONDS_PER_QUESTION,
    Math.min(MAX_ACTIVE_SECONDS_PER_QUESTION, Math.round(elapsedSeconds))
  );
}

/**
 * Returns the Monday 00:00:00 local time start of the week containing `now`.
 */
export function getWeekStart(now: Date = new Date()): Date {
  const start = new Date(now);
  const day = start.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * Sums all positive earned GTA 6 minutes (excluding redemptions and coach adjustments) in the current Mon-Sun week.
 */
export function getWeeklyEarnedMinutes(state: ViceCityGameState, now: Date = new Date()): number {
  const weekStartMs = getWeekStart(now).getTime();
  const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;
  let total = 0;
  for (const tx of state.transactions) {
    if (tx.minutes <= 0 || tx.type === 'redeem' || tx.type === 'coach_adjust') continue;
    const txTime = new Date(tx.timestamp).getTime();
    if (Number.isFinite(txTime) && txTime >= weekStartMs && txTime < weekEndMs) {
      total += tx.minutes;
    }
  }
  return total;
}

/**
 * Front-loaded diminishing weekly curve:
 * - < 60 earned min this week -> 100% (Turbo Start)
 * - 60..109 earned min -> 65% (Solid Grind)
 * - >= 110 earned min -> 35% (Soft Cushion — never 0)
 */
export function getWeeklyCurveMultiplier(weeklyEarnedMinutes: number): number {
  if (weeklyEarnedMinutes < 60) return 1.0;
  if (weeklyEarnedMinutes < 110) return 0.65;
  return 0.35;
}

export function getWeeklyCurveLabel(weeklyEarnedMinutes: number): string {
  if (weeklyEarnedMinutes < 60) return 'Turbo-Start (100%)';
  if (weeklyEarnedMinutes < 110) return 'Solid Grind (65%)';
  return 'Soft-Cap (35%)';
}

export function applyWeeklyCurve(baseMinutes: number, weeklyEarnedMinutes: number): number {
  if (baseMinutes <= 0) return 0;
  const mult = getWeeklyCurveMultiplier(weeklyEarnedMinutes);
  return Math.max(1, Math.round(baseMinutes * mult));
}

function makeTx(
  type: VaultTransactionType,
  minutes: number,
  label: string,
  now: Date,
  stepId?: string
): VaultTransaction {
  return {
    id: `tx_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now.toISOString(),
    type,
    minutes,
    label,
    stepId,
  };
}

export function getMissionTier(state: ViceCityGameState, stepId: string): MissionTier {
  const stored = state.missionTiers?.[stepId];
  if (stored === 1 || stored === 2 || stored === 3 || stored === 4) {
    return stored;
  }
  const cleared = state.clearedMissions[stepId];
  if (cleared && !cleared.fastTracked && cleared.attempts > 0) {
    return 2;
  }
  return 1;
}

export function generateMissionRunQuestions(
  stepId: string,
  seedOffset = 0,
  tier: MissionTier = 1
): MicroQuestion[] {
  return generateTieredMissionQuestions(stepId, tier, seedOffset, MISSION_RUN_LENGTH);
}

export function generateDistrictBossQuestions(
  districtId: ViceDistrictId,
  seedOffset = 0,
  tier: MissionTier = 2
): MicroQuestion[] {
  const district = getDistrictById(districtId);
  if (district.stepIds.length === 0) {
    return generateTieredMissionQuestions(ALL_VICE_STEP_IDS[0], tier, seedOffset, BOSS_RUN_LENGTH);
  }

  const questions: MicroQuestion[] = [];
  for (let i = 0; i < BOSS_RUN_LENGTH; i++) {
    const stepId = district.stepIds[i % district.stepIds.length];
    const [q] = generateTieredMissionQuestions(stepId, tier, seedOffset + i + 1, 1);
    questions.push(q);
  }
  return questions;
}

/**
 * Preview expected GTA 6 minutes for winning a mission right now (before weekly curve changes).
 */
export function previewMissionReward(state: ViceCityGameState, stepId: string, now: Date = new Date()): {
  isFirstClear: boolean;
  minutes: number;
} {
  const weeklyEarned = getWeeklyEarnedMinutes(state, now);
  const existing = state.clearedMissions[stepId];
  const isFirstClear = !existing || Boolean(existing.fastTracked && existing.attempts === 0);
  if (isFirstClear) {
    const district = getDistrictForStep(stepId);
    return {
      isFirstClear: true,
      minutes: applyWeeklyCurve(district.missionBaseMinutes, weeklyEarned),
    };
  }
  return {
    isFirstClear: false,
    minutes: applyWeeklyCurve(4, weeklyEarned),
  };
}

/**
 * Evaluates a completed 4-question Mission Run with effort-based, non-punishing GTA 6 loot.
 */
export function evaluateMissionRun(
  state: ViceCityGameState,
  stepId: string,
  correctCount: number,
  totalCount: number,
  maxCombo: number,
  totalActiveSeconds: number,
  now: Date = new Date()
): MissionRunOutcome {
  const district = getDistrictForStep(stepId);
  const stepTitle = getMissionTitle(stepId);
  const currentTier = getMissionTier(state, stepId);

  const passed = correctCount >= Math.min(MISSION_PASS_THRESHOLD, totalCount);
  const nextTier = (passed ? Math.min(4, currentTier + 1) : Math.max(1, currentTier - 1)) as MissionTier;

  const prevFails = state.consecutiveFailsByStep?.[stepId] ?? 0;
  const consecutiveFails = passed ? 0 : prevFails + 1;
  const isStagnating = !passed && consecutiveFails >= 2;

  const existing = state.clearedMissions[stepId];
  // A fast-tracked step with 0 played attempts still grants a proper clear reward once played
  const alreadyClearedByPlay = Boolean(existing && !existing.fastTracked);
  const isFirstClear = passed && !alreadyClearedByPlay;
  const isCleanSweep = passed && correctCount === totalCount && totalCount > 0;

  const weeklyBefore = getWeeklyEarnedMinutes(state, now);
  const weeklyMultiplier = getWeeklyCurveMultiplier(weeklyBefore);
  const activeMinutesCounted = Math.max(1, Math.ceil(Math.max(10, totalActiveSeconds) / 60));

  let earnedMinutes = 0;
  let cleanSweepMinutes = 0;
  let respectEarned = 0;
  const newTransactions: VaultTransaction[] = [];

  if (passed) {
    if (isFirstClear) {
      const base = Math.max(district.missionBaseMinutes, Math.min(20, activeMinutesCounted));
      earnedMinutes = applyWeeklyCurve(base, weeklyBefore);
      respectEarned = 100 + correctCount * 15;
      newTransactions.push(
        makeTx('mission_clear', earnedMinutes, `Mission Passed (T${currentTier}): ${stepTitle}`, now, stepId)
      );
    } else {
      // Climbing to a higher tier still pays slightly better than a flat replay
      const replayBase = Math.max(3, Math.min(7, activeMinutesCounted + (nextTier > currentTier ? 2 : 0)));
      earnedMinutes = applyWeeklyCurve(replayBase, weeklyBefore);
      respectEarned = 40 + correctCount * 10;
      newTransactions.push(
        makeTx('mission_replay', earnedMinutes, `Tier ${currentTier} Bonus: ${stepTitle}`, now, stepId)
      );
    }

    if (isCleanSweep && !existing?.cleanSweepClaimed) {
      cleanSweepMinutes = applyWeeklyCurve(
        CLEAN_SWEEP_BONUS_MINUTES,
        weeklyBefore + earnedMinutes
      );
      respectEarned += 40;
      newTransactions.push(
        makeTx('clean_sweep', cleanSweepMinutes, `Clean Sweep (4/4): ${stepTitle}`, now, stepId)
      );
    }
  } else {
    // Failed / retry run: NEVER 0! Effort & honest learning time still pay out.
    const effortBase = Math.max(2, Math.min(5, activeMinutesCounted));
    earnedMinutes = applyWeeklyCurve(effortBase, weeklyBefore);
    respectEarned = 20 + correctCount * 10;
    newTransactions.push(
      makeTx('effort_retry', earnedMinutes, `Einsatz-Loot (${correctCount}/${totalCount}): ${stepTitle}`, now, stepId)
    );
  }

  const totalLootMinutes = earnedMinutes + cleanSweepMinutes;

  const updatedCleared = { ...state.clearedMissions };
  if (passed) {
    updatedCleared[stepId] = {
      stepId,
      bestScore: Math.max(existing?.bestScore ?? 0, correctCount),
      cleanSweepClaimed: Boolean(existing?.cleanSweepClaimed || isCleanSweep),
      fastTracked: false,
      attempts: (existing?.attempts ?? 0) + 1,
      clearedAt: existing?.clearedAt ?? now.toISOString(),
    };
  }

  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + totalLootMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + totalLootMinutes,
    respectXp: state.respectXp + respectEarned,
    bestCombo: Math.max(state.bestCombo, maxCombo),
    clearedMissions: updatedCleared,
    missionTiers: {
      ...(state.missionTiers ?? {}),
      [stepId]: nextTier,
    },
    consecutiveFailsByStep: {
      ...(state.consecutiveFailsByStep ?? {}),
      [stepId]: consecutiveFails,
    },
    transactions: [...newTransactions.reverse(), ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };

  return {
    stepId,
    tier: currentTier,
    nextTier,
    isStagnating,
    consecutiveFails,
    passed,
    isFirstClear,
    isCleanSweep,
    earnedMinutes,
    cleanSweepMinutes,
    totalLootMinutes,
    respectEarned,
    weeklyMultiplier,
    activeMinutesCounted,
    updatedState,
  };
}

/**
 * Awards +1 Min (subject to weekly curve) + Respect XP when the student cracks a missed task in the Breakdown Minigame.
 */
export function awardBreakdownBonus(
  state: ViceCityGameState,
  stepId: string,
  now: Date = new Date()
): { updatedState: ViceCityGameState; earnedMinutes: number } {
  const weeklyBefore = getWeeklyEarnedMinutes(state, now);
  const earnedMinutes = applyWeeklyCurve(1, weeklyBefore);
  const tx = makeTx('breakdown_bonus', earnedMinutes, `Safe-Cracker Nachbesprechung: ${getMissionTitle(stepId)}`, now, stepId);
  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + earnedMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + earnedMinutes,
    respectXp: state.respectXp + 15,
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };
  return { updatedState, earnedMinutes };
}

/**
 * Evaluates a 5-question District Boss Run.
 */
export function evaluateBossRun(
  state: ViceCityGameState,
  districtId: ViceDistrictId,
  correctCount: number,
  totalCount: number,
  totalActiveSeconds: number,
  now: Date = new Date()
): BossRunOutcome {
  const district = getDistrictById(districtId);
  const passed = correctCount >= Math.min(BOSS_PASS_THRESHOLD, totalCount);
  const existing = state.clearedBosses[districtId];
  const isFirstClear = passed && !existing;

  const weeklyBefore = getWeeklyEarnedMinutes(state, now);
  const weeklyMultiplier = getWeeklyCurveMultiplier(weeklyBefore);
  const activeMinutesCounted = Math.max(1, Math.ceil(Math.max(15, totalActiveSeconds) / 60));

  let earnedMinutes = 0;
  let respectEarned = 0;
  let tx: VaultTransaction;

  if (passed) {
    if (isFirstClear) {
      const base = Math.max(district.bossBaseMinutes, activeMinutesCounted);
      earnedMinutes = applyWeeklyCurve(base, weeklyBefore);
      respectEarned = 220 + correctCount * 20;
      tx = makeTx('boss_clear', earnedMinutes, `Bezirks-Boss: ${district.bossName}`, now);
    } else {
      const replayBase = Math.max(4, Math.min(7, activeMinutesCounted));
      earnedMinutes = applyWeeklyCurve(replayBase, weeklyBefore);
      respectEarned = 70 + correctCount * 15;
      tx = makeTx('boss_replay', earnedMinutes, `Boss-Replay: ${district.bossName}`, now);
    }
  } else {
    const effortBase = Math.max(3, Math.min(6, activeMinutesCounted));
    earnedMinutes = applyWeeklyCurve(effortBase, weeklyBefore);
    respectEarned = 35 + correctCount * 10;
    tx = makeTx('effort_retry', earnedMinutes, `Boss-Einsatz (${correctCount}/${totalCount}): ${district.bossName}`, now);
  }

  const updatedBosses = { ...state.clearedBosses };
  if (passed) {
    updatedBosses[districtId] = {
      districtId,
      bestScore: Math.max(existing?.bestScore ?? 0, correctCount),
      attempts: (existing?.attempts ?? 0) + 1,
      clearedAt: existing?.clearedAt ?? now.toISOString(),
    };
  }

  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + earnedMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + earnedMinutes,
    respectXp: state.respectXp + respectEarned,
    clearedBosses: updatedBosses,
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };

  return {
    districtId,
    passed,
    isFirstClear,
    earnedMinutes,
    respectEarned,
    weeklyMultiplier,
    activeMinutesCounted,
    updatedState,
  };
}

/**
 * Applies Fast-Track Calibration results without flooding the vault.
 */
export function applyFastTrackCalibration(
  state: ViceCityGameState,
  masteredStepIds: string[],
  now: Date = new Date()
): { updatedState: ViceCityGameState; bonusMinutes: number } {
  const updatedCleared = { ...state.clearedMissions };
  for (const stepId of masteredStepIds) {
    if (!updatedCleared[stepId]) {
      updatedCleared[stepId] = {
        stepId,
        bestScore: MISSION_RUN_LENGTH,
        cleanSweepClaimed: false,
        fastTracked: true,
        attempts: 0,
        clearedAt: now.toISOString(),
      };
    }
  }

  let bonusMinutes = 0;
  let transactions = state.transactions;
  let respectAdd = 0;

  if (!state.calibrationRewardClaimed) {
    const weeklyBefore = getWeeklyEarnedMinutes(state, now);
    bonusMinutes = applyWeeklyCurve(CALIBRATION_BONUS_MINUTES, weeklyBefore);
    respectAdd = 75;
    transactions = [
      makeTx('calibration', bonusMinutes, 'Speed-Calibration abgeschlossen', now),
      ...transactions,
    ].slice(0, 80);
  }

  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + bonusMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + bonusMinutes,
    respectXp: state.respectXp + respectAdd,
    clearedMissions: updatedCleared,
    calibrationRewardClaimed: true,
    transactions,
    updatedAt: now.toISOString(),
  };

  return { updatedState, bonusMinutes };
}

/**
 * Coach action: Redeem played GTA 6 minutes from the vault (clamped so vault never goes negative).
 */
export function redeemVaultMinutes(
  state: ViceCityGameState,
  requestedMinutes: number,
  note = 'GTA 6 Spielzeit eingelöst',
  now: Date = new Date()
): ViceCityGameState {
  const cleanMinutes = Math.max(0, Math.round(requestedMinutes));
  const actualDeducted = Math.min(state.vaultMinutes, cleanMinutes);
  if (actualDeducted <= 0) return state;

  const tx = makeTx('redeem', -actualDeducted, note, now);
  return {
    ...state,
    vaultMinutes: state.vaultMinutes - actualDeducted,
    totalRedeemedMinutes: state.totalRedeemedMinutes + actualDeducted,
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };
}

/**
 * Coach action: Manual vault adjustment (+ or - minutes).
 */
export function coachAdjustVault(
  state: ViceCityGameState,
  deltaMinutes: number,
  note = 'Coach-Anpassung',
  now: Date = new Date()
): ViceCityGameState {
  const rounded = Math.round(deltaMinutes);
  if (rounded === 0) return state;
  const nextVault = Math.max(0, state.vaultMinutes + rounded);
  const actualDelta = nextVault - state.vaultMinutes;
  if (actualDelta === 0) return state;

  const tx = makeTx('coach_adjust', actualDelta, note, now);
  return {
    ...state,
    vaultMinutes: nextVault,
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };
}

/**
 * Coach action: Manually mark or unmark a mission as cleared (no automatic vault payout).
 */
export function coachToggleMissionCleared(
  state: ViceCityGameState,
  stepId: string,
  now: Date = new Date()
): ViceCityGameState {
  const updatedCleared = { ...state.clearedMissions };
  if (updatedCleared[stepId]) {
    delete updatedCleared[stepId];
  } else {
    updatedCleared[stepId] = {
      stepId,
      bestScore: MISSION_RUN_LENGTH,
      cleanSweepClaimed: false,
      fastTracked: true,
      attempts: 0,
      clearedAt: now.toISOString(),
    };
  }
  return {
    ...state,
    clearedMissions: updatedCleared,
    updatedAt: now.toISOString(),
  };
}

export function isDistrictBossUnlocked(state: ViceCityGameState, districtId: ViceDistrictId): boolean {
  if (state.clearedBosses[districtId]) return true;
  const district = getDistrictById(districtId);
  return district.stepIds.every((id) => Boolean(state.clearedMissions[id]));
}

/**
 * Returns the first unlocked, unconquered district boss that the player earned through normal play
 * (at least one mission in the district cleared without fast-tracking).
 * Falls back to any unconquered district boss once all missions in the campaign are cleared.
 */
export function getNextPendingBossDistrictId(state: ViceCityGameState): ViceDistrictId | null {
  for (const district of VICE_DISTRICTS) {
    if (
      isDistrictBossUnlocked(state, district.id) &&
      !state.clearedBosses[district.id] &&
      district.stepIds.some((id) => Boolean(state.clearedMissions[id] && !state.clearedMissions[id].fastTracked))
    ) {
      return district.id;
    }
  }

  const allMissionsCleared = ALL_VICE_STEP_IDS.every((id) => Boolean(state.clearedMissions[id]));
  if (allMissionsCleared) {
    for (const district of VICE_DISTRICTS) {
      if (!state.clearedBosses[district.id]) {
        return district.id;
      }
    }
  }

  return null;
}

export function getNextRecommendedAction(state: ViceCityGameState): NextRecommendedAction {
  const pendingBossId = getNextPendingBossDistrictId(state);
  if (pendingBossId) {
    return { kind: 'boss', districtId: pendingBossId };
  }
  return { kind: 'mission', stepId: getNextRecommendedStepId(state) };
}

export function getNextRecommendedStepId(state: ViceCityGameState): string {
  let furthestClearedIdx = -1;
  for (let i = 0; i < ALL_VICE_STEP_IDS.length; i++) {
    if (state.clearedMissions[ALL_VICE_STEP_IDS[i]]) {
      furthestClearedIdx = i;
    }
  }

  for (let i = furthestClearedIdx + 1; i < ALL_VICE_STEP_IDS.length; i++) {
    const id = ALL_VICE_STEP_IDS[i];
    if (!state.clearedMissions[id]) {
      return id;
    }
  }

  for (let i = 0; i < furthestClearedIdx; i++) {
    const id = ALL_VICE_STEP_IDS[i];
    if (!state.clearedMissions[id]) {
      return id;
    }
  }

  return ALL_VICE_STEP_IDS[ALL_VICE_STEP_IDS.length - 1] ?? 'py-26';
}

export function getCampaignStats(state: ViceCityGameState): {
  clearedMissionsCount: number;
  totalMissionsCount: number;
  clearedBossesCount: number;
  totalBossesCount: number;
  cleanSweepsCount: number;
} {
  const totalMissionsCount = ALL_VICE_STEP_IDS.length;
  const clearedMissionsCount = ALL_VICE_STEP_IDS.filter((id) => Boolean(state.clearedMissions[id])).length;
  const totalBossesCount = VICE_DISTRICTS.length;
  const clearedBossesCount = VICE_DISTRICTS.filter((d) => Boolean(state.clearedBosses[d.id])).length;
  const cleanSweepsCount = Object.values(state.clearedMissions).filter((m) => m.cleanSweepClaimed).length;
  return {
    clearedMissionsCount,
    totalMissionsCount,
    clearedBossesCount,
    totalBossesCount,
    cleanSweepsCount,
  };
}
