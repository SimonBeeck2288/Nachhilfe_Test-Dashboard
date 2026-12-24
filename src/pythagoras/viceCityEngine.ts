import type { MicroQuestion } from '../microsteps/types';
import { getDistrictById, getDistrictForStep, VICE_DISTRICTS } from './viceCityData';
import { upsertSpacedRepetitionOnMissionPass } from './viceCityDailyEngine';
import {
  ALL_VICE_STEP_IDS,
  generateTieredMissionQuestions,
  getMissionTitle,
} from './viceCityTiers';
import type {
  BossEquipmentId,
  BossEquipmentItem,
  BossRunOutcome,
  BossWagerBounds,
  DistrictAccessStatus,
  DistrictRecapOutcome,
  MissionRunOutcome,
  MissionTier,
  NextRecommendedAction,
  VaultTransaction,
  VaultTransactionType,
  ViceCityGameState,
  ViceDistrict,
  ViceDistrictId,
} from './viceCityTypes';

export const MISSION_RUN_LENGTH = 4;
export const MISSION_PASS_THRESHOLD = 3;
export const BOSS_RUN_LENGTH = 6;
export const BOSS_PASS_THRESHOLD = 4;
export const RECAP_RUN_LENGTH = 3;
export const RECAP_PASS_THRESHOLD = 2;
export const RECAP_BONUS_MINUTES = 2;

export const BOSS_EQUIPMENT_CATALOG: BossEquipmentItem[] = [
  {
    id: 'crew_hint',
    name: 'Crew-Tipp (Scanner)',
    description: 'Zeigt einmalig vor dem Abschicken den Rechen-Hinweis (Hint) an.',
    prepQuestionCount: 2,
    prepPassThreshold: 2,
  },
  {
    id: 'one_time_calculator',
    name: 'Einmal-Taschenrechner',
    description: 'Schaltet den Mini-Rechner einmalig für eine wählbare Boss-Aufgabe frei.',
    prepQuestionCount: 3,
    prepPassThreshold: 3,
  },
  {
    id: 'error_shield',
    name: 'Fehler-Schild (2. Chance)',
    description: 'Fängt deinen ersten Fehler im Boss-Run ab und erlaubt sofort einen neuen Versuch.',
    prepQuestionCount: 4,
    prepPassThreshold: 3,
  },
];

export function getBossEquipmentItem(id: BossEquipmentId): BossEquipmentItem {
  return BOSS_EQUIPMENT_CATALOG.find((item) => item.id === id) ?? BOSS_EQUIPMENT_CATALOG[0];
}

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
    if (q) {
      questions.push({
        ...q,
        id: `boss-${districtId}-${i}-${q.id}`,
      });
    }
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
  let updatedSpacedRepetition = state.spacedRepetition;
  if (passed) {
    updatedCleared[stepId] = {
      stepId,
      bestScore: Math.max(existing?.bestScore ?? 0, correctCount),
      cleanSweepClaimed: Boolean(existing?.cleanSweepClaimed || isCleanSweep),
      fastTracked: false,
      attempts: (existing?.attempts ?? 0) + 1,
      clearedAt: existing?.clearedAt ?? now.toISOString(),
    };
    updatedSpacedRepetition = upsertSpacedRepetitionOnMissionPass(
      state,
      stepId,
      currentTier,
      now
    );
  }

  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + totalLootMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + totalLootMinutes,
    respectXp: state.respectXp + respectEarned,
    bestCombo: Math.max(state.bestCombo, maxCombo),
    clearedMissions: updatedCleared,
    ...(updatedSpacedRepetition ? { spacedRepetition: updatedSpacedRepetition } : {}),
    districtEarnedMinutes: {
      ...(state.districtEarnedMinutes ?? {}),
      [district.id]: (state.districtEarnedMinutes?.[district.id] ?? 0) + totalLootMinutes,
    },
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
 * Returns total minutes earned in a district, with safe fallbacks for legacy/fast-tracked saves.
 */
export function getDistrictEarnedMinutes(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): number {
  const tracked = state.districtEarnedMinutes?.[districtId] ?? 0;
  if (tracked > 0) return tracked;

  const district = getDistrictById(districtId);
  const txSum = state.transactions.reduce((sum, tx) => {
    if (tx.minutes > 0 && tx.stepId && district.stepIds.includes(tx.stepId)) {
      return sum + tx.minutes;
    }
    return sum;
  }, 0);
  if (txSum > 0) return txSum;

  return Math.max(0, state.vaultMinutes);
}

/**
 * Generates tiered district questions for a Heist-Prep mini-challenge that unlocks one-time boss equipment.
 */
export function generateEquipmentPrepQuestions(
  districtId: ViceDistrictId,
  equipmentId: BossEquipmentId,
  seedOffset = 0,
  tier: MissionTier = 2
): MicroQuestion[] {
  const district = getDistrictById(districtId);
  const item = getBossEquipmentItem(equipmentId);
  const pool = district.stepIds.length > 0 ? district.stepIds : [ALL_VICE_STEP_IDS[0]];
  const questions: MicroQuestion[] = [];

  for (let i = 0; i < item.prepQuestionCount; i++) {
    const stepId = pool[i % pool.length];
    const [q] = generateTieredMissionQuestions(stepId, tier, seedOffset + i * 3, 1);
    if (q) {
      questions.push({
        ...q,
        id: `prep-${districtId}-${equipmentId}-${i}-${q.id}`,
      });
    }
  }
  return questions;
}

export function getPreparedBossEquipment(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): BossEquipmentId[] {
  const savedSet = new Set(state.preparedBossEquipment?.[districtId] ?? []);
  return BOSS_EQUIPMENT_CATALOG.filter((item) => savedSet.has(item.id)).map((item) => item.id);
}

/**
 * Unlocks one-time boss equipment for the given district after passing its Heist-Prep challenge (0 Min cost).
 */
export function grantPreparedBossEquipment(
  state: ViceCityGameState,
  districtId: ViceDistrictId,
  equipmentId: BossEquipmentId,
  now: Date = new Date()
): ViceCityGameState {
  const existing = new Set(state.preparedBossEquipment?.[districtId] ?? []);
  existing.add(equipmentId);
  const nextList = BOSS_EQUIPMENT_CATALOG.filter((item) => existing.has(item.id)).map(
    (item) => item.id
  );
  return {
    ...state,
    preparedBossEquipment: {
      ...(state.preparedBossEquipment ?? {}),
      [districtId]: nextList,
    },
    updatedAt: now.toISOString(),
  };
}

export function getBossWagerBounds(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): BossWagerBounds {
  const districtEarnedMinutes = getDistrictEarnedMinutes(state, districtId);
  const availableVaultMinutes = Math.max(0, state.vaultMinutes);
  const rawMax = districtEarnedMinutes > 0 ? Math.max(1, Math.floor(districtEarnedMinutes * 0.5)) : 0;
  const maxWager = Math.min(availableVaultMinutes, rawMax);
  const minWager =
    maxWager === 0 ? 0 : Math.min(maxWager, Math.max(1, Math.ceil(districtEarnedMinutes * 0.1)));

  return {
    districtEarnedMinutes,
    availableVaultMinutes,
    minWager,
    maxWager,
  };
}

/**
 * Deducts the boss wager immediately upon entering a boss run and consumes earned equipment for that run.
 */
export function commitBossEntry(
  state: ViceCityGameState,
  districtId: ViceDistrictId,
  requestedWagerMinutes: number,
  now: Date = new Date()
): {
  updatedState: ViceCityGameState;
  wagerMinutes: number;
  purchasedEquipment: BossEquipmentId[];
} {
  const district = getDistrictById(districtId);
  const purchasedEquipment = getPreparedBossEquipment(state, districtId);
  const bounds = getBossWagerBounds(state, districtId);
  const wagerMinutes =
    bounds.maxWager === 0
      ? 0
      : Math.min(bounds.maxWager, Math.max(bounds.minWager, Math.round(requestedWagerMinutes)));

  const nextVault = Math.max(0, state.vaultMinutes - wagerMinutes);
  const newTransactions: VaultTransaction[] = [];
  if (wagerMinutes > 0) {
    newTransactions.push(
      makeTx('boss_wager', -wagerMinutes, `Boss-Einsatz: ${district.bossName}`, now)
    );
  }

  const nextPrepared = { ...(state.preparedBossEquipment ?? {}) };
  delete nextPrepared[districtId];

  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: nextVault,
    preparedBossEquipment: nextPrepared,
    transactions: [...newTransactions, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };

  return {
    updatedState,
    wagerMinutes,
    purchasedEquipment,
  };
}

/**
 * Evaluates a 6-question High-Risk High-Reward District Boss Run.
 * Linear payout with no weekly curve: 0/6 -> 0x (-100%), 3/6 -> 1x (±0%), 6/6 -> 2x (+100%).
 */
export function evaluateBossRun(
  state: ViceCityGameState,
  districtId: ViceDistrictId,
  correctCount: number,
  totalCount: number,
  totalActiveSeconds: number,
  wagerMinutes = 0,
  now: Date = new Date()
): BossRunOutcome {
  const district = getDistrictById(districtId);
  const passed = correctCount >= Math.min(BOSS_PASS_THRESHOLD, totalCount);
  const existing = state.clearedBosses[districtId];
  const isFirstClear = passed && !existing;

  const weeklyBefore = getWeeklyEarnedMinutes(state, now);
  const weeklyMultiplier = getWeeklyCurveMultiplier(weeklyBefore);
  const activeMinutesCounted = Math.max(1, Math.ceil(Math.max(15, totalActiveSeconds) / 60));

  const safeWager = Math.max(0, Math.round(wagerMinutes));
  const scoreRatio = totalCount > 0 ? Math.max(0, Math.min(1, correctCount / totalCount)) : 0;
  const returnedMinutes = Math.max(
    0,
    Math.min(safeWager * 2, Math.round(safeWager * 2 * scoreRatio))
  );
  const netMinutesDelta = returnedMinutes - safeWager;
  const lostMinutes = Math.max(0, -netMinutesDelta);
  const maxRecoverableMinutes = lostMinutes > 0 ? Math.max(1, Math.round(lostMinutes * 0.5)) : 0;

  let respectEarned = 0;
  let txType: VaultTransactionType;

  if (passed) {
    if (isFirstClear) {
      respectEarned = 220 + correctCount * 20;
      txType = 'boss_clear';
    } else {
      respectEarned = 70 + correctCount * 15;
      txType = 'boss_replay';
    }
  } else {
    respectEarned = 35 + correctCount * 10;
    txType = 'effort_retry';
  }

  const signedNet = `${netMinutesDelta >= 0 ? '+' : ''}${netMinutesDelta}`;
  const tx = makeTx(
    txType,
    returnedMinutes,
    `Boss-Heist (${correctCount}/${totalCount}, Einsatz ${safeWager} → Rückzahlung ${returnedMinutes}, Netto ${signedNet} Min): ${district.bossName}`,
    now
  );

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
    vaultMinutes: state.vaultMinutes + returnedMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + Math.max(0, netMinutesDelta),
    respectXp: state.respectXp + respectEarned,
    clearedBosses: updatedBosses,
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };

  return {
    districtId,
    passed,
    isFirstClear,
    earnedMinutes: returnedMinutes,
    wagerMinutes: safeWager,
    returnedMinutes,
    netMinutesDelta,
    lostMinutes,
    maxRecoverableMinutes,
    respectEarned,
    weeklyMultiplier,
    activeMinutesCounted,
    updatedState,
  };
}

/**
 * Evenly distributes the recoverable boss loss cap (max 50% of loss) across missed questions.
 */
export function distributeRecoveryShares(
  maxRecoverableMinutes: number,
  missedCount: number
): number[] {
  if (missedCount <= 0) return [];
  const cap = Math.max(0, Math.round(maxRecoverableMinutes));
  if (cap === 0) return Array(missedCount).fill(0);

  const base = Math.floor(cap / missedCount);
  const rem = cap % missedCount;
  return Array.from({ length: missedCount }, (_, idx) => base + (idx < rem ? 1 : 0));
}

/**
 * Awards recovered lost wager minutes directly (no weekly-curve reduction) during boss post-run breakdown.
 */
export function awardBossRecoveryMinutes(
  state: ViceCityGameState,
  districtId: ViceDistrictId,
  minutesToRecover: number,
  now: Date = new Date()
): { updatedState: ViceCityGameState; earnedMinutes: number } {
  const clean = Math.max(0, Math.round(minutesToRecover));
  if (clean === 0) {
    return { updatedState: state, earnedMinutes: 0 };
  }
  const district = getDistrictById(districtId);
  const tx = makeTx(
    'boss_recovery',
    clean,
    `Boss-Nachbesprechung gerettet: ${district.bossName}`,
    now
  );
  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + clean,
    respectXp: state.respectXp + 15,
    transactions: [tx, ...state.transactions].slice(0, 80),
    updatedAt: now.toISOString(),
  };
  return { updatedState, earnedMinutes: clean };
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

export function getPreviousDistrict(districtId: ViceDistrictId): ViceDistrict | null {
  const target = getDistrictById(districtId);
  return VICE_DISTRICTS.find((d) => d.order === target.order - 1) ?? null;
}

function hasLegacyProgressAtOrAfterDistrict(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): boolean {
  const target = getDistrictById(districtId);
  return VICE_DISTRICTS.some(
    (d) =>
      d.order >= target.order &&
      (Boolean(state.clearedBosses[d.id]) ||
        d.stepIds.some((stepId) => Boolean(state.clearedMissions[stepId])))
  );
}

function isPreviousDistrictFastTracked(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): boolean {
  const prev = getPreviousDistrict(districtId);
  if (!prev || prev.stepIds.length === 0) return false;
  return prev.stepIds.every((id) => Boolean(state.clearedMissions[id]?.fastTracked));
}

export function getDistrictAccessStatus(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): DistrictAccessStatus {
  const target = getDistrictById(districtId);
  if (target.order <= 1) return 'open';
  if (state.coachUnlockedDistricts?.[districtId]) return 'open';
  if (state.completedDistrictRecaps?.[districtId]) return 'open';
  if (hasLegacyProgressAtOrAfterDistrict(state, districtId)) return 'open';
  if (isPreviousDistrictFastTracked(state, districtId)) return 'open';
  const prev = getPreviousDistrict(districtId);
  if (prev && state.clearedBosses[prev.id]) return 'recap_required';
  return 'locked';
}

export function isDistrictPlayable(
  state: ViceCityGameState,
  districtId: ViceDistrictId
): boolean {
  return getDistrictAccessStatus(state, districtId) === 'open';
}

/**
 * Generates RECAP_RUN_LENGTH distinct Tier-2 questions from the previous district
 * for the "Weißt du noch?" Recap Gate before entering `targetDistrictId`.
 */
export function generateDistrictRecapQuestions(
  targetDistrictId: ViceDistrictId,
  seedOffset = 0
): MicroQuestion[] {
  const sourceDistrict = getPreviousDistrict(targetDistrictId) ?? getDistrictById(targetDistrictId);
  const pool = sourceDistrict.stepIds;
  if (pool.length === 0) return [];

  const pickedStepIds: string[] = [];
  const startIdx = Math.abs(seedOffset) % pool.length;
  const stride = Math.max(1, Math.floor(pool.length / RECAP_RUN_LENGTH));

  for (let i = 0; i < pool.length && pickedStepIds.length < RECAP_RUN_LENGTH; i++) {
    const candidate = pool[(startIdx + i * stride) % pool.length];
    if (!pickedStepIds.includes(candidate)) {
      pickedStepIds.push(candidate);
    }
  }
  for (let i = 0; i < pool.length && pickedStepIds.length < RECAP_RUN_LENGTH; i++) {
    const candidate = pool[(startIdx + i) % pool.length];
    if (!pickedStepIds.includes(candidate)) {
      pickedStepIds.push(candidate);
    }
  }
  while (pickedStepIds.length < RECAP_RUN_LENGTH) {
    pickedStepIds.push(pool[pickedStepIds.length % pool.length]);
  }

  return pickedStepIds.map((stepId, idx) => {
    const q = generateTieredMissionQuestions(stepId, 2, seedOffset + idx * 3, 1)[0];
    return {
      ...q,
      id: `recap-${targetDistrictId}-${idx}-${q.id}`,
    };
  });
}

/**
 * Evaluates a "Weißt du noch?" Recap Gate run.
 * - First pass (>= 2/3): permanently unlocks the target district, awards Respect XP + one-time +2 Min (weekly curve).
 * - Repeat pass: 0 Min, small Respect XP (+15).
 * - Fail (< 2/3): 0 Min (un-farmable), small effort Respect XP (+10), stays recap_required.
 */
export function evaluateDistrictRecap(
  state: ViceCityGameState,
  targetDistrictId: ViceDistrictId,
  correctCount: number,
  totalCount: number = RECAP_RUN_LENGTH,
  now: Date = new Date()
): DistrictRecapOutcome {
  const district = getDistrictById(targetDistrictId);
  const safeTotal = Math.max(1, totalCount);
  const passed = correctCount >= Math.min(RECAP_PASS_THRESHOLD, safeTotal);
  const existing = state.completedDistrictRecaps?.[targetDistrictId];
  const isFirstClear = passed && !existing;

  const weeklyBefore = getWeeklyEarnedMinutes(state, now);
  const weeklyMultiplier = getWeeklyCurveMultiplier(weeklyBefore);

  let earnedMinutes = 0;
  let respectEarned = 0;
  const updatedRecaps = { ...(state.completedDistrictRecaps ?? {}) };
  let transactions = state.transactions;

  if (isFirstClear) {
    earnedMinutes = applyWeeklyCurve(RECAP_BONUS_MINUTES, weeklyBefore);
    respectEarned = 60 + correctCount * 15;
    updatedRecaps[targetDistrictId] = {
      districtId: targetDistrictId,
      bestScore: correctCount,
      attempts: 1,
      completedAt: now.toISOString(),
    };
    transactions = [
      makeTx(
        'district_recap',
        earnedMinutes,
        `Weißt du noch? Recap: ${district.name} freigeschaltet`,
        now
      ),
      ...transactions,
    ].slice(0, 80);
  } else if (passed && existing) {
    earnedMinutes = 0;
    respectEarned = 15;
    updatedRecaps[targetDistrictId] = {
      ...existing,
      bestScore: Math.max(existing.bestScore, correctCount),
      attempts: existing.attempts + 1,
    };
  } else {
    earnedMinutes = 0;
    respectEarned = 10;
  }

  const updatedState: ViceCityGameState = {
    ...state,
    vaultMinutes: state.vaultMinutes + earnedMinutes,
    totalEarnedMinutes: state.totalEarnedMinutes + earnedMinutes,
    respectXp: state.respectXp + respectEarned,
    completedDistrictRecaps: updatedRecaps,
    transactions,
    updatedAt: now.toISOString(),
  };

  return {
    districtId: targetDistrictId,
    passed,
    isFirstClear,
    correctCount,
    totalCount: safeTotal,
    earnedMinutes,
    respectEarned,
    weeklyMultiplier,
    updatedState,
  };
}

/**
 * Coach action: Manually toggle a district unlock override (Districts 2-8).
 */
export function coachToggleDistrictUnlocked(
  state: ViceCityGameState,
  districtId: ViceDistrictId,
  now: Date = new Date()
): ViceCityGameState {
  const district = getDistrictById(districtId);
  if (district.order <= 1) return state;

  const updated = { ...(state.coachUnlockedDistricts ?? {}) };
  if (updated[districtId]) {
    delete updated[districtId];
  } else {
    updated[districtId] = true;
  }

  return {
    ...state,
    coachUnlockedDistricts: updated,
    updatedAt: now.toISOString(),
  };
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
  const nextStepId = getNextRecommendedStepId(state);
  const nextDistrict = getDistrictForStep(nextStepId);
  const access = getDistrictAccessStatus(state, nextDistrict.id);

  if (access === 'recap_required') {
    return { kind: 'recap', districtId: nextDistrict.id };
  }

  if (access === 'locked') {
    const recapDistrict = VICE_DISTRICTS.find(
      (d) => getDistrictAccessStatus(state, d.id) === 'recap_required'
    );
    if (recapDistrict) {
      return { kind: 'recap', districtId: recapDistrict.id };
    }
    for (const d of VICE_DISTRICTS) {
      if (getDistrictAccessStatus(state, d.id) === 'open') {
        const openStep = d.stepIds.find((id) => !state.clearedMissions[id]);
        if (openStep) {
          return { kind: 'mission', stepId: openStep };
        }
      }
    }
  }

  return { kind: 'mission', stepId: nextStepId };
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
