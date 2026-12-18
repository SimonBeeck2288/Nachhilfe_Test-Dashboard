export interface AbTwinQuestion {
  id: string;
  variant: 'standard' | 'direct';
  text: string;
  storyContext?: string;
  type: 'input' | 'multiple-choice';
  options?: string[];
  correctAnswer: string | string[];
  timeLimit: number;
}

export interface AbTwinPair {
  pairId: string;
  topic: string;
  subject: 'math' | 'english';
  level: number;
  conceptDescription: string;
  standard: AbTwinQuestion;
  direct: AbTwinQuestion;
}

export interface AbQuestionResult {
  questionId: string;
  pairId: string;
  topic: string;
  subject: 'math' | 'english';
  level: number;
  variant: 'standard' | 'direct';
  text: string;
  userAnswer: string;
  correctAnswer: string | string[];
  isCorrect: boolean;
  timeTaken: number;
  answeredAtTimestamp: number;
}

export interface AbPairResult {
  pairId: string;
  topic: string;
  subject: 'math' | 'english';
  level: number;
  conceptDescription: string;
  standard?: AbQuestionResult;
  direct?: AbQuestionResult;
  pairOutcome?: 'both_correct' | 'both_incorrect' | 'mixed';
}

export interface LevelProgressionStep {
  pairId: string;
  topic: string;
  previousLevel: number;
  newLevel: number;
  reason: string;
  outcome: 'both_correct' | 'both_incorrect' | 'mixed';
  timestamp: number;
}

export interface AttentionAnalysis {
  firstHalfAccuracy: number;
  firstHalfAvgTime: number;
  secondHalfAccuracy: number;
  secondHalfAvgTime: number;
  accuracyDeltaPercent: number;
  textFatigueObservation: string;
}

export interface AbTestSummary {
  standardTotal: number;
  standardCorrect: number;
  standardAccuracy: number;
  standardAvgTime: number;

  directTotal: number;
  directCorrect: number;
  directAccuracy: number;
  directAvgTime: number;

  accuracyGainPercent: number;
  speedupSeconds: number;
  speedupPercent: number;

  startingLevel: number;
  adaptedLevel: number;
  levelProgression?: LevelProgressionStep[];

  attentionAnalysis?: AttentionAnalysis;

  verdict: 'recommend_direct' | 'recommend_standard' | 'neutral';
  verdictTitle: string;
  verdictDescription: string;
}

export interface AbTestSessionRecord {
  id: string;
  timestamp: string;
  studentId?: string;
  studentName: string;
  startingLevel: number;
  adaptedLevel: number;
  durationMinutes: number;
  actualDurationSeconds: number;
  subject: 'math' | 'english' | 'all';
  pairResults: AbPairResult[];
  summary: AbTestSummary;
}
