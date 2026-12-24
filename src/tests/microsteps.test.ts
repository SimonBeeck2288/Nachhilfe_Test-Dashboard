import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { VisualAidRenderer } from '../components/microsteps/VisualAidRenderer';
import { MicroQuestionCard } from '../components/microsteps/MicroQuestionCard';
import { MICRO_STAGES, MICRO_STEPS, getMicroStepById, getNextMicroStep } from '../microsteps/curriculum';
import { PYTHAGORAS_STAGES, PYTHAGORAS_STEPS } from '../microsteps/pythagorasCurriculum';
import { DEFAULT_GOAL_ID, getGoalById } from '../microsteps/goals';
import {
  isMicroAnswerCorrect,
  evaluateAnswerFluency,
  formatMicroSeconds,
  createPlacementState,
  advancePlacement,
  applyPlacementResult,
  generateWeeklyCheckInQuestions,
  evaluateWeeklyCheckIn,
  setManualFocusStep,
  toggleStepMasteredManually,
  getMasteryStats,
} from '../microsteps/engine';
import {
  createInitialProgress,
  loadStudentMicroProgress,
  saveStudentMicroProgress,
  addTutorNote,
  resetStudentMicroProgress,
} from '../microsteps/storage';

describe('MicroSteps Curriculum (Grundlagen bis ESA)', () => {
  it('covers 32 ordered atomic steps across all 8 progressive stages with targetSeconds', () => {
    expect(MICRO_STAGES).toHaveLength(8);
    expect(MICRO_STEPS).toHaveLength(32);

    MICRO_STEPS.forEach((step, idx) => {
      expect(step.order).toBe(idx + 1);
      expect(step.targetSeconds).toBeGreaterThanOrEqual(10);
      expect(step.title.length).toBeGreaterThan(3);
      expect(step.tutorTip.length).toBeGreaterThan(10);
      expect(step.celebrationText.length).toBeGreaterThan(10);

      for (let v = 0; v < 6; v++) {
        const q = step.generateQuestion(v);
        expect(q.stepId).toBe(step.id);
        expect(q.prompt.length).toBeGreaterThan(3);
        expect(q.hint.length).toBeGreaterThan(3);
        expect(isMicroAnswerCorrect(q, q.correctAnswer)).toBe(true);
        if (q.inputMode === 'choice') {
          expect(q.options && q.options.length >= 2).toBe(true);
          expect(q.options).toContain(q.correctAnswer);
        }
      }
    });
  });

  it('normalizes decimal commas, dots, spaces, and units fairly', () => {
    const step = getMicroStepById('ms-26')!;
    const q = step.generateQuestion(0);
    expect(isMicroAnswerCorrect(q, '3,8')).toBe(true);
    expect(isMicroAnswerCorrect(q, '3.8')).toBe(true);
    expect(isMicroAnswerCorrect(q, ' 3,8 € ')).toBe(true);
    expect(isMicroAnswerCorrect(q, '3,9')).toBe(false);
  });

  it('keeps ESA hints spoiler-free, avoids number_line destination arcs, and hides solutions on wrong MicroQuestionCard attempts', () => {
    // 1. ESA hints for ms-26, ms-29, ms-30 do not leak final answers
    const ms26 = getMicroStepById('ms-26')!;
    expect(ms26.generateQuestion(1).hint).not.toContain('zusammen 4');
    expect(ms26.generateQuestion(3).hint).not.toContain('6,00 €');
    expect(ms26.generateQuestion(4).hint).not.toContain('1,30 €');
    expect(getMicroStepById('ms-29')!.generateQuestion(5).hint).not.toContain('sind genau 25');
    expect(getMicroStepById('ms-30')!.generateQuestion(0).hint).not.toContain('= 3 €');

    // 2. number_line jump uses short direction arrow without dashed destination arc
    const nl = render(
      React.createElement(VisualAidRenderer, {
        aid: { type: 'number_line', min: -8, max: 8, jumpFrom: -3, jumpBy: 5, unit: '°C' },
      })
    );
    expect(nl.getByTestId('number-line-direction')).toBeTruthy();
    expect(nl.container.querySelector('path[stroke-dasharray]')).toBeNull();
    cleanup();

    // 3. MicroQuestionCard does not reveal answer text or green unchosen choice on wrong answer
    const qChoice = {
      id: 'mq-anti-spoiler',
      stepId: 'py-01',
      prompt: 'Welche Zahl ist am größten: 3, 8 oder 5?',
      inputMode: 'choice' as const,
      options: ['3', '8', '5'],
      correctAnswer: '8',
      hint: 'Vergleiche zuerst die vorderste Stelle.',
    };
    const card = render(
      React.createElement(MicroQuestionCard, {
        question: qChoice,
        immediateFeedback: true,
        onAnswered: vi.fn(),
      })
    );
    fireEvent.click(card.getByRole('button', { name: /^1\s*3$/ }));
    expect(card.container.textContent).not.toContain('richtig ist 8');
    const correctBtn = card.getByRole('button', { name: /^2\s*8$/ });
    expect(correctBtn.getAttribute('style') ?? '').not.toMatch(/#ecfdf5|rgb\(236,\s*253,\s*245\)/i);
    cleanup();
  });
});

describe('Pythagoras Curriculum & Task-Specific Fluency Times', () => {
  it('sets pythagoras as default goal with 7 stages, 26 units, learnGuides, and calibrated targetSeconds', () => {
    expect(DEFAULT_GOAL_ID).toBe('pythagoras');
    expect(getGoalById('pythagoras').steps).toHaveLength(26);
    expect(PYTHAGORAS_STAGES).toHaveLength(7);
    expect(PYTHAGORAS_STEPS).toHaveLength(26);

    expect(PYTHAGORAS_STEPS.find((s) => s.id === 'py-02')?.targetSeconds).toBe(25);
    expect(PYTHAGORAS_STEPS.find((s) => s.id === 'py-20')?.targetSeconds).toBe(180);
    expect(PYTHAGORAS_STEPS.find((s) => s.id === 'py-26')?.targetSeconds).toBe(240);
    expect(formatMicroSeconds(25)).toBe('25 Sek.');
    expect(formatMicroSeconds(180)).toBe('3:00 Min.');

    PYTHAGORAS_STEPS.forEach((step, idx) => {
      expect(step.order).toBe(idx + 1);
      expect(step.targetSeconds).toBeGreaterThanOrEqual(12);
      expect(step.learnGuide).toBeDefined();
      expect(step.learnGuide!.explanation.length).toBeGreaterThan(10);
      expect(step.learnGuide!.workedExample.steps.length).toBeGreaterThanOrEqual(2);

      for (let v = 0; v < 6; v++) {
        const q = step.generateQuestion(v);
        expect(q.stepId).toBe(step.id);
        expect(isMicroAnswerCorrect(q, q.correctAnswer)).toBe(true);
        if (q.inputMode === 'choice') {
          expect(q.options && q.options.length >= 2).toBe(true);
          expect(q.options).toContain(q.correctAnswer);
        }
      }
    });
  });

  it('evaluates fluency accurately: correct + slow is NOT fluent', () => {
    const plusStep = PYTHAGORAS_STEPS.find((s) => s.id === 'py-02')!; // targetSeconds = 25
    const q = plusStep.generateQuestion(0); // 24 + 15 = 39

    const fastRight = evaluateAnswerFluency(plusStep, q, q.correctAnswer, 14);
    expect(fastRight.isCorrect).toBe(true);
    expect(fastRight.isFluent).toBe(true);

    const slowRight = evaluateAnswerFluency(plusStep, q, q.correctAnswer, 180);
    expect(slowRight.isCorrect).toBe(true);
    expect(slowRight.isFluent).toBe(false);

    const fastWrong = evaluateAnswerFluency(plusStep, q, '999', 5);
    expect(fastWrong.isCorrect).toBe(false);
    expect(fastWrong.isFluent).toBe(false);
  });

  it('supports calculator flag and rounding tolerance on py-25 and py-26', () => {
    const step25 = PYTHAGORAS_STEPS.find((s) => s.id === 'py-25')!;
    const q25 = step25.generateQuestion(0);
    expect(q25.allowCalculator).toBe(true);
    expect(isMicroAnswerCorrect(q25, '4,5')).toBe(true);
    expect(isMicroAnswerCorrect(q25, '4.5')).toBe(true);
    expect(isMicroAnswerCorrect(q25, '4,4')).toBe(true);
    expect(isMicroAnswerCorrect(q25, '4,9')).toBe(false);

    const step26 = PYTHAGORAS_STEPS.find((s) => s.id === 'py-26')!;
    const q26 = step26.generateQuestion(0);
    expect(q26.allowCalculator).toBe(true);
  });

  it('zooms into stage 1 when stage probe is answered correctly but too slowly, recording stallReason fluency', () => {
    let state = createPlacementState(0, 'pythagoras', 'coarse_to_fine');
    expect(state.phase).toBe('stage_probe');
    const probeStep = PYTHAGORAS_STEPS[state.currentStepIndex]; // py-05 (target 20s)

    // Right answer, but took 75 seconds (> 20s) -> zooms into py-01!
    const slowProbe = evaluateAnswerFluency(probeStep, state.currentQuestion, state.currentQuestion.correctAnswer, 75);
    state = advancePlacement(state, slowProbe);
    expect(state.phase).toBe('atomic_zoom');
    expect(PYTHAGORAS_STEPS[state.currentStepIndex].id).toBe('py-01');

    // Two slow-but-correct answers on py-01 -> stalls gently with stallReason = 'fluency'
    const step1 = PYTHAGORAS_STEPS[state.currentStepIndex];
    state = advancePlacement(state, evaluateAnswerFluency(step1, state.currentQuestion, state.currentQuestion.correctAnswer, 40));
    state = advancePlacement(state, evaluateAnswerFluency(step1, state.currentQuestion, state.currentQuestion.correctAnswer, 45));

    expect(state.isFinished).toBe(true);
    expect(state.stalledStepId).toBe('py-01');
    expect(state.stallReason).toBe('fluency');
    expect(state.history).toHaveLength(3);
  });

  it('uses coarse-to-fine placement to skip mastered stages and zoom into uncertain stages', () => {
    let state = createPlacementState(0, 'pythagoras', 'coarse_to_fine');
    expect(state.phase).toBe('stage_probe');
    expect(state.currentStageIndex).toBe(0);

    state = advancePlacement(state, true);
    expect(state.phase).toBe('stage_probe');
    expect(state.currentStageIndex).toBe(1);
    expect(state.masteredStepIds).toEqual(['py-01', 'py-02', 'py-03', 'py-04', 'py-05']);

    state = advancePlacement(state, false);
    expect(state.phase).toBe('atomic_zoom');
    expect(PYTHAGORAS_STEPS[state.currentStepIndex].id).toBe('py-06');

    state = advancePlacement(state, true);
    state = advancePlacement(state, true);
    expect(PYTHAGORAS_STEPS[state.currentStepIndex].id).toBe('py-07');

    state = advancePlacement(state, false);
    state = advancePlacement(state, false);
    expect(state.isFinished).toBe(true);
    expect(state.stalledStepId).toBe('py-07');

    const initial = createInitialProgress('std_py', 'Alex', 'pythagoras');
    const updated = applyPlacementResult(initial, state);
    expect(updated.currentFocusStepId).toBe('py-07');
    expect(updated.stepStates['py-06'].status).toBe('mastered');
    expect(updated.stepStates['py-07'].status).toBe('current');
  });
});

describe('MicroSteps Adaptive Placement Engine (Step-by-Step)', () => {
  it('advances smoothly on 2 correct answers and stops gently when student stalls (2 wrong)', () => {
    let state = createPlacementState(0);
    expect(state.currentStepIndex).toBe(0);

    state = advancePlacement(state, true);
    expect(state.currentStepIndex).toBe(0);
    expect(state.isFinished).toBe(false);

    state = advancePlacement(state, true);
    expect(state.currentStepIndex).toBe(1);
    expect(state.masteredStepIds).toEqual(['ms-01']);

    state = advancePlacement(state, true);
    state = advancePlacement(state, false);
    expect(state.isFinished).toBe(false);
    state = advancePlacement(state, false);
    expect(state.isFinished).toBe(true);
    expect(state.stalledStepId).toBe('ms-02');

    const initial = createInitialProgress('std_1', 'Max');
    const updated = applyPlacementResult(initial, state);
    expect(updated.hasCompletedPlacement).toBe(true);
    expect(updated.stepStates['ms-01'].status).toBe('mastered');
    expect(updated.stepStates['ms-02'].status).toBe('current');
    expect(updated.currentFocusStepId).toBe('ms-02');
  });
});

describe('MicroSteps Weekly Check-In & Multi-Goal Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('celebrates a weekly win and unlocks the next atomic step when >= 3 of 4 are correct', () => {
    const initial = createInitialProgress('std_2', 'Lina');
    const questions = generateWeeklyCheckInQuestions('ms-01', 0);
    expect(questions).toHaveLength(4);

    const outcome = evaluateWeeklyCheckIn(initial, 'ms-01', 3, 4);
    expect(outcome.passed).toBe(true);
    expect(outcome.nextStep?.id).toBe(getNextMicroStep('ms-01')?.id);
    expect(outcome.updatedProgress.stepStates['ms-01'].status).toBe('mastered');
    expect(outcome.updatedProgress.currentFocusStepId).toBe('ms-02');
    expect(outcome.updatedProgress.weeklyWins).toHaveLength(1);
    expect(outcome.updatedProgress.weeklyWins[0].score).toBe(3);
  });

  it('keeps the current topic active gently when < 3 of 4 are correct', () => {
    const initial = createInitialProgress('std_3', 'Tom');
    const outcome = evaluateWeeklyCheckIn(initial, 'ms-01', 2, 4);

    expect(outcome.passed).toBe(false);
    expect(outcome.nextStep).toBeNull();
    expect(outcome.updatedProgress.stepStates['ms-01'].status).toBe('needs_practice');
    expect(outcome.updatedProgress.currentFocusStepId).toBe('ms-01');
    expect(outcome.updatedProgress.weeklyWins).toHaveLength(0);
  });

  it('persists pythagoras and esa_basics progress separately per student', () => {
    let pyProg = loadStudentMicroProgress('std_4', 'Ben', 'pythagoras');
    pyProg = setManualFocusStep(pyProg, 'py-19', 'pythagoras');
    saveStudentMicroProgress(pyProg, 'pythagoras');

    let esaProg = loadStudentMicroProgress('std_4', 'Ben', 'esa_basics');
    esaProg = setManualFocusStep(esaProg, 'ms-08', 'esa_basics');
    esaProg = addTutorNote(esaProg, 'ms-08', 'Plus bis 20 (mit Zehnerübergang)', '10er-Feld hat super geholfen!');
    esaProg = toggleStepMasteredManually(esaProg, 'ms-01', 'esa_basics');
    saveStudentMicroProgress(esaProg, 'esa_basics');

    const reloadedPy = loadStudentMicroProgress('std_4', 'Ben', 'pythagoras');
    const reloadedEsa = loadStudentMicroProgress('std_4', 'Ben', 'esa_basics');

    expect(reloadedPy.currentFocusStepId).toBe('py-19');
    expect(reloadedEsa.currentFocusStepId).toBe('ms-08');
    expect(reloadedEsa.tutorNotes).toHaveLength(1);
    expect(getMasteryStats(reloadedEsa, 'esa_basics').masteredCount).toBe(1);

    const resetEsa = resetStudentMicroProgress('std_4', 'Ben', 'esa_basics');
    expect(resetEsa.currentFocusStepId).toBe('ms-01');
    expect(loadStudentMicroProgress('std_4', 'Ben', 'pythagoras').currentFocusStepId).toBe('py-19');
  });
});
