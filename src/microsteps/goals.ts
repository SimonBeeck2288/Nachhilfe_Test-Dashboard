import { MICRO_STAGES, MICRO_STEPS } from './curriculum';
import { PYTHAGORAS_STAGES, PYTHAGORAS_STEPS } from './pythagorasCurriculum';
import type { MicroGoalDefinition, MicroGoalId, MicroStep } from './types';

export const DEFAULT_GOAL_ID: MicroGoalId = 'pythagoras';

export const MICRO_GOALS: Record<MicroGoalId, MicroGoalDefinition> = {
  pythagoras: {
    id: 'pythagoras',
    title: 'Ziel: Satz des Pythagoras',
    subtitle: 'Von Zahlen & Quadraten über Wurzeln bis a² + b² = c² (mit Alltagsaufgaben)',
    stages: PYTHAGORAS_STAGES,
    steps: PYTHAGORAS_STEPS,
  },
  esa_basics: {
    id: 'esa_basics',
    title: 'Grundlagen bis ESA',
    subtitle: 'Zahlenverständnis, Grundrechnen, Brüche, Prozent & Dreisatz',
    stages: MICRO_STAGES,
    steps: MICRO_STEPS,
  },
};

export function getGoalById(goalId: MicroGoalId = DEFAULT_GOAL_ID): MicroGoalDefinition {
  return MICRO_GOALS[goalId] ?? MICRO_GOALS[DEFAULT_GOAL_ID];
}

export function getStepInGoal(goalId: MicroGoalId, stepId: string): MicroStep | undefined {
  return getGoalById(goalId).steps.find((s) => s.id === stepId);
}

export function getNextStepInGoal(goalId: MicroGoalId, stepId: string): MicroStep | undefined {
  const steps = getGoalById(goalId).steps;
  const idx = steps.findIndex((s) => s.id === stepId);
  if (idx === -1 || idx + 1 >= steps.length) return undefined;
  return steps[idx + 1];
}
