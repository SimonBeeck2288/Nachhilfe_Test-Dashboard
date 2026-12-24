import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  ArrowLeft,
  CheckCircle2,
  Target,
  Sparkles,
  BookOpen,
  Compass,
  Trophy,
  UserCheck,
  VolumeX,
  RotateCcw,
  ChevronRight,
  StickyNote,
  Play,
  ListChecks,
  GraduationCap,
  Clock,
} from 'lucide-react';
import { useTestSession } from '../context/TestSessionContext';
import { StudentSwitcherModal } from '../components/StudentSwitcherModal';
import { DevWidget } from '../components/dev/DevWidget';
import { DEFAULT_GOAL_ID, MICRO_GOALS, getGoalById, getStepInGoal } from '../microsteps/goals';
import {
  loadStudentMicroProgress,
  saveStudentMicroProgress,
  resetStudentMicroProgress,
  addTutorNote,
} from '../microsteps/storage';
import {
  createPlacementState,
  advancePlacement,
  applyPlacementResult,
  evaluateAnswerFluency,
  formatMicroSeconds,
  generateWeeklyCheckInQuestions,
  evaluateWeeklyCheckIn,
  setManualFocusStep,
  toggleStepMasteredManually,
  getMasteryStats,
  WEEKLY_CHECKIN_LENGTH,
  WEEKLY_CHECKIN_PASS_THRESHOLD,
  type PlacementState,
  type WeeklyCheckInOutcome,
} from '../microsteps/engine';
import type { MicroAnswerResult, MicroGoalId, StudentMicroProgress } from '../microsteps/types';
import { MicroQuestionCard, type MicroAnsweredMeta } from '../components/microsteps/MicroQuestionCard';
import { VisualAidRenderer } from '../components/microsteps/VisualAidRenderer';
import { MicroEvaluationSummary } from '../components/microsteps/MicroEvaluationSummary';
import { GoalRoadmapCard } from '../components/microsteps/GoalRoadmapCard';

type MicroViewMode =
  | 'overview'
  | 'placement'
  | 'placement_result'
  | 'learn_intro'
  | 'practice'
  | 'checkin'
  | 'checkin_result'
  | 'ladder';

const LearningUnitStepper: React.FC<{ activeStep: 1 | 2 | 3 }> = ({ activeStep }) => {
  const items: Array<{ num: 1 | 2 | 3; label: string }> = [
    { num: 1, label: "1. So geht's" },
    { num: 2, label: '2. Gemeinsam üben' },
    { num: 3, label: '3. Mini-Check (4)' },
  ];
  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      {items.map((item) => {
        const isActive = item.num === activeStep;
        const isDone = item.num < activeStep;
        return (
          <div
            key={item.num}
            style={{
              flex: '1 1 130px',
              padding: '0.45rem 0.75rem',
              borderRadius: '10px',
              fontSize: '0.84rem',
              fontWeight: 700,
              textAlign: 'center',
              backgroundColor: isActive ? '#EEF2FF' : isDone ? '#ECFDF5' : '#F1F5F9',
              color: isActive ? '#3730A3' : isDone ? '#065F46' : '#64748B',
              border: isActive
                ? '1px solid #818CF8'
                : isDone
                  ? '1px solid #6EE7B7'
                  : '1px solid #E2E8F0',
            }}
          >
            {item.label}
          </div>
        );
      })}
    </div>
  );
};

const MicroStepsPage: React.FC = () => {
  const { state, currentStudent, setAccessibilitySettings } = useTestSession();

  const activeStudentId = currentStudent?.id || state.studentId || 'guest_microsteps';
  const activeStudentName = currentStudent?.name || state.studentName || 'Schüler (Gast)';
  const isReducedSensory = Boolean(state.accessibilitySettings?.reducedSensory);

  const [goalId, setGoalId] = useState<MicroGoalId>(DEFAULT_GOAL_ID);
  const activeGoal = useMemo(() => getGoalById(goalId), [goalId]);

  const [progress, setProgress] = useState<StudentMicroProgress>(() =>
    loadStudentMicroProgress(activeStudentId, activeStudentName, DEFAULT_GOAL_ID)
  );
  const [view, setView] = useState<MicroViewMode>('overview');
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  // Placement state
  const [placementStartIndex, setPlacementStartIndex] = useState(0);
  const [placement, setPlacement] = useState<PlacementState | null>(null);

  // Learning & Check-in target step
  const [activeUnitStepId, setActiveUnitStepId] = useState<string>(progress.currentFocusStepId);

  // Check-in state (no immediate feedback; joint review at end)
  const [checkInQuestions, setCheckInQuestions] = useState(() =>
    generateWeeklyCheckInQuestions(activeGoal.steps[0].id, 0, goalId)
  );
  const [checkInIndex, setCheckInIndex] = useState(0);
  const [checkInHistory, setCheckInHistory] = useState<MicroAnswerResult[]>([]);
  const [checkInOutcome, setCheckInOutcome] = useState<WeeklyCheckInOutcome | null>(null);

  // Practice state
  const [practiceCounter, setPracticeCounter] = useState(0);
  const [practiceSolved, setPracticeSolved] = useState(0);

  // Tutor note input
  const [noteInput, setNoteInput] = useState('');

  // Reload progress whenever student or goal changes
  useEffect(() => {
    const loaded = loadStudentMicroProgress(activeStudentId, activeStudentName, goalId);
    setProgress(loaded);
    setActiveUnitStepId(loaded.currentFocusStepId);
    setPlacementStartIndex(0);
    setView('overview');
  }, [activeStudentId, activeStudentName, goalId]);

  const currentFocusStep = useMemo(
    () => getStepInGoal(goalId, progress.currentFocusStepId) ?? activeGoal.steps[0],
    [goalId, progress.currentFocusStepId, activeGoal]
  );

  const activeUnitStep = useMemo(
    () => getStepInGoal(goalId, activeUnitStepId) ?? currentFocusStep,
    [goalId, activeUnitStepId, currentFocusStep]
  );

  const stats = useMemo(() => getMasteryStats(progress, goalId), [progress, goalId]);

  const handleToggleReducedSensory = () => {
    setAccessibilitySettings((prev) => ({
      ...prev,
      preset: !prev.reducedSensory ? 'direct_reduced_sensory' : 'standard',
      reducedSensory: !prev.reducedSensory,
    }));
  };

  // --- PLACEMENT FLOW (Coarse-to-Fine, no immediate feedback) ---
  const handleStartPlacement = (startIdx = placementStartIndex) => {
    setPlacement(createPlacementState(startIdx, goalId, 'coarse_to_fine'));
    setView('placement');
  };

  const handlePlacementAnswer = (_isCorrect: boolean, userAnswer: string, meta: MicroAnsweredMeta) => {
    if (!placement) return;
    const step = activeGoal.steps[placement.currentStepIndex];
    const result = evaluateAnswerFluency(step, placement.currentQuestion, userAnswer, meta.elapsedSeconds);
    const next = advancePlacement(placement, result);
    setPlacement(next);
    if (next.isFinished) {
      const updated = saveStudentMicroProgress(applyPlacementResult(progress, next), goalId);
      setProgress(updated);
      setActiveUnitStepId(updated.currentFocusStepId);
      setView('placement_result');
    }
  };

  // --- GUIDED 3-STEP LEARNING UNIT ---
  const handleStartLearningUnit = (stepId = currentFocusStep.id) => {
    setActiveUnitStepId(stepId);
    const step = getStepInGoal(goalId, stepId);
    if (step?.learnGuide) {
      setView('learn_intro');
    } else {
      setPracticeCounter(0);
      setPracticeSolved(0);
      setView('practice');
    }
  };

  const handleStartPractice = (stepId = currentFocusStep.id) => {
    setActiveUnitStepId(stepId);
    setPracticeCounter(0);
    setPracticeSolved(0);
    setView('practice');
  };

  const handlePracticeAnswer = (isCorrect: boolean) => {
    if (isCorrect) setPracticeSolved((n) => n + 1);
    setPracticeCounter((c) => c + 1);
  };

  const handleStartCheckIn = (stepId = activeUnitStep.id) => {
    setActiveUnitStepId(stepId);
    const seedOffset = (progress.stepStates[stepId]?.attempts ?? 0) * WEEKLY_CHECKIN_LENGTH;
    setCheckInQuestions(generateWeeklyCheckInQuestions(stepId, seedOffset, goalId));
    setCheckInIndex(0);
    setCheckInHistory([]);
    setCheckInOutcome(null);
    setView('checkin');
  };

  const handleCheckInAnswer = (_isCorrect: boolean, userAnswer: string, meta: MicroAnsweredMeta) => {
    const question = checkInQuestions[checkInIndex];
    const result = evaluateAnswerFluency(activeUnitStep, question, userAnswer, meta.elapsedSeconds);
    const nextHistory = [...checkInHistory, result];
    const nextIdx = checkInIndex + 1;

    if (nextIdx >= checkInQuestions.length) {
      const fluentCount = nextHistory.filter((h) => h.isFluent).length;
      const rawCorrectCount = nextHistory.filter((h) => h.isCorrect).length;
      const outcome = evaluateWeeklyCheckIn(
        progress,
        activeUnitStep.id,
        fluentCount,
        checkInQuestions.length,
        goalId,
        rawCorrectCount
      );
      const saved = saveStudentMicroProgress(outcome.updatedProgress, goalId);
      setProgress(saved);
      setActiveUnitStepId(saved.currentFocusStepId);
      setCheckInHistory(nextHistory);
      setCheckInOutcome({ ...outcome, updatedProgress: saved });
      setView('checkin_result');
    } else {
      setCheckInHistory(nextHistory);
      setCheckInIndex(nextIdx);
    }
  };

  // --- TUTOR ACTIONS ---
  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const updated = addTutorNote(progress, currentFocusStep.id, currentFocusStep.title, noteInput);
    setProgress(updated);
    setNoteInput('');
  };

  const handleSelectManualFocus = (stepId: string) => {
    const updated = saveStudentMicroProgress(setManualFocusStep(progress, stepId, goalId), goalId);
    setProgress(updated);
    setActiveUnitStepId(stepId);
    setView('overview');
  };

  const handleToggleMastered = (stepId: string) => {
    const updated = saveStudentMicroProgress(toggleStepMasteredManually(progress, stepId, goalId), goalId);
    setProgress(updated);
  };

  const handleResetAll = () => {
    if (
      window.confirm(
        `Möchtest du den Lernstand von "${activeStudentName}" für "${activeGoal.title}" wirklich zurücksetzen?`
      )
    ) {
      const fresh = resetStudentMicroProgress(activeStudentId, activeStudentName, goalId);
      setProgress(fresh);
      setActiveUnitStepId(fresh.currentFocusStepId);
      setView('overview');
    }
  };

  const practiceQuestion = useMemo(
    () => activeUnitStep.generateQuestion(practiceCounter),
    [activeUnitStep, practiceCounter]
  );

  const stageStartOptions = useMemo(() => {
    return activeGoal.stages.map((st) => {
      const idx = activeGoal.steps.findIndex((s) => s.stageId === st.id);
      return { id: st.id, title: st.title, index: Math.max(0, idx) };
    });
  }, [activeGoal]);

  return (
    <div
      className={isReducedSensory ? 'reduced-sensory' : undefined}
      style={{
        minHeight: '100vh',
        backgroundColor: '#F8FAFC',
        padding: '1.25rem 1.25rem 4rem',
        maxWidth: '920px',
        margin: '0 auto',
      }}
    >
      {/* Calm, distraction-free Spin-off Header */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          paddingBottom: '1.1rem',
          marginBottom: '1.25rem',
          borderBottom: '1px solid #E2E8F0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '12px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sprout size={24} color="#059669" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Mathe
            </h1>
            <div style={{ fontSize: '0.8rem', color: '#64748B' }}>{activeGoal.title}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setIsSwitcherOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.45rem 0.85rem',
              borderRadius: '10px',
              backgroundColor: '#F0F9FF',
              border: '1px solid #BAE6FD',
              color: '#0369A1',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            <UserCheck size={16} />
            {activeStudentName}
          </button>

          <button
            type="button"
            onClick={handleToggleReducedSensory}
            title="Reizarmen Modus umschalten"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.75rem',
              borderRadius: '10px',
              backgroundColor: isReducedSensory ? '#0F172A' : '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: isReducedSensory ? '#FFFFFF' : '#475569',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            <VolumeX size={15} />
            {isReducedSensory ? 'Reizarm: An' : 'Reizarm'}
          </button>

          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.45rem 0.75rem',
              borderRadius: '10px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E2E8F0',
              color: '#475569',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.82rem',
            }}
          >
            <ArrowLeft size={15} />
            Haupt-Tool
          </Link>
        </div>
      </header>

      {/* Vice City Game Mode Banner for Pythagoras */}
      {goalId === 'pythagoras' && view === 'overview' && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.9rem 1.15rem',
            marginBottom: '1rem',
            borderRadius: '14px',
            backgroundColor: '#0D0E22',
            border: '1.5px solid #FF2E93',
            color: '#F8FAFC',
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#00F0FF', letterSpacing: '0.05em' }}>
              SPIEL-MODUS VERFÜGBAR
            </div>
            <div style={{ fontSize: '0.96rem', fontWeight: 800 }}>
              Vice City: Pythagoras — mit GTA-6-Tresor, Bezirken & Heist-Runs
            </div>
          </div>
          <Link
            to="/pythagoras"
            style={{
              padding: '0.55rem 1rem',
              borderRadius: '10px',
              backgroundColor: '#FF2E93',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.88rem',
              textDecoration: 'none',
            }}
          >
            Zum Spiel-Modus →
          </Link>
        </div>
      )}

      {/* Goal Selector & View Tabs */}
      {(view === 'overview' || view === 'ladder') && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setView('overview')}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: '10px',
                border: view === 'overview' ? '1px solid #059669' : '1px solid #CBD5E1',
                backgroundColor: view === 'overview' ? '#ECFDF5' : '#FFFFFF',
                color: view === 'overview' ? '#065F46' : '#334155',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <Target size={16} />
              Heute & Ziel
            </button>
            <button
              type="button"
              onClick={() => setView('ladder')}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: '10px',
                border: view === 'ladder' ? '1px solid #4F46E5' : '1px solid #CBD5E1',
                backgroundColor: view === 'ladder' ? '#EEF2FF' : '#FFFFFF',
                color: view === 'ladder' ? '#3730A3' : '#334155',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <ListChecks size={16} />
              Lern-Leiter ({stats.masteredCount}/{stats.totalCount})
            </button>
          </div>

          {/* Goal Switcher */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            {(Object.keys(MICRO_GOALS) as MicroGoalId[]).map((gId) => {
              const g = MICRO_GOALS[gId];
              const isSelected = gId === goalId;
              return (
                <button
                  key={gId}
                  type="button"
                  onClick={() => setGoalId(gId)}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '999px',
                    border: isSelected ? '1px solid #0F172A' : '1px solid #CBD5E1',
                    backgroundColor: isSelected ? '#0F172A' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#475569',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {g.title}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 1: OVERVIEW                                                  */}
      {/* ================================================================= */}
      {view === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <GoalRoadmapCard
            goal={activeGoal}
            progress={progress}
            onOpenLadder={() => setView('ladder')}
          />

          {/* First-time Placement Card */}
          {!progress.hasCompletedPlacement && (
            <section
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '18px',
                border: '2px solid #A7F3D0',
                padding: '1.75rem',
                boxShadow: '0 4px 16px rgba(5, 150, 105, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                <Compass size={24} color="#059669" />
                <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#064E3B' }}>
                  Start-Check: Was sitzt sicher & flüssig — wo legen wir los?
                </h2>
              </div>
              <p style={{ color: '#475569', marginBottom: '1.15rem', lineHeight: 1.55 }}>
                Der Check prüft Bereich für Bereich auf Richtigkeit und flüssiges Tempo. Ohne
                Zwischen-Feedback — am Ende schauen wir uns die gesamte Auswertung gemeinsam in Ruhe an.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleStartPlacement(placementStartIndex)}
                  className="btn btn-primary"
                  style={{
                    backgroundColor: '#059669',
                    padding: '0.85rem 1.5rem',
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    borderRadius: '12px',
                  }}
                >
                  <Play size={18} />
                  Feingranularen Start-Check beginnen
                </button>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem', color: '#475569' }}>
                  <span>Einstieg ab:</span>
                  <select
                    value={placementStartIndex}
                    onChange={(e) => setPlacementStartIndex(Number(e.target.value))}
                    style={{
                      padding: '0.5rem 0.7rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#FFFFFF',
                      fontSize: '0.88rem',
                      color: '#0F172A',
                    }}
                  >
                    {stageStartOptions.map((opt) => (
                      <option key={opt.id} value={opt.index}>
                        {opt.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </section>
          )}

          {/* Hero Card: Today's Unit */}
          <section
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              boxShadow: '0 4px 18px rgba(15, 23, 42, 0.05)',
              padding: '1.75rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '0.75rem',
              }}
            >
              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: '#059669',
                  backgroundColor: '#ECFDF5',
                  padding: '0.25rem 0.7rem',
                  borderRadius: '999px',
                }}
              >
                Aktuelle Lerneinheit · Schritt {currentFocusStep.order} von {activeGoal.steps.length}
              </span>
              <div style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#475569',
                    backgroundColor: '#F1F5F9',
                    padding: '0.25rem 0.7rem',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <Clock size={14} />
                  Ziel: {formatMicroSeconds(currentFocusStep.targetSeconds)}
                </span>
                <span
                  style={{
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#475569',
                    backgroundColor: '#F1F5F9',
                    padding: '0.25rem 0.7rem',
                    borderRadius: '999px',
                  }}
                >
                  {currentFocusStep.stageTitle}
                </span>
              </div>
            </div>

            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.35rem' }}>
              {currentFocusStep.title}
            </h2>
            <p style={{ color: '#475569', fontSize: '1rem', marginBottom: '1.25rem' }}>
              {currentFocusStep.subtitle}
            </p>

            {/* Tutor Tip */}
            <div
              style={{
                backgroundColor: '#F0F9FF',
                border: '1px solid #BAE6FD',
                borderRadius: '12px',
                padding: '1rem 1.15rem',
                marginBottom: '1.35rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: '#0369A1',
                  marginBottom: '0.3rem',
                }}
              >
                <BookOpen size={16} />
                Tutor-Tipp für diese Einheit:
              </div>
              <div style={{ fontSize: '0.94rem', color: '#0C4A6E', lineHeight: 1.5 }}>
                {currentFocusStep.tutorTip}
              </div>
            </div>

            {/* Primary Actions */}
            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleStartLearningUnit(currentFocusStep.id)}
                className="btn btn-primary"
                style={{
                  backgroundColor: '#059669',
                  padding: '0.9rem 1.4rem',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '1rem',
                  flex: '1 1 230px',
                }}
              >
                <GraduationCap size={19} />
                Lerneinheit starten (3 Schritte)
              </button>

              <button
                type="button"
                onClick={() => handleStartCheckIn(currentFocusStep.id)}
                className="btn btn-secondary"
                style={{
                  padding: '0.9rem 1.4rem',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '1rem',
                  flex: '1 1 200px',
                  border: '2px solid #CBD5E1',
                }}
              >
                <Sparkles size={19} />
                Direkt zum Mini-Check (4)
              </button>
            </div>
          </section>

          {/* Two-column Bottom: Wins + Tutor Notes */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.25rem' }}>
            <section
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E2E8F0',
                padding: '1.35rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <Trophy size={20} color="#D97706" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A' }}>
                  Gefeierte Erfolge ({progress.weeklyWins.length})
                </h3>
              </div>

              {progress.weeklyWins.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.92rem', color: '#64748B', lineHeight: 1.5 }}>
                  Noch kein Check-in abgeschlossen. Besteht ihr den 4-Aufgaben-Mini-Check (mind. 3 von 4
                  richtig & flüssig), wird euer Erfolg hier festgehalten!
                </p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {progress.weeklyWins.slice(0, 6).map((win) => (
                    <li
                      key={win.id}
                      style={{
                        backgroundColor: '#FFFBEB',
                        border: '1px solid #FDE68A',
                        borderRadius: '10px',
                        padding: '0.7rem 0.9rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: '#92400E', fontSize: '0.93rem' }}>
                          {win.stepTitle}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#B45309' }}>
                          {new Date(win.achievedAt).toLocaleDateString('de-DE')} · {win.gradeLabel}
                        </div>
                      </div>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          backgroundColor: '#FEF3C7',
                          color: '#92400E',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                        }}
                      >
                        {win.score}/{win.total}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E2E8F0',
                padding: '1.35rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <StickyNote size={20} color="#4F46E5" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A' }}>
                  Tutor-Notizen für nächste Woche
                </h3>
              </div>

              <form onSubmit={handleSaveNote} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="z. B. Kopfrechnen wird schneller…"
                  style={{
                    flex: 1,
                    padding: '0.6rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-secondary"
                  style={{ padding: '0.55rem 0.9rem', fontSize: '0.88rem', fontWeight: 600 }}
                >
                  Merken
                </button>
              </form>

              {progress.tutorNotes.length > 0 && (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {progress.tutorNotes.slice(0, 4).map((note) => (
                    <li
                      key={note.id}
                      style={{
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        padding: '0.6rem 0.8rem',
                        fontSize: '0.86rem',
                        color: '#334155',
                      }}
                    >
                      <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '0.2rem' }}>
                        {new Date(note.date).toLocaleDateString('de-DE')} · {note.stepTitle}
                      </div>
                      {note.text}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: COARSE-TO-FINE PLACEMENT CHECK (NO IMMEDIATE FEEDBACK)    */}
      {/* ================================================================= */}
      {view === 'placement' && placement && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#059669' }}>
                {placement.phase === 'stage_probe'
                  ? `BEREICHS-CHECK · STUFE ${placement.currentStageIndex + 1} VON ${activeGoal.stages.length}`
                  : `DETAIL-CHECK · SCHRITT ${activeGoal.steps[placement.currentStepIndex].order} VON ${activeGoal.steps.length}`}
              </span>
              <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.25rem', color: '#0F172A' }}>
                {activeGoal.steps[placement.currentStepIndex].title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setView('overview')}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
            >
              Abbrechen
            </button>
          </div>

          <MicroQuestionCard
            question={placement.currentQuestion}
            targetSeconds={activeGoal.steps[placement.currentStepIndex].targetSeconds}
            immediateFeedback={false}
            showTimer={true}
            showHintButton={false}
            abstractVisualAid={true}
            onAnswered={handlePlacementAnswer}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: PLACEMENT RESULT -> JOINT EVALUATION SUMMARY              */}
      {/* ================================================================= */}
      {view === 'placement_result' && placement && (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '18px',
            border: '1px solid #E2E8F0',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.35rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <CheckCircle2 size={32} color="#059669" />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#0F172A' }}>
                {placement.stalledStepId
                  ? 'Start-Check fertig — wir haben eure nächste Lerneinheit gefunden!'
                  : 'Stark! Alle Check-Aufgaben sicher & flüssig gelöst!'}
              </h2>
              <p style={{ margin: '0.2rem 0 0', color: '#475569' }}>
                Schaut euch gemeinsam an, was schon klappt und warum wir hier ansetzen.
              </p>
            </div>
          </div>

          <GoalRoadmapCard goal={activeGoal} progress={progress} compact={true} />

          <MicroEvaluationSummary
            history={placement.history}
            masteredCount={placement.masteredStepIds.length}
            stallReason={placement.stallReason}
            focusStepTitle={placement.stalledStepId ? currentFocusStep.title : undefined}
          />

          <div
            style={{
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: '14px',
              padding: '1.25rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#047857', marginBottom: '0.25rem' }}>
              DEINE PASSENDE LERNEINHEIT ({currentFocusStep.stageTitle})
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#064E3B', marginBottom: '0.4rem' }}>
              {currentFocusStep.title}
            </div>
            <div style={{ fontSize: '0.95rem', color: '#065F46', lineHeight: 1.5 }}>
              <strong>Tutor-Tipp:</strong> {currentFocusStep.tutorTip}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleStartLearningUnit(currentFocusStep.id)}
              className="btn btn-primary"
              style={{ backgroundColor: '#059669', padding: '0.9rem 1.5rem', fontWeight: 700, borderRadius: '12px' }}
            >
              <GraduationCap size={19} />
              Diese Einheit jetzt lernen (3 Schritte)
            </button>
            <button
              type="button"
              onClick={() => setView('overview')}
              className="btn btn-secondary"
              style={{ padding: '0.9rem 1.4rem', fontWeight: 700, borderRadius: '12px' }}
            >
              Zur Übersicht
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 4: LEARNING UNIT STEP 1 ("So geht's")                        */}
      {/* ================================================================= */}
      {view === 'learn_intro' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <LearningUnitStepper activeStep={1} />

          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              padding: '2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.35rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4F46E5' }}>
                  SCHRITT 1 · KURZ VERSTEHEN · ZIELZEIT {formatMicroSeconds(activeUnitStep.targetSeconds)}
                </span>
                <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.45rem', color: '#0F172A' }}>
                  {activeUnitStep.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setView('overview')}
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
              >
                Zurück
              </button>
            </div>

            {activeUnitStep.learnGuide && (
              <>
                <p style={{ margin: 0, fontSize: '1.05rem', color: '#1E293B', lineHeight: 1.6 }}>
                  {activeUnitStep.learnGuide.explanation}
                </p>

                {activeUnitStep.learnGuide.visualAid && (
                  <VisualAidRenderer aid={activeUnitStep.learnGuide.visualAid} />
                )}

                <div
                  style={{
                    backgroundColor: '#F0F9FF',
                    border: '1px solid #BAE6FD',
                    borderRadius: '14px',
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0369A1' }}>
                    BEISPIEL SCHRITT FÜR SCHRITT
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1.08rem', color: '#0F172A' }}>
                    {activeUnitStep.learnGuide.workedExample.problem}
                  </div>
                  <ol style={{ margin: '0.25rem 0 0', paddingLeft: '1.25rem', color: '#0C4A6E', lineHeight: 1.65 }}>
                    {activeUnitStep.learnGuide.workedExample.steps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ol>
                  <div
                    style={{
                      marginTop: '0.35rem',
                      paddingTop: '0.5rem',
                      borderTop: '1px solid #BAE6FD',
                      fontWeight: 800,
                      color: '#065F46',
                    }}
                  >
                    Lösung: {activeUnitStep.learnGuide.workedExample.answer}
                  </div>
                </div>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleStartPractice(activeUnitStep.id)}
                className="btn btn-primary"
                style={{ backgroundColor: '#059669', padding: '0.9rem 1.5rem', fontWeight: 700, borderRadius: '12px' }}
              >
                Verstanden – weiter zu Schritt 2 (Üben)
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 5: LEARNING UNIT STEP 2 ("Gemeinsam üben", WITH FEEDBACK)    */}
      {/* ================================================================= */}
      {view === 'practice' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <LearningUnitStepper activeStep={2} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#059669' }}>
                SCHRITT 2 · GEMEINSAM ÜBEN · {practiceSolved} RICHTIG GELÖST
              </span>
              <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.25rem', color: '#0F172A' }}>
                {activeUnitStep.title}
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {activeUnitStep.learnGuide && (
                <button
                  type="button"
                  onClick={() => setView('learn_intro')}
                  className="btn btn-secondary"
                  style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem' }}
                >
                  <BookOpen size={15} />
                  Erklärung ansehen
                </button>
              )}
              <button
                type="button"
                onClick={() => handleStartCheckIn(activeUnitStep.id)}
                className="btn btn-primary"
                style={{
                  backgroundColor: practiceSolved >= 2 ? '#059669' : '#4F46E5',
                  padding: '0.5rem 0.95rem',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                }}
              >
                <Sparkles size={15} />
                Weiter zu Schritt 3: Mini-Check
              </button>
              <button
                type="button"
                onClick={() => setView('overview')}
                className="btn btn-secondary"
                style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem' }}
              >
                Pause
              </button>
            </div>
          </div>

          <MicroQuestionCard
            question={practiceQuestion}
            targetSeconds={activeUnitStep.targetSeconds}
            immediateFeedback={true}
            showTimer={true}
            showHintButton={true}
            onAnswered={(isCorrect) => handlePracticeAnswer(isCorrect)}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 6: LEARNING UNIT STEP 3 ("Mini-Check", NO DIRECT FEEDBACK)   */}
      {/* ================================================================= */}
      {view === 'checkin' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <LearningUnitStepper activeStep={3} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4F46E5' }}>
                SCHRITT 3 · MINI-CHECK · AUFGABE {checkInIndex + 1} VON {WEEKLY_CHECKIN_LENGTH}
              </span>
              <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.25rem', color: '#0F172A' }}>
                {activeUnitStep.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setView('overview')}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
            >
              Zurück
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {checkInQuestions.map((q, idx) => (
              <div
                key={q.id}
                style={{
                  flex: 1,
                  height: 8,
                  borderRadius: '999px',
                  backgroundColor:
                    idx < checkInIndex ? '#10B981' : idx === checkInIndex ? '#4F46E5' : '#E2E8F0',
                }}
              />
            ))}
          </div>

          <MicroQuestionCard
            question={checkInQuestions[checkInIndex]}
            targetSeconds={activeUnitStep.targetSeconds}
            immediateFeedback={false}
            showTimer={true}
            showHintButton={false}
            abstractVisualAid={true}
            onAnswered={handleCheckInAnswer}
          />
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 7: CHECK-IN RESULT -> JOINT EVALUATION SUMMARY               */}
      {/* ================================================================= */}
      {view === 'checkin_result' && checkInOutcome && (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '18px',
            border: checkInOutcome.passed ? '2px solid #10B981' : '2px solid #FCD34D',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.35rem',
          }}
        >
          {checkInOutcome.passed ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Trophy size={38} color="#D97706" />
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#059669' }}>
                    EINHEIT GESCHAFFT! ({checkInOutcome.score} VON {checkInOutcome.total} RICHTIG & FLÜSSIG)
                  </div>
                  <h2 style={{ margin: '0.15rem 0 0', fontSize: '1.55rem', color: '#0F172A' }}>
                    {checkInOutcome.completedStep.celebrationText}
                  </h2>
                </div>
              </div>

              <GoalRoadmapCard goal={activeGoal} progress={progress} compact={true} />

              <MicroEvaluationSummary history={checkInHistory} />

              {checkInOutcome.nextStep ? (
                <div
                  style={{
                    backgroundColor: '#EEF2FF',
                    border: '1px solid #C7D2FE',
                    borderRadius: '14px',
                    padding: '1.25rem',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#4338CA', marginBottom: '0.25rem' }}>
                    NÄCHSTE EINHEIT FREIGESCHALTET ({checkInOutcome.nextStep.stageTitle})
                  </div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '0.35rem' }}>
                    {checkInOutcome.nextStep.title}
                  </div>
                  <div style={{ fontSize: '0.95rem', color: '#3730A3' }}>
                    {checkInOutcome.nextStep.subtitle}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    borderRadius: '14px',
                    padding: '1.25rem',
                    fontWeight: 700,
                    color: '#065F46',
                  }}
                >
                  Stark! Alle {activeGoal.steps.length} Einheiten von „{activeGoal.title}“ abgeschlossen!
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                {checkInOutcome.nextStep && (
                  <button
                    type="button"
                    onClick={() => handleStartLearningUnit(checkInOutcome.nextStep!.id)}
                    className="btn btn-primary"
                    style={{ backgroundColor: '#059669', padding: '0.85rem 1.5rem', fontWeight: 700, borderRadius: '12px' }}
                  >
                    Direkt nächste Einheit lernen
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setView('overview')}
                  className="btn btn-secondary"
                  style={{ padding: '0.85rem 1.5rem', fontWeight: 700, borderRadius: '12px' }}
                >
                  Zur Übersicht
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#B45309' }}>
                  MINI-CHECK: {checkInOutcome.score} VON {checkInOutcome.total} IN DER ZIELZEIT
                  {checkInOutcome.correctCount !== undefined && checkInOutcome.correctCount > checkInOutcome.score
                    ? ` (${checkInOutcome.correctCount} inhaltlich richtig)`
                    : ''}{' '}
                  · ZIEL: {WEEKLY_CHECKIN_PASS_THRESHOLD}/{WEEKLY_CHECKIN_LENGTH}
                </div>
                <h2 style={{ margin: '0.25rem 0 0.4rem', fontSize: '1.45rem', color: '#0F172A' }}>
                  Guter Anfang — hier ist unsere gemeinsame Auswertung!
                </h2>
              </div>

              <MicroEvaluationSummary
                history={checkInHistory}
                focusStepTitle={checkInOutcome.completedStep.title}
              />

              <div
                style={{
                  backgroundColor: '#F0F9FF',
                  border: '1px solid #BAE6FD',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  color: '#0C4A6E',
                }}
              >
                <strong>Tutor-Tipp:</strong> {checkInOutcome.completedStep.tutorTip}
              </div>

              <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleStartLearningUnit(checkInOutcome.completedStep.id)}
                  className="btn btn-primary"
                  style={{ padding: '0.85rem 1.5rem', fontWeight: 700, borderRadius: '12px' }}
                >
                  Einheit noch einmal lernen
                </button>
                <button
                  type="button"
                  onClick={() => setView('overview')}
                  className="btn btn-secondary"
                  style={{ padding: '0.85rem 1.5rem', fontWeight: 700, borderRadius: '12px' }}
                >
                  Zur Übersicht
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 8: FULL LEARNING LADDER                                      */}
      {/* ================================================================= */}
      {view === 'ladder' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid #E2E8F0',
              padding: '1rem 1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ fontSize: '0.92rem', color: '#475569' }}>
              <strong>Tutor-Steuerung:</strong> Wähle eine Einheit als Ziel, starte direkt die
              3-Schritt-Lerneinheit oder hake sie manuell ab.
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleStartPlacement(0)}
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.84rem' }}
              >
                <Compass size={15} />
                Start-Check neu starten
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.85rem', fontSize: '0.84rem', color: '#DC2626' }}
              >
                <RotateCcw size={15} />
                Fortschritt zurücksetzen
              </button>
            </div>
          </div>

          {activeGoal.stages.map((stage) => {
            const stageSteps = activeGoal.steps.filter((s) => s.stageId === stage.id);
            const masteredInStage = stageSteps.filter(
              (s) => progress.stepStates[s.id]?.status === 'mastered'
            ).length;

            return (
              <section
                key={stage.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1px solid #E2E8F0',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '0.9rem 1.25rem',
                    backgroundColor: '#F8FAFC',
                    borderBottom: '1px solid #E2E8F0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: stage.color,
                      }}
                    />
                    <strong style={{ color: '#0F172A', fontSize: '1rem' }}>{stage.title}</strong>
                    <span style={{ fontSize: '0.8rem', color: '#64748B' }}>({stage.gradeRange})</span>
                  </div>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569' }}>
                    {masteredInStage}/{stageSteps.length}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {stageSteps.map((step, idx) => {
                    const entry = progress.stepStates[step.id];
                    const isMastered = entry?.status === 'mastered';
                    const isCurrent = progress.currentFocusStepId === step.id;

                    return (
                      <div
                        key={step.id}
                        style={{
                          padding: '0.85rem 1.25rem',
                          borderBottom: idx < stageSteps.length - 1 ? '1px solid #F1F5F9' : 'none',
                          backgroundColor: isCurrent ? '#F0FDF4' : '#FFFFFF',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 260px' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleMastered(step.id)}
                            title={isMastered ? 'Als offen markieren' : 'Als geschafft abhaken'}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              border: isMastered ? 'none' : '2px solid #CBD5E1',
                              backgroundColor: isMastered ? '#10B981' : '#FFFFFF',
                              color: '#FFFFFF',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            {isMastered && <CheckCircle2 size={18} />}
                          </button>

                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>
                                #{step.order}
                              </span>
                              <strong style={{ color: '#0F172A', fontSize: '0.96rem' }}>
                                {step.title}
                              </strong>
                              <span
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 600,
                                  color: '#475569',
                                  backgroundColor: '#F1F5F9',
                                  padding: '0.1rem 0.45rem',
                                  borderRadius: '999px',
                                }}
                              >
                                {formatMicroSeconds(step.targetSeconds)}
                              </span>
                              {isCurrent && (
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    backgroundColor: '#059669',
                                    color: '#FFFFFF',
                                    padding: '0.1rem 0.5rem',
                                    borderRadius: '999px',
                                  }}
                                >
                                  AKTUELLES ZIEL
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.83rem', color: '#64748B' }}>{step.subtitle}</div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => handleSelectManualFocus(step.id)}
                              style={{
                                padding: '0.35rem 0.7rem',
                                borderRadius: '8px',
                                border: '1px solid #CBD5E1',
                                backgroundColor: '#FFFFFF',
                                color: '#334155',
                                fontSize: '0.8rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Als Ziel setzen
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartLearningUnit(step.id)}
                            style={{
                              padding: '0.35rem 0.7rem',
                              borderRadius: '8px',
                              border: '1px solid #C7D2FE',
                              backgroundColor: '#EEF2FF',
                              color: '#4338CA',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem',
                            }}
                          >
                            Lernen
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <StudentSwitcherModal isOpen={isSwitcherOpen} onClose={() => setIsSwitcherOpen(false)} />
      <DevWidget />
    </div>
  );
};

export default MicroStepsPage;
