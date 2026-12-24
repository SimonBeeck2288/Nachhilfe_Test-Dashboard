import { getGoalById, getNextStepInGoal, getStepInGoal } from './goals';
import type { MicroAnswerResult, MicroGoalId, MicroQuestion, MicroStep, StudentMicroProgress } from './types';

/**
 * Formats seconds cleanly for display (e.g., "25 Sek." or "3:00 Min.").
 */
export function formatMicroSeconds(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) {
    return `${safe} Sek.`;
  }
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')} Min.`;
}

/**
 * Formats elapsed / target time as compact mm:ss (e.g. "0:18").
 */
export function formatClockMMSS(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Normalizes user answers so "3,5" and "3.5", extra spaces, or trailing units don't cause unfair errors.
 */
export function normalizeMicroAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u2212\u2013]/g, '-')
    .replace(/\s+/g, '')
    .replace(/^([+-]?\d+(?:[.,]\d+)?)(?:euro|eur|zehntel)$/, '$1')
    .replace(/€|cm²|cm|kg|g|m|min|°c|°/g, '')
    .replace(/\./g, ',');
}

export function isMicroAnswerCorrect(question: MicroQuestion, userAnswer: string): boolean {
  const normalized = normalizeMicroAnswer(userAnswer);
  if (!normalized) return false;
  const candidates = [question.correctAnswer, ...(question.acceptedAnswers ?? [])].map(normalizeMicroAnswer);
  if (candidates.includes(normalized)) return true;

  // Numeric equality fallback with optional tolerance (e.g., for rounded roots)
  const userNum = Number(normalized.replace(',', '.'));
  const correctNum = Number(normalizeMicroAnswer(question.correctAnswer).replace(',', '.'));
  if (!Number.isNaN(userNum) && !Number.isNaN(correctNum) && !question.correctAnswer.includes('/')) {
    const tol = question.numericTolerance ?? 1e-6;
    return Math.abs(userNum - correctNum) <= tol;
  }
  return false;
}

export function evaluateAnswerFluency(
  step: MicroStep,
  question: MicroQuestion,
  userAnswer: string,
  elapsedSeconds: number
): MicroAnswerResult {
  const targetSeconds = question.targetSeconds ?? step.targetSeconds;
  const isCorrect = isMicroAnswerCorrect(question, userAnswer);
  const isFluent = isCorrect && elapsedSeconds <= targetSeconds;
  return {
    questionId: question.id,
    stepId: step.id,
    stepTitle: step.title,
    prompt: question.prompt,
    userAnswer: userAnswer.trim(),
    correctAnswer: question.correctAnswer,
    isCorrect,
    isFluent,
    elapsedSeconds,
    targetSeconds,
  };
}

// ============================================================================
// 1. ADAPTIVE PLACEMENT ENGINE ("Was klappt schon sicher, wo starten wir?")
// ============================================================================

export type PlacementMode = 'coarse_to_fine' | 'step_by_step';
export type PlacementPhase = 'stage_probe' | 'atomic_zoom';
export type StallReason = 'accuracy' | 'fluency' | 'mixed';

export interface PlacementState {
  goalId: MicroGoalId;
  mode: PlacementMode;
  phase: PlacementPhase;
  currentStageIndex: number;
  currentStepIndex: number;
  questionIndexInStep: number;
  correctInStep: number;
  wrongInStep: number;
  masteredStepIds: string[];
  stalledStepId: string | null;
  stallReason: StallReason | null;
  history: MicroAnswerResult[];
  isFinished: boolean;
  totalAnswered: number;
  currentQuestion: MicroQuestion;
}

function getStageIndicesRange(goalId: MicroGoalId, stageIndex: number): { firstIndex: number; lastIndex: number } {
  const goal = getGoalById(goalId);
  const stage = goal.stages[stageIndex];
  if (!stage) {
    return { firstIndex: 0, lastIndex: Math.max(0, goal.steps.length - 1) };
  }
  const firstIndex = goal.steps.findIndex((s) => s.stageId === stage.id);
  let lastIndex = firstIndex;
  for (let i = firstIndex; i < goal.steps.length; i++) {
    if (goal.steps[i].stageId === stage.id) {
      lastIndex = i;
    }
  }
  return { firstIndex: Math.max(0, firstIndex), lastIndex: Math.max(0, lastIndex) };
}

export function createPlacementState(
  startStepIndex = 0,
  goalId: MicroGoalId = 'esa_basics',
  mode: PlacementMode = 'step_by_step'
): PlacementState {
  const goal = getGoalById(goalId);
  const safeIndex = Math.max(0, Math.min(startStepIndex, goal.steps.length - 1));
  const initialStep = goal.steps[safeIndex];
  const initialStageIndex = Math.max(
    0,
    goal.stages.findIndex((st) => st.id === initialStep.stageId)
  );

  if (mode === 'coarse_to_fine') {
    const { lastIndex } = getStageIndicesRange(goalId, initialStageIndex);
    const probeStep = goal.steps[lastIndex];
    return {
      goalId,
      mode: 'coarse_to_fine',
      phase: 'stage_probe',
      currentStageIndex: initialStageIndex,
      currentStepIndex: lastIndex,
      questionIndexInStep: 0,
      correctInStep: 0,
      wrongInStep: 0,
      masteredStepIds: [],
      stalledStepId: null,
      stallReason: null,
      history: [],
      isFinished: false,
      totalAnswered: 0,
      currentQuestion: probeStep.generateQuestion(0),
    };
  }

  return {
    goalId,
    mode: 'step_by_step',
    phase: 'atomic_zoom',
    currentStageIndex: initialStageIndex,
    currentStepIndex: safeIndex,
    questionIndexInStep: 0,
    correctInStep: 0,
    wrongInStep: 0,
    masteredStepIds: [],
    stalledStepId: null,
    stallReason: null,
    history: [],
    isFinished: false,
    totalAnswered: 0,
    currentQuestion: initialStep.generateQuestion(0),
  };
}

function computeStallReason(history: MicroAnswerResult[], stepId: string): StallReason {
  const stepEntries = history.filter((h) => h.stepId === stepId && !h.isFluent);
  if (stepEntries.length === 0) return 'accuracy';
  const allCorrectButSlow = stepEntries.every((h) => h.isCorrect && !h.isFluent);
  if (allCorrectButSlow) return 'fluency';
  const allIncorrect = stepEntries.every((h) => !h.isCorrect);
  if (allIncorrect) return 'accuracy';
  return 'mixed';
}

/**
 * Advances the placement check after an answer (or full MicroAnswerResult):
 * - In `coarse_to_fine` (`stage_probe`): 1 check question on the highest step of a stage.
 *   - Fluent (right & within target time) -> whole stage is mastered; jump to next stage's probe!
 *   - Not fluent (wrong or too slow) -> zoom into `atomic_zoom` at the FIRST step of this stage.
 * - In `atomic_zoom` / `step_by_step`:
 *   - 2 fluent answers on a step -> mastered, move to next atomic step (or back to next `stage_probe`).
 *   - 2 non-fluent answers on a step -> gentle stop! Exact learning unit found.
 */
export function advancePlacement(
  state: PlacementState,
  isFluentOrResult: boolean | MicroAnswerResult
): PlacementState {
  if (state.isFinished) return state;

  const isFluent = typeof isFluentOrResult === 'boolean' ? isFluentOrResult : isFluentOrResult.isFluent;
  const nextHistory =
    typeof isFluentOrResult === 'boolean' ? state.history : [...state.history, isFluentOrResult];

  const goal = getGoalById(state.goalId);
  const step = goal.steps[state.currentStepIndex];
  const nextTotalAnswered = state.totalAnswered + 1;

  // --- COARSE STAGE PROBE ---
  if (state.mode === 'coarse_to_fine' && state.phase === 'stage_probe') {
    const { firstIndex, lastIndex } = getStageIndicesRange(state.goalId, state.currentStageIndex);

    if (isFluent) {
      const stageStepIds = goal.steps.slice(firstIndex, lastIndex + 1).map((s) => s.id);
      const updatedMastered = Array.from(new Set([...state.masteredStepIds, ...stageStepIds]));
      const nextStageIndex = state.currentStageIndex + 1;

      if (nextStageIndex >= goal.stages.length) {
        return {
          ...state,
          masteredStepIds: updatedMastered,
          stalledStepId: null,
          stallReason: null,
          history: nextHistory,
          isFinished: true,
          totalAnswered: nextTotalAnswered,
        };
      }

      const nextRange = getStageIndicesRange(state.goalId, nextStageIndex);
      const probeStep = goal.steps[nextRange.lastIndex];
      return {
        ...state,
        phase: 'stage_probe',
        currentStageIndex: nextStageIndex,
        currentStepIndex: nextRange.lastIndex,
        questionIndexInStep: 0,
        correctInStep: 0,
        wrongInStep: 0,
        masteredStepIds: updatedMastered,
        history: nextHistory,
        totalAnswered: nextTotalAnswered,
        currentQuestion: probeStep.generateQuestion(0),
      };
    }

    // Zoom into the very first atomic step of this stage
    const zoomStartStep = goal.steps[firstIndex];
    return {
      ...state,
      phase: 'atomic_zoom',
      currentStepIndex: firstIndex,
      questionIndexInStep: 0,
      correctInStep: 0,
      wrongInStep: 0,
      history: nextHistory,
      totalAnswered: nextTotalAnswered,
      currentQuestion: zoomStartStep.generateQuestion(0),
    };
  }

  // --- ATOMIC STEP CHECK ---
  const nextCorrect = state.correctInStep + (isFluent ? 1 : 0);
  const nextWrong = state.wrongInStep + (isFluent ? 0 : 1);

  if (nextWrong >= 2) {
    return {
      ...state,
      correctInStep: nextCorrect,
      wrongInStep: nextWrong,
      stalledStepId: step.id,
      stallReason: computeStallReason(nextHistory, step.id),
      history: nextHistory,
      isFinished: true,
      totalAnswered: nextTotalAnswered,
    };
  }

  if (nextCorrect >= 2) {
    const updatedMastered = Array.from(new Set([...state.masteredStepIds, step.id]));
    const nextStepIndex = state.currentStepIndex + 1;

    if (nextStepIndex >= goal.steps.length) {
      return {
        ...state,
        correctInStep: nextCorrect,
        wrongInStep: nextWrong,
        masteredStepIds: updatedMastered,
        stalledStepId: null,
        stallReason: null,
        history: nextHistory,
        isFinished: true,
        totalAnswered: nextTotalAnswered,
      };
    }

    const nextStep = goal.steps[nextStepIndex];
    const nextStageIndex = Math.max(
      0,
      goal.stages.findIndex((st) => st.id === nextStep.stageId)
    );

    if (state.mode === 'coarse_to_fine' && nextStageIndex > state.currentStageIndex) {
      const nextRange = getStageIndicesRange(state.goalId, nextStageIndex);
      const probeStep = goal.steps[nextRange.lastIndex];
      return {
        ...state,
        phase: 'stage_probe',
        currentStageIndex: nextStageIndex,
        currentStepIndex: nextRange.lastIndex,
        questionIndexInStep: 0,
        correctInStep: 0,
        wrongInStep: 0,
        masteredStepIds: updatedMastered,
        history: nextHistory,
        totalAnswered: nextTotalAnswered,
        currentQuestion: probeStep.generateQuestion(0),
      };
    }

    return {
      ...state,
      phase: 'atomic_zoom',
      currentStageIndex: nextStageIndex,
      currentStepIndex: nextStepIndex,
      questionIndexInStep: 0,
      correctInStep: 0,
      wrongInStep: 0,
      masteredStepIds: updatedMastered,
      stalledStepId: null,
      stallReason: null,
      history: nextHistory,
      isFinished: false,
      totalAnswered: nextTotalAnswered,
      currentQuestion: nextStep.generateQuestion(0),
    };
  }

  const nextQIdx = state.questionIndexInStep + 1;
  return {
    ...state,
    questionIndexInStep: nextQIdx,
    correctInStep: nextCorrect,
    wrongInStep: nextWrong,
    history: nextHistory,
    totalAnswered: nextTotalAnswered,
    currentQuestion: step.generateQuestion(nextQIdx),
  };
}

export function applyPlacementResult(
  progress: StudentMicroProgress,
  placement: PlacementState
): StudentMicroProgress {
  const goalId = placement.goalId ?? progress.goalId ?? 'esa_basics';
  const goal = getGoalById(goalId);
  const now = new Date().toISOString();
  const nextStates = { ...progress.stepStates };

  for (const step of goal.steps) {
    if (placement.masteredStepIds.includes(step.id)) {
      nextStates[step.id] = {
        status: 'mastered',
        attempts: (nextStates[step.id]?.attempts ?? 0) + 1,
        masteredAt: nextStates[step.id]?.masteredAt ?? now,
      };
    } else if (placement.stalledStepId === step.id) {
      nextStates[step.id] = {
        status: 'current',
        attempts: (nextStates[step.id]?.attempts ?? 0) + 1,
      };
    } else if (nextStates[step.id]?.status !== 'mastered') {
      nextStates[step.id] = {
        status: 'upcoming',
        attempts: nextStates[step.id]?.attempts ?? 0,
      };
    }
  }

  const focusStepId =
    placement.stalledStepId ??
    goal.steps.find((s) => nextStates[s.id]?.status !== 'mastered')?.id ??
    goal.steps[goal.steps.length - 1].id;

  if (nextStates[focusStepId]?.status !== 'mastered') {
    nextStates[focusStepId] = {
      ...nextStates[focusStepId],
      status: 'current',
    };
  }

  return {
    ...progress,
    goalId,
    hasCompletedPlacement: true,
    currentFocusStepId: focusStepId,
    stepStates: nextStates,
    updatedAt: now,
  };
}

// ============================================================================
// 2. MINI-CHECK / WEEKLY CHECK-IN ENGINE ("Können wir weitergehen?")
// ============================================================================

export const WEEKLY_CHECKIN_LENGTH = 4;
export const WEEKLY_CHECKIN_PASS_THRESHOLD = 3;

export interface WeeklyCheckInOutcome {
  passed: boolean;
  score: number;
  correctCount?: number;
  total: number;
  completedStep: MicroStep;
  nextStep: MicroStep | null;
  updatedProgress: StudentMicroProgress;
}

export function generateWeeklyCheckInQuestions(
  stepId: string,
  seedOffset = 0,
  goalId: MicroGoalId = 'esa_basics'
): MicroQuestion[] {
  const goal = getGoalById(goalId);
  const step = getStepInGoal(goalId, stepId) ?? goal.steps[0];
  const questions: MicroQuestion[] = [];
  for (let i = 0; i < WEEKLY_CHECKIN_LENGTH; i++) {
    questions.push(step.generateQuestion(seedOffset + i));
  }
  return questions;
}

export function evaluateWeeklyCheckIn(
  progress: StudentMicroProgress,
  stepId: string,
  fluentCount: number,
  totalCount: number,
  goalId: MicroGoalId = progress.goalId ?? 'esa_basics',
  rawCorrectCount?: number
): WeeklyCheckInOutcome {
  const goal = getGoalById(goalId);
  const step = getStepInGoal(goalId, stepId) ?? goal.steps[0];
  const passed = fluentCount >= WEEKLY_CHECKIN_PASS_THRESHOLD;
  const now = new Date().toISOString();
  const nextStates = { ...progress.stepStates };

  const prevEntry = nextStates[step.id] ?? { status: 'current', attempts: 0 };

  if (passed) {
    nextStates[step.id] = {
      status: 'mastered',
      attempts: prevEntry.attempts + 1,
      lastScore: fluentCount,
      lastTotal: totalCount,
      masteredAt: now,
    };

    let nextStep = getNextStepInGoal(goalId, step.id) ?? null;
    while (nextStep && nextStates[nextStep.id]?.status === 'mastered') {
      nextStep = getNextStepInGoal(goalId, nextStep.id) ?? null;
    }

    if (nextStep) {
      nextStates[nextStep.id] = {
        ...(nextStates[nextStep.id] ?? { attempts: 0 }),
        status: 'current',
      };
    }

    const updatedProgress: StudentMicroProgress = {
      ...progress,
      goalId,
      hasCompletedPlacement: true,
      currentFocusStepId: nextStep ? nextStep.id : step.id,
      stepStates: nextStates,
      weeklyWins: [
        {
          id: `win_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          stepId: step.id,
          stepTitle: step.title,
          gradeLabel: step.gradeLabel,
          achievedAt: now,
          score: fluentCount,
          total: totalCount,
        },
        ...progress.weeklyWins,
      ],
      lastCheckInAt: now,
      updatedAt: now,
    };

    return {
      passed: true,
      score: fluentCount,
      correctCount: rawCorrectCount ?? fluentCount,
      total: totalCount,
      completedStep: step,
      nextStep,
      updatedProgress,
    };
  }

  nextStates[step.id] = {
    status: 'needs_practice',
    attempts: prevEntry.attempts + 1,
    lastScore: fluentCount,
    lastTotal: totalCount,
  };

  const updatedProgress: StudentMicroProgress = {
    ...progress,
    goalId,
    currentFocusStepId: step.id,
    stepStates: nextStates,
    lastCheckInAt: now,
    updatedAt: now,
  };

  return {
    passed: false,
    score: fluentCount,
    correctCount: rawCorrectCount ?? fluentCount,
    total: totalCount,
    completedStep: step,
    nextStep: null,
    updatedProgress,
  };
}

export function setManualFocusStep(
  progress: StudentMicroProgress,
  targetStepId: string,
  goalId: MicroGoalId = progress.goalId ?? 'esa_basics'
): StudentMicroProgress {
  const goal = getGoalById(goalId);
  const nextStates = { ...progress.stepStates };
  for (const step of goal.steps) {
    if (nextStates[step.id]?.status === 'current') {
      nextStates[step.id] = { ...nextStates[step.id], status: 'upcoming' };
    }
  }
  nextStates[targetStepId] = {
    ...(nextStates[targetStepId] ?? { attempts: 0 }),
    status: 'current',
  };
  return {
    ...progress,
    goalId,
    hasCompletedPlacement: true,
    currentFocusStepId: targetStepId,
    stepStates: nextStates,
    updatedAt: new Date().toISOString(),
  };
}

export function toggleStepMasteredManually(
  progress: StudentMicroProgress,
  targetStepId: string,
  goalId: MicroGoalId = progress.goalId ?? 'esa_basics'
): StudentMicroProgress {
  const goal = getGoalById(goalId);
  const now = new Date().toISOString();
  const nextStates = { ...progress.stepStates };
  const current = nextStates[targetStepId];
  const wasMastered = current?.status === 'mastered';

  nextStates[targetStepId] = {
    ...(current ?? { attempts: 0 }),
    status: wasMastered ? 'upcoming' : 'mastered',
    masteredAt: wasMastered ? undefined : now,
  };

  let nextFocusId = progress.currentFocusStepId;
  if (!wasMastered && targetStepId === progress.currentFocusStepId) {
    const nextUnmastered = goal.steps.find((s) => nextStates[s.id]?.status !== 'mastered');
    if (nextUnmastered) {
      nextFocusId = nextUnmastered.id;
      nextStates[nextFocusId] = { ...(nextStates[nextFocusId] ?? { attempts: 0 }), status: 'current' };
    }
  }

  return {
    ...progress,
    goalId,
    currentFocusStepId: nextFocusId,
    stepStates: nextStates,
    updatedAt: now,
  };
}

export function getMasteryStats(
  progress: StudentMicroProgress,
  goalId: MicroGoalId = progress.goalId ?? 'esa_basics'
): {
  masteredCount: number;
  totalCount: number;
  percent: number;
} {
  const goal = getGoalById(goalId);
  const totalCount = goal.steps.length;
  const masteredCount = goal.steps.filter((s) => progress.stepStates[s.id]?.status === 'mastered').length;
  return {
    masteredCount,
    totalCount,
    percent: Math.round((masteredCount / totalCount) * 100),
  };
}
