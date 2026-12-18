import { getGoalById } from './goals';
import type { MicroGoalId, StudentMicroProgress, TutorSessionNote, WeeklyWinRecord } from './types';

const STORAGE_KEY = 'microsteps_progress_v1';

let memoryStore: Record<string, StudentMicroProgress> = {};

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const test = '__ms_test__';
      window.localStorage.setItem(test, '1');
      window.localStorage.removeItem(test);
      return window.localStorage;
    }
  } catch {
    // Fallback to memory store
  }
  return null;
}

function readAll(): Record<string, StudentMicroProgress> {
  const storage = getStorage();
  if (!storage) return { ...memoryStore };
  try {
    const raw = storage.getItem(STORAGE_KEY);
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

function writeAll(map: Record<string, StudentMicroProgress>): void {
  memoryStore = { ...map };
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore quota error
  }
}

function getStorageRecordKey(studentId: string, goalId: MicroGoalId): string {
  // Keep legacy key format for 'esa_basics' so existing progress stays intact
  return goalId === 'esa_basics' ? studentId : `${studentId}::${goalId}`;
}

export function createInitialProgress(
  studentId: string,
  studentName: string,
  goalId: MicroGoalId = 'esa_basics'
): StudentMicroProgress {
  const goal = getGoalById(goalId);
  const stepStates: StudentMicroProgress['stepStates'] = {};
  for (const step of goal.steps) {
    stepStates[step.id] = {
      status: step.order === 1 ? 'current' : 'upcoming',
      attempts: 0,
    };
  }
  return {
    studentId,
    studentName,
    goalId,
    hasCompletedPlacement: false,
    currentFocusStepId: goal.steps[0].id,
    stepStates,
    weeklyWins: [],
    tutorNotes: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadStudentMicroProgress(
  studentId: string,
  studentName: string,
  goalId: MicroGoalId = 'esa_basics'
): StudentMicroProgress {
  const all = readAll();
  const key = getStorageRecordKey(studentId, goalId);
  const existing = all[key];
  if (!existing) {
    return createInitialProgress(studentId, studentName, goalId);
  }
  const goal = getGoalById(goalId);
  const mergedStates = { ...existing.stepStates };
  for (const step of goal.steps) {
    if (!mergedStates[step.id]) {
      mergedStates[step.id] = { status: 'upcoming', attempts: 0 };
    }
  }
  return {
    ...existing,
    goalId,
    studentName: studentName || existing.studentName,
    stepStates: mergedStates,
  };
}

export function saveStudentMicroProgress(
  progress: StudentMicroProgress,
  goalId: MicroGoalId = progress.goalId ?? 'esa_basics'
): StudentMicroProgress {
  const all = readAll();
  const key = getStorageRecordKey(progress.studentId, goalId);
  const updated: StudentMicroProgress = {
    ...progress,
    goalId,
    updatedAt: new Date().toISOString(),
  };
  all[key] = updated;
  writeAll(all);
  return updated;
}

export function resetStudentMicroProgress(
  studentId: string,
  studentName: string,
  goalId: MicroGoalId = 'esa_basics'
): StudentMicroProgress {
  const fresh = createInitialProgress(studentId, studentName, goalId);
  return saveStudentMicroProgress(fresh, goalId);
}

export function addTutorNote(
  progress: StudentMicroProgress,
  stepId: string,
  stepTitle: string,
  text: string
): StudentMicroProgress {
  const trimmed = text.trim();
  if (!trimmed) return progress;
  const note: TutorSessionNote = {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString(),
    stepId,
    stepTitle,
    text: trimmed,
  };
  return saveStudentMicroProgress({
    ...progress,
    tutorNotes: [note, ...progress.tutorNotes],
  });
}

export function appendWeeklyWin(
  progress: StudentMicroProgress,
  win: Omit<WeeklyWinRecord, 'id' | 'achievedAt'>
): StudentMicroProgress {
  const record: WeeklyWinRecord = {
    ...win,
    id: `win_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    achievedAt: new Date().toISOString(),
  };
  return saveStudentMicroProgress({
    ...progress,
    weeklyWins: [record, ...progress.weeklyWins],
  });
}
