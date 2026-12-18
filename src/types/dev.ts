export type DevNoteCategory = 'bug' | 'feature' | 'ux' | 'question_content' | 'performance' | 'general';
export type DevNotePriority = 'low' | 'medium' | 'high' | 'critical';
export type DevNoteStatus = 'open' | 'in_progress' | 'resolved' | 'archived';

export interface DevQuestionMetadata {
  questionId?: string;
  subject?: 'math' | 'english';
  topic?: string;
  level?: number;
  questionText?: string;
  correctAnswer?: string | string[];
}

export interface DevClientContext {
  userAgent?: string;
  viewport?: { width: number; height: number };
  studentName?: string;
  activeSessionId?: string;
}

export interface DevNote {
  id: string;
  title: string;
  description: string;
  category: DevNoteCategory;
  priority: DevNotePriority;
  status: DevNoteStatus;
  createdAt: string;
  updatedAt: string;
  route: string;
  component?: string;
  domSelector?: string;
  snapshotDataUrl?: string;
  questionMetadata?: DevQuestionMetadata;
  context?: DevClientContext;
}

export type FeatureTestStatus = 'untested' | 'passed' | 'failed' | 'needs_revision';
export type FeatureTestCategory = 'accessibility' | 'diagnostic' | 'labs' | 'practice' | 'sync' | 'dev_workbench' | 'gamification';

export interface FeatureTestStep {
  stepNumber: number;
  instruction: string;
  expectedObservation: string;
}

export interface FeatureTestAcceptanceCriterion {
  id: string;
  text: string;
  completed?: boolean;
}

export interface FeatureTestCase {
  id: string;
  title: string;
  description: string;
  date: string;
  version: string;
  category: FeatureTestCategory;
  targetRoute: string;
  targetComponent: string;
  statePreset?: Record<string, unknown>;
  interactiveSteps: FeatureTestStep[];
  acceptanceCriteria: FeatureTestAcceptanceCriterion[];
  status: FeatureTestStatus;
}

export interface DevBackupData {
  version: string;
  exportedAt: string;
  notes: DevNote[];
  featureTestStatuses?: Record<string, FeatureTestStatus>;
  agentRuns?: AgentRunRecord[];
}

export type AgentRunState =
  | 'IDLE'
  | 'NAVIGATING'
  | 'EVALUATING'
  | 'INTERACTING'
  | 'ASSERTING'
  | 'RECOVERING'
  | 'COMPLETED'
  | 'ANOMALY_DETECTED';

export interface AgentRunStep {
  stepNumber: number;
  action: string;
  state: AgentRunState;
  timestamp: string;
  durationMs?: number;
  route?: string;
  domSelector?: string;
  observation?: string;
  status: 'passed' | 'failed' | 'running';
  error?: string;
}

export interface AgentAnomaly {
  id: string;
  type: 'console_error' | 'page_error' | 'assertion_failure' | 'layout_anomaly';
  message: string;
  route: string;
  timestamp: string;
  stack?: string;
  component?: string;
  domSelector?: string;
  syncedToDevNotes?: boolean;
  devNoteId?: string;
}

export interface AgentRunRecord {
  id: string;
  goal: string;
  title: string;
  timestamp: string;
  durationMs: number;
  status: 'passed' | 'failed' | 'running';
  currentState: AgentRunState;
  totalSteps: number;
  passedSteps: number;
  failedSteps: number;
  steps: AgentRunStep[];
  anomalies: AgentAnomaly[];
}

