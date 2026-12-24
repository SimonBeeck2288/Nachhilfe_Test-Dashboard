import type { MicroQuestion } from '../microsteps/types';
import { getDistrictForStep } from './viceCityData';
import {
  ALL_VICE_STEP_IDS,
  generateTieredMissionQuestions,
  getMissionTitle,
} from './viceCityTiers';
import type {
  DailyRecallSummary,
  DailyRecallTopicReport,
  DueDailyTopic,
  MissionTier,
  SpacedRepetitionIntervalDays,
  SpacedRepetitionRecord,
  VaultTransaction,
  ViceCityGameState,
} from './viceCityTypes';

export const SR_INTERVALS: readonly SpacedRepetitionIntervalDays[] = [1, 3, 7, 14, 30];

export const DAILY_RECALL_BASE_MINUTES = 6;
export const DAILY_RECALL_BASE_XP = 90;
export const DAILY_INSTANT_SPEED_BONUS_MINUTES = 2;
export const DAILY_INSTANT_SPEED_BONUS_XP = 60;
export const DAILY_RECOVERY_MINUTES_FACTOR = 0.5;
export const DAILY_RECOVERY_XP = 40;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function clampTier(tier: number): MissionTier {
  if (tier >= 4) return 4;
  if (tier === 3) return 3;
  if (tier === 2) return 2;
  return 1;
}

function parseDayKeyToNoonDate(dayKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey.trim());
  if (!match) {
    const fallback = new Date();
    fallback.setHours(12, 0, 0, 0);
    return fallback;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 12, 0, 0, 0);
}

/**
 * Applies the Coach time-travel debug offset (in calendar days) to `baseNow`.
 */
export function getEffectiveNow(state: ViceCityGameState, baseNow: Date = new Date()): Date {
  const offset = state.debugDayOffset ?? 0;
  const effective = new Date(baseNow.getTime());
  if (offset !== 0) {
    effective.setDate(effective.getDate() + offset);
  }
  return effective;
}

/**
 * Converts a Date to a local calendar day key (`YYYY-MM-DD`).
 */
export function toLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Adds `days` to a local `YYYY-MM-DD` day key using local noon to stay DST-safe.
 */
export function addDaysToDayKey(dayKey: string, days: number): string {
  const d = parseDayKeyToNoonDate(dayKey);
  d.setDate(d.getDate() + Math.round(days));
  return toLocalDayKey(d);
}

/**
 * Returns integer calendar day difference (`laterDayKey - earlierDayKey`), DST-safe via local noon.
 */
export function diffDayKeys(laterDayKey: string, earlierDayKey: string): number {
  const a = parseDayKeyToNoonDate(laterDayKey);
  const b = parseDayKeyToNoonDate(earlierDayKey);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / MS_PER_DAY);
}

/**
 * Returns milliseconds remaining until the next local midnight (00:00:00).
 */
export function getMsUntilNextMidnight(now: Date): number {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

/**
 * Formats milliseconds into `HH:MM:SS`.
 */
export function formatCountdownHms(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

/**
 * FOMO cadence payout multiplier:
 * - Due today (0 days overdue) -> 200%
 * - 1 day overdue -> 150%
 * - 2 days overdue -> 100%
 * - 3+ days overdue -> 75% (never zero, still beats spam-replaying)
 */
export function getDailyCadencePercent(daysOverdue: number): 200 | 150 | 100 | 75 {
  if (daysOverdue <= 0) return 200;
  if (daysOverdue === 1) return 150;
  if (daysOverdue === 2) return 100;
  return 75;
}

export function getNextDayCadencePercent(daysOverdue: number): 150 | 100 | 75 {
  const next = getDailyCadencePercent(Math.max(0, daysOverdue) + 1);
  return next === 200 ? 150 : next;
}

function calcCadenceMinutes(cadencePercent: 200 | 150 | 100 | 75): number {
  return Math.round((DAILY_RECALL_BASE_MINUTES * cadencePercent) / 100);
}

function calcCadenceXp(cadencePercent: 200 | 150 | 100 | 75): number {
  return Math.round((DAILY_RECALL_BASE_XP * cadencePercent) / 100);
}

/**
 * Resolves the active Spaced Repetition map by combining persisted records with
 * legacy migration for any non-fast-tracked cleared mission not yet scheduled.
 */
export function getResolvedSpacedRepetitionMap(
  state: ViceCityGameState
): Record<string, SpacedRepetitionRecord> {
  const resolved: Record<string, SpacedRepetitionRecord> = {
    ...(state.spacedRepetition ?? {}),
  };

  for (const [stepId, clear] of Object.entries(state.clearedMissions ?? {})) {
    if (!clear || clear.fastTracked || resolved[stepId]) continue;

    const clearedDate = new Date(clear.clearedAt);
    const validDate = Number.isFinite(clearedDate.getTime()) ? clearedDate : new Date();
    const lastReviewedDay = toLocalDayKey(validDate);
    const storedTier = state.missionTiers?.[stepId];
    // If missionTiers holds the *next* tier after passing, derive highest passed tier conservatively
    const derivedTier: MissionTier =
      typeof storedTier === 'number'
        ? clampTier(storedTier > 1 ? storedTier - 1 : 1)
        : 1;

    resolved[stepId] = {
      stepId,
      stageIndex: 0,
      intervalDays: SR_INTERVALS[0],
      lastReviewedDay,
      dueDay: addDaysToDayKey(lastReviewedDay, SR_INTERVALS[0]),
      highestPassedTier: derivedTier,
      reviewCount: 0,
      longTermMastered: false,
    };
  }

  return resolved;
}

/**
 * Registers a newly passed mission in the SR schedule (Stage 0 -> due tomorrow).
 * For an already-tracked topic, never advances or resets its schedule on same-day replay;
 * only updates `highestPassedTier` if the learner cleared a harder tier.
 */
export function upsertSpacedRepetitionOnMissionPass(
  state: ViceCityGameState,
  stepId: string,
  passedTier: MissionTier,
  now: Date
): Record<string, SpacedRepetitionRecord> {
  const map = getResolvedSpacedRepetitionMap(state);
  const clampedPassed = clampTier(passedTier);
  const existing = map[stepId];

  if (!existing) {
    const todayKey = toLocalDayKey(now);
    map[stepId] = {
      stepId,
      stageIndex: 0,
      intervalDays: SR_INTERVALS[0],
      lastReviewedDay: todayKey,
      dueDay: addDaysToDayKey(todayKey, SR_INTERVALS[0]),
      highestPassedTier: clampedPassed,
      reviewCount: 0,
      longTermMastered: false,
    };
    return map;
  }

  if (clampedPassed > existing.highestPassedTier) {
    map[stepId] = {
      ...existing,
      highestPassedTier: clampedPassed,
    };
  }

  return map;
}

/**
 * Computes the current Daily Recall ("Tagesmission") summary with NO topic limit
 * and NO weekly-curve attenuation.
 */
export function getDailyRecallSummary(
  state: ViceCityGameState,
  baseNow: Date = new Date()
): DailyRecallSummary {
  const now = getEffectiveNow(state, baseNow);
  const todayKey = toLocalDayKey(now);
  const srMap = getResolvedSpacedRepetitionMap(state);
  const records = Object.values(srMap);

  const dueTopics: DueDailyTopic[] = [];
  let nextUpcoming: DailyRecallSummary['nextUpcomingTopic'] = null;
  let longTermMasteredCount = 0;

  for (const record of records) {
    if (record.longTermMastered) longTermMasteredCount += 1;
    const daysOverdue = diffDayKeys(todayKey, record.dueDay);

    if (daysOverdue >= 0) {
      const cadencePercent = getDailyCadencePercent(daysOverdue);
      const nextDayCadencePercent = getNextDayCadencePercent(daysOverdue);
      const baseMins = calcCadenceMinutes(cadencePercent);
      const nextBaseMins = calcCadenceMinutes(nextDayCadencePercent);
      const baseXp = calcCadenceXp(cadencePercent);

      dueTopics.push({
        stepId: record.stepId,
        record,
        daysOverdue,
        cadencePercent,
        nextDayCadencePercent,
        startingTier: clampTier(record.highestPassedTier),
        maxPotentialMinutes: baseMins + DAILY_INSTANT_SPEED_BONUS_MINUTES,
        maxPotentialXp: baseXp + DAILY_INSTANT_SPEED_BONUS_XP,
        instantBonusMinutes: DAILY_INSTANT_SPEED_BONUS_MINUTES,
        instantBonusXp: DAILY_INSTANT_SPEED_BONUS_XP,
        nextDayLossMinutes: Math.max(0, baseMins - nextBaseMins),
      });
    } else {
      const daysUntilDue = Math.abs(daysOverdue);
      if (
        !nextUpcoming ||
        daysUntilDue < nextUpcoming.daysUntilDue ||
        (daysUntilDue === nextUpcoming.daysUntilDue &&
          record.intervalDays < nextUpcoming.intervalDays)
      ) {
        nextUpcoming = {
          stepId: record.stepId,
          dueDay: record.dueDay,
          daysUntilDue,
          intervalDays: record.intervalDays,
        };
      }
    }
  }

  // Sort urgent topics first: lowest stageIndex -> most overdue -> curriculum order
  dueTopics.sort((a, b) => {
    if (a.record.stageIndex !== b.record.stageIndex) {
      return a.record.stageIndex - b.record.stageIndex;
    }
    if (a.daysOverdue !== b.daysOverdue) {
      return b.daysOverdue - a.daysOverdue;
    }
    const idxA = ALL_VICE_STEP_IDS.indexOf(a.stepId);
    const idxB = ALL_VICE_STEP_IDS.indexOf(b.stepId);
    return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
  });

  const totalMaxMinutes = dueTopics.reduce((sum, t) => sum + t.maxPotentialMinutes, 0);
  const totalMaxXp = dueTopics.reduce((sum, t) => sum + t.maxPotentialXp, 0);
  const nextDayDropMinutes = dueTopics.reduce((sum, t) => sum + t.nextDayLossMinutes, 0);
  const headlineCadencePercent =
    dueTopics.length > 0
      ? dueTopics.reduce<200 | 150 | 100 | 75>(
          (max, t) => (t.cadencePercent > max ? t.cadencePercent : max),
          75
        )
      : 200;

  return {
    todayKey,
    dueTopics,
    nextUpcomingTopic: nextUpcoming,
    totalTrackedCount: records.length,
    longTermMasteredCount,
    headlineCadencePercent,
    totalMaxMinutes,
    totalMaxXp,
    nextDayDropMinutes,
  };
}

/**
 * Generates a single Daily Recall question with a guaranteed unique per-slot ID.
 */
export function generateDailyRecallQuestion(
  stepId: string,
  tier: MissionTier,
  attemptSeed: number
): MicroQuestion {
  const safeTier = clampTier(tier);
  const [q] = generateTieredMissionQuestions(stepId, safeTier, attemptSeed, 1);
  return {
    ...q,
    id: `daily-${stepId}-t${safeTier}-${attemptSeed}-${q.id}`,
  };
}

/**
 * Pedagogical FSRS-inspired interval update:
 * - Clean first try (2/2 on startingTier): advance 1->3->7->14->30 (stay at 30 with `longTermMastered`).
 * - Deep drop to Tier 1 and failed there: reset to Stage 0 (1 day).
 * - Error on a higher tier (recovered via drop-down): partial drop by 1 stage (30->14, 14->7, 7->3, 3->1, 1->1).
 */
export function computeNextSpacedRepetitionState(
  prev: SpacedRepetitionRecord,
  outcome: { cleanFirstTry: boolean; droppedToTier1AndFailed: boolean },
  todayKey: string
): SpacedRepetitionRecord {
  let nextStageIndex: 0 | 1 | 2 | 3 | 4;
  let longTermMastered = false;

  if (outcome.cleanFirstTry) {
    nextStageIndex = Math.min(4, prev.stageIndex + 1) as 0 | 1 | 2 | 3 | 4;
    longTermMastered = Boolean(prev.longTermMastered || prev.stageIndex === 4);
  } else if (outcome.droppedToTier1AndFailed) {
    nextStageIndex = 0;
    longTermMastered = false;
  } else {
    nextStageIndex = Math.max(0, prev.stageIndex - 1) as 0 | 1 | 2 | 3 | 4;
    longTermMastered = false;
  }

  const nextInterval = SR_INTERVALS[nextStageIndex];

  return {
    ...prev,
    stageIndex: nextStageIndex,
    intervalDays: nextInterval,
    lastReviewedDay: todayKey,
    dueDay: addDaysToDayKey(todayKey, nextInterval),
    reviewCount: prev.reviewCount + 1,
    longTermMastered,
  };
}

/**
 * Records the completed outcome of ONE topic inside a Daily Mission run.
 * Daily Mission payouts are deliberately EXEMPT from the weekly diminishing curve.
 */
export function recordDailyRecallTopicOutcome(
  state: ViceCityGameState,
  input: {
    stepId: string;
    startingTier: MissionTier;
    resolvedTier: MissionTier;
    cleanFirstTry: boolean;
    wasFast: boolean;
    droppedToTier1AndFailed: boolean;
  },
  baseNow: Date = new Date()
): { report: DailyRecallTopicReport; updatedState: ViceCityGameState } {
  const now = getEffectiveNow(state, baseNow);
  const todayKey = toLocalDayKey(now);
  const srMap = getResolvedSpacedRepetitionMap(state);

  const existing: SpacedRepetitionRecord = srMap[input.stepId] ?? {
    stepId: input.stepId,
    stageIndex: 0,
    intervalDays: SR_INTERVALS[0],
    lastReviewedDay: addDaysToDayKey(todayKey, -1),
    dueDay: todayKey,
    highestPassedTier: clampTier(input.startingTier),
    reviewCount: 0,
    longTermMastered: false,
  };

  const daysOverdue = Math.max(0, diffDayKeys(todayKey, existing.dueDay));
  const cadencePercent = getDailyCadencePercent(daysOverdue);
  const prevIntervalDays = existing.intervalDays;

  const updatedRecord = computeNextSpacedRepetitionState(
    existing,
    {
      cleanFirstTry: input.cleanFirstTry,
      droppedToTier1AndFailed: input.droppedToTier1AndFailed,
    },
    todayKey
  );

  // NO applyWeeklyCurve() — 200% Daily Mission loot is always un-damped!
  const fullCadenceMinutes = calcCadenceMinutes(cadencePercent);
  const fullCadenceXp = calcCadenceXp(cadencePercent);

  let earnedMinutes = 0;
  let instantBonusMinutes = 0;
  let respectEarned = 0;

  if (input.cleanFirstTry) {
    earnedMinutes = fullCadenceMinutes;
    respectEarned = fullCadenceXp;
    if (input.wasFast) {
      instantBonusMinutes = DAILY_INSTANT_SPEED_BONUS_MINUTES;
      respectEarned += DAILY_INSTANT_SPEED_BONUS_XP;
    }
  } else {
    earnedMinutes = Math.max(2, Math.round(fullCadenceMinutes * DAILY_RECOVERY_MINUTES_FACTOR));
    respectEarned = DAILY_RECOVERY_XP;
  }

  const totalMinutes = earnedMinutes + instantBonusMinutes;
  const district = getDistrictForStep(input.stepId);
  const stepTitle = getMissionTitle(input.stepId);
  const fastTag = input.cleanFirstTry && input.wasFast ? ' ⚡ Instant' : '';
  const txLabel = `Tagesmission (${cadencePercent}%${fastTag}): ${stepTitle} [${prevIntervalDays}T→${updatedRecord.intervalDays}T]`;

  const tx: VaultTransaction = {
    id: `tx_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now.toISOString(),
    type: 'daily_recall',
    minutes: totalMinutes,
    label: txLabel,
    stepId: input.stepId,
  };

  const nextSrMap: Record<string, SpacedRepetitionRecord> = {
    ...srMap,
    [input.stepId]: updatedRecord,
  };

  const updatedStateDraft: ViceCityGameState = {
    ...state,
    spacedRepetition: nextSrMap,
    vaultMinutes: state.vaultMinutes + totalMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + totalMinutes,
    respectXp: state.respectXp + respectEarned,
    districtEarnedMinutes: {
      ...(state.districtEarnedMinutes ?? {}),
      [district.id]: (state.districtEarnedMinutes?.[district.id] ?? 0) + totalMinutes,
    },
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };

  // Mark today completed if no due topics remain
  const remainingDue = Object.values(nextSrMap).some(
    (rec) => diffDayKeys(todayKey, rec.dueDay) >= 0
  );
  const updatedState: ViceCityGameState = remainingDue
    ? updatedStateDraft
    : { ...updatedStateDraft, lastDailyMissionCompletedDay: todayKey };

  const report: DailyRecallTopicReport = {
    stepId: input.stepId,
    startingTier: clampTier(input.startingTier),
    resolvedTier: clampTier(input.resolvedTier),
    cleanFirstTry: input.cleanFirstTry,
    wasFast: input.wasFast,
    droppedToTier1AndFailed: input.droppedToTier1AndFailed,
    daysOverdue,
    cadencePercent,
    prevIntervalDays,
    nextIntervalDays: updatedRecord.intervalDays,
    longTermMastered: Boolean(updatedRecord.longTermMastered),
    earnedMinutes,
    instantBonusMinutes,
    respectEarned,
  };

  return { report, updatedState };
}

/**
 * Coach debug helper to shift the simulated local date forward/backward by `deltaDays`.
 */
export function coachShiftDebugDays(state: ViceCityGameState, deltaDays: number): ViceCityGameState {
  const nextOffset = (state.debugDayOffset ?? 0) + Math.round(deltaDays);
  return {
    ...state,
    debugDayOffset: nextOffset,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Resets any simulated Coach day offset back to real today (`0`).
 */
export function coachResetDebugDays(state: ViceCityGameState): ViceCityGameState {
  return {
    ...state,
    debugDayOffset: 0,
    updatedAt: new Date().toISOString(),
  };
}
