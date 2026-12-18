import { loadStudentMicroProgress, saveStudentMicroProgress } from '../microsteps/storage';
import { getNextStepInGoal } from '../microsteps/goals';
import type { ViceCityGameState } from './viceCityTypes';

const VICE_STORAGE_KEY = 'vice_city_pythagoras_v1';

let memoryStore: Record<string, ViceCityGameState> = {};

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const test = '__vc_test__';
      window.localStorage.setItem(test, '1');
      window.localStorage.removeItem(test);
      return window.localStorage;
    }
  } catch {
    // Fallback to memory store
  }
  return null;
}

function readAll(): Record<string, ViceCityGameState> {
  const storage = getStorage();
  if (!storage) return { ...memoryStore };
  try {
    const raw = storage.getItem(VICE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return {};
}

function writeAll(map: Record<string, ViceCityGameState>): void {
  memoryStore = { ...map };
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(VICE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota error
  }
}

export function createInitialViceCityState(
  studentId: string,
  studentName: string,
  defaultCalmFx = false
): ViceCityGameState {
  return {
    studentId,
    studentName,
    vaultMinutes: 0,
    totalEarnedMinutes: 0,
    totalRedeemedMinutes: 0,
    respectXp: 0,
    bestCombo: 0,
    clearedMissions: {},
    clearedBosses: {},
    calibrationRewardClaimed: false,
    calmFx: defaultCalmFx,
    transactions: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadViceCityState(
  studentId: string,
  studentName: string,
  defaultCalmFx = false
): ViceCityGameState {
  const all = readAll();
  const existing = all[studentId];
  if (!existing) {
    return createInitialViceCityState(studentId, studentName, defaultCalmFx);
  }
  return {
    ...existing,
    studentName: studentName || existing.studentName,
    clearedMissions: existing.clearedMissions ?? {},
    clearedBosses: existing.clearedBosses ?? {},
    transactions: Array.isArray(existing.transactions) ? existing.transactions : [],
    calmFx: typeof existing.calmFx === 'boolean' ? existing.calmFx : defaultCalmFx,
  };
}

export function saveViceCityState(state: ViceCityGameState): ViceCityGameState {
  const all = readAll();
  const updated: ViceCityGameState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  all[state.studentId] = updated;
  writeAll(all);
  return updated;
}

export function resetViceCityState(
  studentId: string,
  studentName: string,
  defaultCalmFx = false
): ViceCityGameState {
  const fresh = createInitialViceCityState(studentId, studentName, defaultCalmFx);
  return saveViceCityState(fresh);
}

/**
 * Keeps classic StudentMicroProgress ('pythagoras') synchronized when steps are cleared in Vice City.
 */
export function syncClearedStepsToMicroProgress(
  studentId: string,
  studentName: string,
  clearedStepIds: string[]
): void {
  if (clearedStepIds.length === 0) return;
  const micro = loadStudentMicroProgress(studentId, studentName, 'pythagoras');
  const nextStates = { ...micro.stepStates };
  const now = new Date().toISOString();

  for (const stepId of clearedStepIds) {
    const prev = nextStates[stepId] ?? { status: 'upcoming', attempts: 0 };
    nextStates[stepId] = {
      ...prev,
      status: 'mastered',
      masteredAt: prev.masteredAt ?? now,
    };
  }

  let focusStepId = micro.currentFocusStepId;
  if (clearedStepIds.includes(focusStepId)) {
    const nextStep = getNextStepInGoal('pythagoras', focusStepId);
    if (nextStep) {
      focusStepId = nextStep.id;
      if (nextStates[focusStepId]?.status !== 'mastered') {
        nextStates[focusStepId] = {
          ...(nextStates[focusStepId] ?? { attempts: 0 }),
          status: 'current',
        };
      }
    }
  }

  saveStudentMicroProgress(
    {
      ...micro,
      stepStates: nextStates,
      currentFocusStepId: focusStepId,
    },
    'pythagoras'
  );
}
