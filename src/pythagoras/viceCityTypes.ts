import type { MicroQuestion } from '../microsteps/types';

export type MissionTier = 1 | 2 | 3 | 4;

export type ViceDistrictId =
  | 'py_grundlagen'
  | 'vc_komma_neg'
  | 'py_quadrate'
  | 'py_wurzeln'
  | 'py_gleichungen'
  | 'py_dreiecke'
  | 'py_kern'
  | 'py_alltag';

export interface ViceDistrict {
  id: ViceDistrictId;
  order: number;
  name: string;
  tagline: string;
  accentColor: string;
  imagePath: string;
  chapterTitle: string;
  storyHook: string;
  bossStoryIntro: string;
  bossStoryOutro: string;
  missionBaseMinutes: number;
  bossId: string;
  bossName: string;
  bossSubtitle: string;
  bossBaseMinutes: number;
  stepIds: string[];
}

export interface ViceMissionMeta {
  stepId: string;
  codename: string;
  heistContext: string;
  proTip: string;
  speaker: 'Rico' | 'Sora';
  storyIntro: string;
  storyOutro: string;
  sceneBadge: string;
}

export interface RespectRank {
  id: string;
  title: string;
  minXp: number;
  accentColor: string;
}

export type VaultTransactionType =
  | 'mission_clear'
  | 'clean_sweep'
  | 'mission_replay'
  | 'effort_retry'
  | 'breakdown_bonus'
  | 'boss_clear'
  | 'boss_replay'
  | 'calibration'
  | 'redeem'
  | 'coach_adjust';

export interface VaultTransaction {
  id: string;
  timestamp: string;
  type: VaultTransactionType;
  minutes: number;
  label: string;
  stepId?: string;
}

export interface MissionClearRecord {
  stepId: string;
  bestScore: number;
  cleanSweepClaimed: boolean;
  fastTracked?: boolean;
  attempts: number;
  clearedAt: string;
}

export interface BossClearRecord {
  districtId: ViceDistrictId;
  bestScore: number;
  attempts: number;
  clearedAt: string;
}

export interface RecentMistakeRecord {
  stepId: string;
  codename: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  timestamp: string;
}

export interface ViceCityGameState {
  studentId: string;
  studentName: string;
  vaultMinutes: number;
  totalEarnedMinutes: number;
  totalRedeemedMinutes: number;
  respectXp: number;
  bestCombo: number;
  clearedMissions: Record<string, MissionClearRecord>;
  clearedBosses: Record<string, BossClearRecord>;
  missionTiers: Record<string, MissionTier>;
  consecutiveFailsByStep: Record<string, number>;
  recentMistakes: RecentMistakeRecord[];
  calibrationRewardClaimed: boolean;
  calmFx: boolean;
  transactions: VaultTransaction[];
  updatedAt: string;
}

export interface BreakdownStep {
  label: string;
  prompt: string;
  answer: string;
  acceptedAnswers?: string[];
  hint: string;
}

export interface TaskBreakdown {
  originalPrompt: string;
  title: string;
  steps: BreakdownStep[];
  whyItWorks: string;
}

export interface RunQuestionOutcome {
  question: MicroQuestion;
  userAnswer: string;
  isCorrect: boolean;
  elapsedSeconds: number;
  proTip: string;
}

export interface MissionRunOutcome {
  stepId: string;
  tier: MissionTier;
  nextTier: MissionTier;
  isStagnating: boolean;
  consecutiveFails: number;
  passed: boolean;
  isFirstClear: boolean;
  isCleanSweep: boolean;
  earnedMinutes: number;
  cleanSweepMinutes: number;
  totalLootMinutes: number;
  respectEarned: number;
  weeklyMultiplier: number;
  activeMinutesCounted: number;
  updatedState: ViceCityGameState;
}

export interface BossRunOutcome {
  districtId: ViceDistrictId;
  passed: boolean;
  isFirstClear: boolean;
  earnedMinutes: number;
  respectEarned: number;
  weeklyMultiplier: number;
  activeMinutesCounted: number;
  updatedState: ViceCityGameState;
}

export type NextRecommendedAction =
  | { kind: 'boss'; districtId: ViceDistrictId }
  | { kind: 'mission'; stepId: string };
