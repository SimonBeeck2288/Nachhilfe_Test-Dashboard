/* oxlint-disable react/only-export-components */
import { createContext, useContext, useState, useCallback, type ReactNode, useEffect } from 'react';
import type { StudentProfile, AccessibilitySettings, AccessibilityPreset } from '../types/student';
import { DEFAULT_ACCESSIBILITY_SETTINGS, DIRECT_REDUCED_SENSORY_SETTINGS } from '../types/student';
import type { TestSessionRecord, TopicBreakdownItem, CognitionStatsRecord } from '../types/history';
import type { CustomTestConfig } from '../types/config';
import type { AvatarConfig } from '../types/gamification';
import { saveSessionRecord } from '../utils/sessionHistory';
import { saveStudentProfile, updateStudentProfile } from '../utils/studentRoster';
import { computeAbComparisonMetrics } from '../utils/evaluation';

export type Subject = 'math' | 'english' | 'cognition' | 'warmup';
export type TestStatus = 'idle' | 'in_progress' | 'paused' | 'completed';
export type ActiveTestModule = 'warmup' | 'cognition' | 'level-proposal' | 'math' | 'english' | 'practice';

export interface AnswerRecord {
  questionId: string;
  topic: string;
  subject: Subject;
  isCorrect: boolean;
  timeTaken: number;
  usedExtraTime: boolean;
  pointsEarned?: number;
  difficultyLevel?: number;
  reactionTime?: number;
  questionText?: string;
  userAnswer?: string;
  correctAnswer?: string | string[];
  modeVariant?: 'standard' | 'direct';
}

export interface TestSessionState {
  currentStudent: StudentProfile | null;
  studentName: string;
  studentId?: string;
  sessionId?: string;
  testStatus: TestStatus;
  activeModule: ActiveTestModule | null;
  activeRoute: string | null;
  moduleElapsedSeconds: number;
  answers: AnswerRecord[];
  mathLevel: number;
  englishLevel: number;
  mathTheta?: number;
  englishTheta?: number;
  motivation?: number;
  favoriteSubject?: string;
  problemSubject?: string;
  stroopCalibratedLevel?: number;
  recommendedTimeMultiplier?: number;
  isSavedToHistory?: boolean;
  customTestConfig?: CustomTestConfig | null;
  avatarConfig: AvatarConfig;
  unlockedAccessories: string[];
  activeStreak: number;
  points: number;
  unlockedBadges: string[];
  pausePoolSeconds: number;
  isPaused: boolean;
  markedQuestionIds: string[];
  accessibilitySettings: AccessibilitySettings;
}

export interface TestSessionContextType {
  state: TestSessionState;
  currentStudent: StudentProfile | null;
  customTestConfig?: CustomTestConfig | null;
  selectStudent: (student: StudentProfile | null) => void;
  startSession: (
    nameOrStudent: string | StudentProfile,
    initialRoute?: string,
    initialModule?: ActiveTestModule,
    customConfig?: CustomTestConfig | null
  ) => void;
  updateMathLevel: (newLevel: number, theta?: number) => void;
  updateEnglishLevel: (newLevel: number, theta?: number) => void;
  setMathLevel: (newLevel: number, theta?: number) => void;
  setEnglishLevel: (newLevel: number, theta?: number) => void;
  setStroopCalibration: (calibratedLevel: number, timeMultiplier: number) => void;
  setWarmupData: (data: { motivation: number; favoriteSubject: string; problemSubject: string }) => void;
  setCustomTestConfig: (config: CustomTestConfig | null) => void;
  updateAvatarConfig: (config: AvatarConfig) => void;
  unlockAccessory: (accessoryId: string) => void;
  incrementStreak: () => void;
  resetStreak: () => void;
  addPoints: (amount: number) => void;
  unlockBadge: (badgeId: string) => void;
  togglePause: () => void;
  setIsPaused: (paused: boolean) => void;
  decrementPausePool: () => void;
  resetPausePool: () => void;
  toggleBookmarkQuestion: (questionId: string) => void;
  popLastAnswer: (subject: Subject) => AnswerRecord | null;
  setAccessibilitySettings: (
    settings: AccessibilitySettings | ((prev: AccessibilitySettings) => AccessibilitySettings)
  ) => void;
  setAccessibilityPreset: (preset: AccessibilityPreset) => void;
  setActiveTestProgress: (module: ActiveTestModule, route: string, elapsedSeconds?: number) => void;
  pauseTestSession: () => void;
  resumeTestSession: () => void;
  forfeitTestSession: () => void;
  finishTest: () => void;
  clearSession: () => void;
  saveSessionToHistory: () => TestSessionRecord | null;
}

const initialState: TestSessionState = {
  currentStudent: null,
  studentName: '',
  studentId: '',
  sessionId: '',
  testStatus: 'idle',
  activeModule: null,
  activeRoute: null,
  moduleElapsedSeconds: 0,
  answers: [],
  mathLevel: 1,
  englishLevel: 1,
  mathTheta: -3.0,
  englishTheta: -3.0,
  stroopCalibratedLevel: 1,
  recommendedTimeMultiplier: 1.0,
  isSavedToHistory: false,
  avatarConfig: { hatId: 'none', petId: 'none', themeId: 'default' },
  unlockedAccessories: ['none_hat', 'none_pet', 'default'],
  activeStreak: 0,
  points: 0,
  unlockedBadges: [],
  pausePoolSeconds: 90,
  isPaused: false,
  markedQuestionIds: [],
  accessibilitySettings: { ...DEFAULT_ACCESSIBILITY_SETTINGS },
};


const TestSessionContext = createContext<TestSessionContextType | undefined>(undefined);

export const TestSessionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<TestSessionState>(() => {
    try {
      const saved = localStorage.getItem('diagnosticSession');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...initialState,
          ...parsed,
          accessibilitySettings: parsed.accessibilitySettings
            ? { ...DEFAULT_ACCESSIBILITY_SETTINGS, ...parsed.accessibilitySettings }
            : { ...DEFAULT_ACCESSIBILITY_SETTINGS },
        };
      }
      return initialState;
    } catch {
      return initialState;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('diagnosticSession', JSON.stringify(state));
    } catch (err) {
      console.error('Failed to serialize diagnosticSession state:', err);
    }
  }, [state]);

  useEffect(() => {
    if (!state.isPaused) return;
    const interval = setInterval(() => {
      setState((prev) => {
        if (prev.pausePoolSeconds <= 1) {
          return { ...prev, pausePoolSeconds: 0, isPaused: false };
        }
        return { ...prev, pausePoolSeconds: prev.pausePoolSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [state.isPaused]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (state.accessibilitySettings?.reducedSensory) {
        document.documentElement.classList.add('reduced-sensory');
      } else {
        document.documentElement.classList.remove('reduced-sensory');
      }
    }
  }, [state.accessibilitySettings?.reducedSensory]);

  const selectStudent = useCallback((student: StudentProfile | null) => {
    if (!student) {
      setState((prev) => ({
        ...initialState,
        customTestConfig: prev.customTestConfig,
        accessibilitySettings: prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS },
      }));
      return;
    }

    setState((prev) => {
      const startingLvl = prev.customTestConfig?.startingLevel || 1;
      const initialTheta = startingLvl - 4;
      const studentSettings = student.accessibilitySettings
        ? { ...student.accessibilitySettings }
        : prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS };

      return {
        ...initialState,
        currentStudent: student,
        studentName: student.name,
        studentId: student.id,
        favoriteSubject: student.favoriteSubject || '',
        problemSubject: student.problemSubject || '',
        customTestConfig: prev.customTestConfig,
        mathLevel: startingLvl,
        englishLevel: startingLvl,
        mathTheta: initialTheta,
        englishTheta: initialTheta,
        answers: [],
        activeStreak: 0,
        points: 0,
        unlockedBadges: [],
        unlockedAccessories: initialState.unlockedAccessories,
        avatarConfig: initialState.avatarConfig,
        accessibilitySettings: studentSettings,
      };
    });
  }, []);

  const saveCurrentStudentProfile = useCallback((updates: Partial<StudentProfile>) => {
    setState((prev) => {
      if (!prev.currentStudent) {
        if (updates.name) {
          const created = saveStudentProfile({
            name: updates.name,
            gradeLevel: updates.gradeLevel || 5,
            favoriteSubject: updates.favoriteSubject || '',
            problemSubject: updates.problemSubject || '',
            notes: updates.notes || '',
            accessibilitySettings: updates.accessibilitySettings || prev.accessibilitySettings,
          });
          return {
            ...prev,
            currentStudent: created,
            studentName: created.name,
            studentId: created.id,
            accessibilitySettings: created.accessibilitySettings || prev.accessibilitySettings,
          };
        }
        return prev;
      }

      const updated = updateStudentProfile(prev.currentStudent.id, updates);
      if (updated) {
        return {
          ...prev,
          currentStudent: updated,
          studentName: updated.name,
          accessibilitySettings: updated.accessibilitySettings || prev.accessibilitySettings,
        };
      }
      return prev;
    });
  }, []);

  const setAccessibilitySettings = useCallback((
    settings: AccessibilitySettings | ((prev: AccessibilitySettings) => AccessibilitySettings)
  ) => {
    setState((prev) => {
      const nextSettings = typeof settings === 'function' ? settings(prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS }) : settings;
      return {
        ...prev,
        accessibilitySettings: nextSettings,
      };
    });
  }, []);

  const setAccessibilityPreset = useCallback((preset: 'standard' | 'direct_reduced_sensory') => {
    const nextSettings = preset === 'direct_reduced_sensory'
      ? { ...DIRECT_REDUCED_SENSORY_SETTINGS }
      : { ...DEFAULT_ACCESSIBILITY_SETTINGS };
    setAccessibilitySettings(nextSettings);
  }, [setAccessibilitySettings]);

  const setCustomTestConfig = useCallback((config: CustomTestConfig | null) => {
    setState((prev) => ({
      ...prev,
      customTestConfig: config,
      mathLevel: config?.startingLevel || prev.mathLevel,
      englishLevel: config?.startingLevel || prev.englishLevel,
      mathTheta: (config?.startingLevel || prev.mathLevel) - 4,
      englishTheta: (config?.startingLevel || prev.englishLevel) - 4,
    }));
  }, []);

  const startSession = useCallback((
    nameOrStudent: string | StudentProfile,
    initialRoute: string = '/warmup',
    initialModule: ActiveTestModule = 'warmup',
    customConfig?: CustomTestConfig | null
  ) => {
    const newSessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    setState((prev) => {
      const effectiveCustomConfig = customConfig !== undefined ? customConfig : prev.customTestConfig;
      const startingLvl = effectiveCustomConfig?.startingLevel || 1;
      const initialTheta = startingLvl - 4;

      if (typeof nameOrStudent === 'string') {
        const studentMatch = prev.currentStudent?.name === nameOrStudent ? prev.currentStudent : null;
        const effectiveSettings = studentMatch?.accessibilitySettings
          ? { ...studentMatch.accessibilitySettings }
          : prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS };

        return {
          ...initialState,
          sessionId: newSessionId,
          studentName: nameOrStudent,
          currentStudent: studentMatch,
          studentId: studentMatch ? studentMatch.id : 'guest',
          favoriteSubject: studentMatch?.favoriteSubject || '',
          problemSubject: studentMatch?.problemSubject || '',
          customTestConfig: effectiveCustomConfig,
          testStatus: 'in_progress',
          activeModule: initialModule,
          activeRoute: initialRoute,
          moduleElapsedSeconds: 0,
          mathLevel: startingLvl,
          englishLevel: startingLvl,
          mathTheta: initialTheta,
          englishTheta: initialTheta,
          answers: [],
          activeStreak: 0,
          points: 0,
          unlockedBadges: [],
          unlockedAccessories: initialState.unlockedAccessories,
          avatarConfig: initialState.avatarConfig,
          accessibilitySettings: effectiveSettings,
        };
      } else {
        const effectiveSettings = nameOrStudent.accessibilitySettings
          ? { ...nameOrStudent.accessibilitySettings }
          : prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS };

        return {
          ...initialState,
          sessionId: newSessionId,
          currentStudent: nameOrStudent,
          studentName: nameOrStudent.name,
          studentId: nameOrStudent.id,
          favoriteSubject: nameOrStudent.favoriteSubject || '',
          problemSubject: nameOrStudent.problemSubject || '',
          customTestConfig: effectiveCustomConfig,
          testStatus: 'in_progress',
          activeModule: initialModule,
          activeRoute: initialRoute,
          moduleElapsedSeconds: 0,
          mathLevel: startingLvl,
          englishLevel: startingLvl,
          mathTheta: initialTheta,
          englishTheta: initialTheta,
          answers: [],
          activeStreak: 0,
          points: 0,
          unlockedBadges: [],
          unlockedAccessories: initialState.unlockedAccessories,
          avatarConfig: initialState.avatarConfig,
          accessibilitySettings: effectiveSettings,
        };
      }
    });
  }, []);

  const setActiveTestProgress = useCallback((module: ActiveTestModule, route: string, elapsedSeconds?: number) => {
    setState((prev) => {
      if (prev.activeModule === module && prev.activeRoute === route && elapsedSeconds === undefined) {
        return prev;
      }
      return {
        ...prev,
        testStatus: prev.testStatus === 'completed' ? prev.testStatus : 'in_progress',
        activeModule: module,
        activeRoute: route,
        moduleElapsedSeconds: elapsedSeconds !== undefined ? elapsedSeconds : prev.moduleElapsedSeconds,
      };
    });
  }, []);

  const pauseTestSession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      testStatus: 'paused',
      isPaused: true,
    }));
  }, []);

  const resumeTestSession = useCallback(() => {
    setState((prev) => ({
      ...prev,
      testStatus: 'in_progress',
      isPaused: false,
    }));
  }, []);

  const forfeitTestSession = useCallback(() => {
    setState((prev) => ({
      ...initialState,
      currentStudent: prev.currentStudent,
      studentName: prev.studentName,
      studentId: prev.studentId,
      customTestConfig: prev.customTestConfig,
      accessibilitySettings: prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS },
      testStatus: 'idle',
      activeModule: null,
      activeRoute: null,
      moduleElapsedSeconds: 0,
    }));
    try {
      localStorage.removeItem('diagnosticSession');
    } catch (err) {
      console.error('Failed to remove diagnosticSession:', err);
    }
  }, []);

  const recordAnswer = useCallback((answer: AnswerRecord) => {
    setState((prev) => {
      const pointsEarned = answer.pointsEarned !== undefined ? answer.pointsEarned : (answer.isCorrect ? 100 : 0);
      const newPoints = (prev.points || 0) + pointsEarned;
      const newStreak = answer.isCorrect ? (prev.activeStreak || 0) + 1 : 0;
      const newUnlockedBadges = [...(prev.unlockedBadges || [])];

      // Automatic badge checking
      if (!newUnlockedBadges.includes('first_step')) {
        newUnlockedBadges.push('first_step');
      }

      if (answer.isCorrect && answer.subject === 'math') {
        const mathCorrect = prev.answers.filter((a) => a.subject === 'math' && a.isCorrect).length + 1;
        if (mathCorrect >= 5 && !newUnlockedBadges.includes('math_whiz')) {
          newUnlockedBadges.push('math_whiz');
        }
      }

      if (answer.isCorrect && answer.subject === 'english') {
        const englishCorrect = prev.answers.filter((a) => a.subject === 'english' && a.isCorrect).length + 1;
        if (englishCorrect >= 5 && !newUnlockedBadges.includes('vocab_master')) {
          newUnlockedBadges.push('vocab_master');
        }
      }

      if (answer.subject === 'cognition' && !newUnlockedBadges.includes('fast_thinker')) {
        newUnlockedBadges.push('fast_thinker');
      }

      if (newStreak >= 3 && !newUnlockedBadges.includes('streak_master')) {
        newUnlockedBadges.push('streak_master');
      }

      if (newPoints >= 300 && !newUnlockedBadges.includes('star_student')) {
        newUnlockedBadges.push('star_student');
      }

      return {
        ...prev,
        answers: [...prev.answers, { ...answer, pointsEarned }],
        points: newPoints,
        activeStreak: newStreak,
        unlockedBadges: newUnlockedBadges,
      };
    });
  }, []);

  const updateAvatarConfig = useCallback((config: AvatarConfig) => {
    setState((prev) => ({
      ...prev,
      avatarConfig: config,
    }));
  }, []);

  const unlockAccessory = useCallback((accessoryId: string) => {
    setState((prev) => ({
      ...prev,
      unlockedAccessories: prev.unlockedAccessories?.includes(accessoryId)
        ? prev.unlockedAccessories
        : [...(prev.unlockedAccessories || []), accessoryId],
    }));
  }, []);

  const incrementStreak = useCallback(() => {
    setState((prev) => ({ ...prev, activeStreak: (prev.activeStreak || 0) + 1 }));
  }, []);

  const resetStreak = useCallback(() => {
    setState((prev) => ({ ...prev, activeStreak: 0 }));
  }, []);

  const addPoints = useCallback((amount: number) => {
    setState((prev) => ({ ...prev, points: (prev.points || 0) + amount }));
  }, []);

  const unlockBadge = useCallback((badgeId: string) => {
    setState((prev) => ({
      ...prev,
      unlockedBadges: prev.unlockedBadges?.includes(badgeId)
        ? prev.unlockedBadges
        : [...(prev.unlockedBadges || []), badgeId],
    }));
  }, []);

  const updateMathLevel = useCallback((newLevel: number, theta?: number) => {
    setState((prev) => ({
      ...prev,
      mathLevel: newLevel,
      mathTheta: theta !== undefined ? theta : newLevel - 4,
    }));
  }, []);

  const updateEnglishLevel = useCallback((newLevel: number, theta?: number) => {
    setState((prev) => ({
      ...prev,
      englishLevel: newLevel,
      englishTheta: theta !== undefined ? theta : newLevel - 4,
    }));
  }, []);

  const setMathLevel = useCallback((newLevel: number, theta?: number) => {
    setState((prev) => ({
      ...prev,
      mathLevel: newLevel,
      mathTheta: theta !== undefined ? theta : newLevel - 4,
    }));
  }, []);

  const setEnglishLevel = useCallback((newLevel: number, theta?: number) => {
    setState((prev) => ({
      ...prev,
      englishLevel: newLevel,
      englishTheta: theta !== undefined ? theta : newLevel - 4,
    }));
  }, []);

  const setStroopCalibration = useCallback((calibratedLevel: number, timeMultiplier: number) => {
    const calibratedTheta = calibratedLevel - 4;
    setState((prev) => ({
      ...prev,
      stroopCalibratedLevel: calibratedLevel,
      recommendedTimeMultiplier: timeMultiplier,
      mathLevel: calibratedLevel,
      englishLevel: calibratedLevel,
      mathTheta: calibratedTheta,
      englishTheta: calibratedTheta,
    }));
  }, []);

  const setWarmupData = useCallback((data: { motivation: number; favoriteSubject: string; problemSubject: string }) => {
    setState((prev) => ({
      ...prev,
      motivation: data.motivation,
      favoriteSubject: data.favoriteSubject,
      problemSubject: data.problemSubject,
    }));
  }, []);

  const togglePause = useCallback(() => {
    setState((prev) => {
      if (!prev.isPaused && prev.pausePoolSeconds <= 0) return prev;
      return { ...prev, isPaused: !prev.isPaused };
    });
  }, []);

  const setIsPaused = useCallback((paused: boolean) => {
    setState((prev) => {
      if (paused && prev.pausePoolSeconds <= 0) return prev;
      return { ...prev, isPaused: paused };
    });
  }, []);

  const decrementPausePool = useCallback(() => {
    setState((prev) => {
      if (prev.pausePoolSeconds <= 1) {
        return { ...prev, pausePoolSeconds: 0, isPaused: false };
      }
      return { ...prev, pausePoolSeconds: prev.pausePoolSeconds - 1 };
    });
  }, []);

  const resetPausePool = useCallback(() => {
    setState((prev) => ({ ...prev, pausePoolSeconds: 90, isPaused: false }));
  }, []);

  const toggleBookmarkQuestion = useCallback((questionId: string) => {
    setState((prev) => {
      const current = prev.markedQuestionIds || [];
      const isMarked = current.includes(questionId);
      const updated = isMarked
        ? current.filter((id) => id !== questionId)
        : [...current, questionId];
      return { ...prev, markedQuestionIds: updated };
    });
  }, []);

  const popLastAnswer = useCallback((subject: Subject): AnswerRecord | null => {
    let popped: AnswerRecord | null = null;
    setState((prev) => {
      const answers = prev.answers || [];
      let lastIdx = -1;
      for (let i = answers.length - 1; i >= 0; i--) {
        if (answers[i].subject === subject) {
          lastIdx = i;
          break;
        }
      }
      if (lastIdx === -1) return prev;
      popped = answers[lastIdx];
      const newAnswers = answers.filter((_, idx) => idx !== lastIdx);

      const pointsToSubtract = popped.pointsEarned !== undefined
        ? popped.pointsEarned
        : (popped.isCorrect ? 100 : 0);
      const newPoints = Math.max(0, (prev.points || 0) - pointsToSubtract);

      let newStreak = 0;
      for (let i = newAnswers.length - 1; i >= 0; i--) {
        if (newAnswers[i].isCorrect) {
          newStreak++;
        } else {
          break;
        }
      }

      return {
        ...prev,
        answers: newAnswers,
        points: newPoints,
        activeStreak: newStreak,
      };
    });
    return popped;
  }, []);

  const saveSessionToHistory = useCallback((): TestSessionRecord | null => {
    if (state.answers.length === 0) return null;

    const correctAnswers = state.answers.filter((a) => a.isCorrect).length;

    const topicsMap: Record<string, { topic: string; correct: number; total: number; totalTime: number }> = {};
    state.answers.forEach((a) => {
      if (!a.topic) return;
      if (!topicsMap[a.topic]) {
        topicsMap[a.topic] = { topic: a.topic, correct: 0, total: 0, totalTime: 0 };
      }
      topicsMap[a.topic].total += 1;
      if (a.isCorrect) topicsMap[a.topic].correct += 1;
      topicsMap[a.topic].totalTime += a.timeTaken;
    });

    const topicBreakdown: TopicBreakdownItem[] = Object.values(topicsMap).map((t) => ({
      topic: t.topic,
      correct: t.correct,
      total: t.total,
      accuracy: t.correct / t.total,
      avgTime: t.totalTime / t.total,
    }));

    const cogAnswers = state.answers.filter((a) => a.subject === 'cognition');
    let cognitionStats: CognitionStatsRecord | null = null;
    if (cogAnswers.length > 0) {
      const cogCorrect = cogAnswers.filter((a) => a.isCorrect).length;
      const avgReactionTime = cogAnswers.reduce((acc, curr) => acc + (curr.reactionTime || 0), 0) / cogAnswers.length;
      cognitionStats = {
        correct: cogCorrect,
        total: cogAnswers.length,
        accuracy: cogCorrect / cogAnswers.length,
        avgReactionTime,
      };
    }

    const abComparisonMetrics = computeAbComparisonMetrics(state.answers);

    const record: TestSessionRecord = {
      sessionId: state.sessionId || `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      studentId: state.studentId || state.currentStudent?.id || 'guest',
      studentName: state.studentName || state.currentStudent?.name || 'Unbekannt',
      date: new Date().toISOString(),
      subject: 'Mathematik & Englisch',
      mathLevelReached: state.mathLevel,
      englishLevelReached: state.englishLevel,
      score: correctAnswers,
      totalQuestions: state.answers.length,
      topicBreakdown,
      cognitionStats,
      abComparisonMetrics: abComparisonMetrics || undefined,
      answers: state.answers,
      motivation: state.motivation,
      favoriteSubject: state.favoriteSubject,
      problemSubject: state.problemSubject,
      notes: state.currentStudent?.notes,
      markedQuestionIds: state.markedQuestionIds || [],
      accessibilitySettings: state.accessibilitySettings
        ? { ...state.accessibilitySettings }
        : { ...DEFAULT_ACCESSIBILITY_SETTINGS },
    };

    saveSessionRecord(record);

    setState((prev) => ({
      ...prev,
      sessionId: record.sessionId,
      isSavedToHistory: true,
      testStatus: 'completed',
      activeModule: null,
      activeRoute: null,
    }));

    return record;
  }, [state]);

  const finishTest = useCallback(() => {
    saveSessionToHistory();
  }, [saveSessionToHistory]);

  const clearSession = useCallback(() => {
    setState((prev) => ({
      ...initialState,
      customTestConfig: prev.customTestConfig,
      accessibilitySettings: prev.accessibilitySettings || { ...DEFAULT_ACCESSIBILITY_SETTINGS },
    }));
    try {
      localStorage.removeItem('diagnosticSession');
    } catch (err) {
      console.error('Failed to remove diagnosticSession:', err);
    }
  }, []);

  return (
    <TestSessionContext.Provider
      value={{
        state,
        currentStudent: state.currentStudent,
        customTestConfig: state.customTestConfig,
        selectStudent,
        saveCurrentStudentProfile,
        startSession,
        recordAnswer,
        updateMathLevel,
        updateEnglishLevel,
        setMathLevel,
        setEnglishLevel,
        setStroopCalibration,
        setWarmupData,
        setCustomTestConfig,
        updateAvatarConfig,
        unlockAccessory,
        incrementStreak,
        resetStreak,
        addPoints,
        unlockBadge,
        togglePause,
        setIsPaused,
        decrementPausePool,
        resetPausePool,
        toggleBookmarkQuestion,
        popLastAnswer,
        setAccessibilitySettings,
        setAccessibilityPreset,
        setActiveTestProgress,
        pauseTestSession,
        resumeTestSession,
        forfeitTestSession,
        finishTest,
        clearSession,
        saveSessionToHistory,
      }}
    >
      {children}
    </TestSessionContext.Provider>
  );
};

export const useTestSession = () => {
  const context = useContext(TestSessionContext);
  if (context === undefined) {
    throw new Error('useTestSession must be used within a TestSessionProvider');
  }
  return context;
};

