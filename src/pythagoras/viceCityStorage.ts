import { loadStudentMicroProgress, saveStudentMicroProgress } from '../microsteps/storage';
import { getNextStepInGoal } from '../microsteps/goals';
import type { ViceCityGameState } from './viceCityTypes';

const VICE_STORAGE_KEY = 'vice_city_pythagoras_v1';
const COACH_PIN_STORAGE_KEY = 'vice_city_coach_pin_hash_v1';

let memoryStore: Record<string, ViceCityGameState> = {};
let memoryPinHash = '';

/**
 * Simple salted deterministic hash so the Coach PIN is not stored in plain text in localStorage.
 */
function hashCoachPin(rawPin: string): string {
  const input = `vc_coach_salt_90::${rawPin.trim()}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function hasCoachPin(): boolean {
  const storage = getStorage();
  const stored = storage ? storage.getItem(COACH_PIN_STORAGE_KEY) : memoryPinHash;
  return Boolean(stored && stored.trim().length > 0);
}

export function setCoachPin(newPin: string): boolean {
  const clean = newPin.trim();
  if (clean.length < 3) return false;
  const hashed = hashCoachPin(clean);
  memoryPinHash = hashed;
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(COACH_PIN_STORAGE_KEY, hashed);
    } catch {
      // ignore
    }
  }
  return true;
}

export function verifyCoachPin(candidate: string): boolean {
  const storage = getStorage();
  const stored = storage ? storage.getItem(COACH_PIN_STORAGE_KEY) : memoryPinHash;
  if (!stored) return false;
  return hashCoachPin(candidate) === stored;
}

export function clearCoachPin(): void {
  memoryPinHash = '';
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(COACH_PIN_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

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
    completedDistrictRecaps: {},
    coachUnlockedDistricts: {},
    spacedRepetition: {},
    debugDayOffset: 0,
    districtEarnedMinutes: {},
    preparedBossEquipment: {},
    missionTiers: {},
    consecutiveFailsByStep: {},
    recentMistakes: [],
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
    completedDistrictRecaps: existing.completedDistrictRecaps ?? {},
    coachUnlockedDistricts: existing.coachUnlockedDistricts ?? {},
    spacedRepetition: existing.spacedRepetition ?? {},
    debugDayOffset: typeof existing.debugDayOffset === 'number' ? existing.debugDayOffset : 0,
    districtEarnedMinutes: existing.districtEarnedMinutes ?? {},
    preparedBossEquipment: existing.preparedBossEquipment ?? {},
    missionTiers: existing.missionTiers ?? {},
    consecutiveFailsByStep: existing.consecutiveFailsByStep ?? {},
    recentMistakes: Array.isArray(existing.recentMistakes) ? existing.recentMistakes : [],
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
