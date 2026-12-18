export type MicroStepStatus = 'mastered' | 'current' | 'needs_practice' | 'upcoming';

export type MicroGoalId = 'pythagoras' | 'esa_basics';

export type MicroStageId = string;

export type VisualAid =
  | { type: 'dots'; count: number; groupSize?: number }
  | { type: 'dot_addition'; left: number; right: number }
  | { type: 'dot_subtraction'; total: number; remove: number }
  | { type: 'ten_frame'; filled: number }
  | { type: 'place_value'; tens: number; ones: number }
  | {
      type: 'number_line';
      min: number;
      max: number;
      highlight?: number;
      jumpFrom?: number;
      jumpBy?: number;
      unit?: string;
    }
  | { type: 'dot_grid'; rows: number; cols: number }
  | { type: 'fraction_bar'; numerator: number; denominator: number }
  | { type: 'rectangle'; width: number; height: number; unit: string; ask: 'area' | 'perimeter' }
  | { type: 'square_grid'; side: number; ask: 'area' | 'side' }
  | { type: 'angle_check'; degrees: number }
  | {
      type: 'right_triangle';
      aLabel: string;
      bLabel: string;
      cLabel: string;
      highlight?: 'a' | 'b' | 'c' | 'right_angle';
      rotation?: 0 | 90 | 180 | 270;
      isRight?: boolean;
    }
  | { type: 'pythagoras_squares'; a: number; b: number; c: number; hide?: 'a2' | 'b2' | 'c2' }
  | { type: 'ladder_wall'; wallLabel: string; groundLabel: string; ladderLabel: string };

export interface MicroQuestion {
  id: string;
  stepId: string;
  prompt: string;
  inputMode: 'choice' | 'number';
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  hint: string;
  visualAid?: VisualAid;
  allowCalculator?: boolean;
  numericTolerance?: number;
  targetSeconds?: number;
}

export interface MicroAnswerResult {
  questionId: string;
  stepId: string;
  stepTitle: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isFluent: boolean;
  elapsedSeconds: number;
  targetSeconds: number;
}

export interface MicroLearnGuide {
  explanation: string;
  workedExample: {
    problem: string;
    steps: string[];
    answer: string;
  };
  visualAid?: VisualAid;
}

export interface MicroStep {
  id: string;
  order: number;
  stageId: MicroStageId;
  stageTitle: string;
  gradeLabel: string;
  title: string;
  subtitle: string;
  tutorTip: string;
  celebrationText: string;
  targetSeconds: number;
  learnGuide?: MicroLearnGuide;
  generateQuestion: (variantIndex: number) => MicroQuestion;
}

export interface MicroStageDefinition {
  id: string;
  title: string;
  gradeRange: string;
  color: string;
}

export interface MicroGoalDefinition {
  id: MicroGoalId;
  title: string;
  subtitle: string;
  stages: MicroStageDefinition[];
  steps: MicroStep[];
}

export interface WeeklyWinRecord {
  id: string;
  stepId: string;
  stepTitle: string;
  gradeLabel: string;
  achievedAt: string;
  score: number;
  total: number;
  note?: string;
}

export interface TutorSessionNote {
  id: string;
  date: string;
  stepId: string;
  stepTitle: string;
  text: string;
}

export interface StepProgressEntry {
  status: MicroStepStatus;
  attempts: number;
  lastScore?: number;
  lastTotal?: number;
  masteredAt?: string;
}

export interface StudentMicroProgress {
  studentId: string;
  studentName: string;
  goalId?: MicroGoalId;
  hasCompletedPlacement: boolean;
  currentFocusStepId: string;
  stepStates: Record<string, StepProgressEntry>;
  weeklyWins: WeeklyWinRecord[];
  tutorNotes: TutorSessionNote[];
  lastCheckInAt?: string;
  updatedAt: string;
}
