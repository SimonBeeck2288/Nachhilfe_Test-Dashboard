import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Vault } from 'lucide-react';
import { useTestSession } from '../context/TestSessionContext';
import { StudentSwitcherModal } from '../components/StudentSwitcherModal';
import { DevWidget } from '../components/dev/DevWidget';
import {
  advancePlacement,
  createPlacementState,
  evaluateAnswerFluency,
  type PlacementState,
} from '../microsteps/engine';
import { PYTHAGORAS_STEPS } from '../microsteps/pythagorasCurriculum';
import type { MicroQuestion } from '../microsteps/types';
import { getDistrictForStep, getViceMissionMeta } from '../pythagoras/viceCityData';
import {
  coachResetDebugDays,
  coachShiftDebugDays,
  getDailyRecallSummary,
  getEffectiveNow,
  recordDailyRecallTopicOutcome,
} from '../pythagoras/viceCityDailyEngine';
import {
  applyFastTrackCalibration,
  awardBossRecoveryMinutes,
  awardBreakdownBonus,
  coachAdjustVault,
  coachToggleDistrictUnlocked,
  coachToggleMissionCleared,
  commitBossEntry,
  evaluateBossRun,
  evaluateDistrictRecap,
  evaluateMissionRun,
  generateDistrictBossQuestions,
  generateDistrictRecapQuestions,
  generateMissionRunQuestions,
  getDistrictAccessStatus,
  getMissionTier,
  getNextRecommendedAction,
  getNextRecommendedStepId,
  grantPreparedBossEquipment,
  redeemVaultMinutes,
} from '../pythagoras/viceCityEngine';
import {
  loadViceCityState,
  resetViceCityState,
  saveViceCityState,
  syncClearedStepsToMicroProgress,
} from '../pythagoras/viceCityStorage';
import type {
  BossEquipmentId,
  DailyRecallTopicReport,
  DueDailyTopic,
  MissionTier,
  NextRecommendedAction,
  ViceCityGameState,
  ViceDistrictId,
} from '../pythagoras/viceCityTypes';
import { ViceCityHud } from '../components/pythagoras/ViceCityHud';
import { DistrictMissionBoard } from '../components/pythagoras/DistrictMissionBoard';
import { BossLoadoutScreen } from '../components/pythagoras/BossLoadoutScreen';
import { DailyMissionArena } from '../components/pythagoras/DailyMissionArena';
import { DistrictRecapArena } from '../components/pythagoras/DistrictRecapArena';
import { HeistRunArena } from '../components/pythagoras/HeistRunArena';
import { CoachVaultDrawer } from '../components/pythagoras/CoachVaultDrawer';
import { KiCoachChatModal } from '../components/pythagoras/KiCoachChatModal';
import { VisualAidRenderer } from '../components/microsteps/VisualAidRenderer';
import { buildStagnationTeacherPrompt } from '../pythagoras/viceCityPromptBuilder';
import { getMissionTitle, TIER_LABELS } from '../pythagoras/viceCityTiers';
import '../styles/viceCity.css';

type ViceView =
  | { kind: 'board' }
  | { kind: 'mission'; stepId: string; districtId: ViceDistrictId; tier: MissionTier; questions: MicroQuestion[]; runKey: number }
  | { kind: 'boss_prep'; districtId: ViceDistrictId }
  | { kind: 'recap'; districtId: ViceDistrictId; questions: MicroQuestion[]; runKey: number }
  | { kind: 'daily_mission'; dueTopics: DueDailyTopic[]; runKey: number }
  | {
      kind: 'boss';
      districtId: ViceDistrictId;
      tier: MissionTier;
      questions: MicroQuestion[];
      runKey: number;
      wagerMinutes: number;
      purchasedEquipment: BossEquipmentId[];
    }
  | { kind: 'calibration'; placement: PlacementState; questionStartMs: number; bonusAwarded?: number };

function getDistrictIdForAction(action: NextRecommendedAction): ViceDistrictId {
  return action.kind === 'boss' || action.kind === 'recap'
    ? action.districtId
    : getDistrictForStep(action.stepId).id;
}

const ViceCityPythagorasPage: React.FC = () => {
  const { state, currentStudent, setAccessibilitySettings } = useTestSession();

  const activeStudentId = currentStudent?.id || state.studentId || 'guest_microsteps';
  const activeStudentName = currentStudent?.name || state.studentName || 'Player 1';
  const defaultCalmFx = Boolean(state.accessibilitySettings?.reducedSensory);

  const [gameState, setGameState] = useState<ViceCityGameState>(() =>
    loadViceCityState(activeStudentId, activeStudentName, defaultCalmFx)
  );
  const gameStateRef = useRef<ViceCityGameState>(gameState);
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  const [selectedDistrictId, setSelectedDistrictId] = useState<ViceDistrictId>(() =>
    getDistrictIdForAction(
      getNextRecommendedAction(loadViceCityState(activeStudentId, activeStudentName, defaultCalmFx))
    )
  );
  const [view, setView] = useState<ViceView>({ kind: 'board' });
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isCoachOpen, setIsCoachOpen] = useState(false);
  const [isBoardChatOpen, setIsBoardChatOpen] = useState(false);
  const [calibInput, setCalibInput] = useState('');

  useEffect(() => {
    const loaded = loadViceCityState(activeStudentId, activeStudentName, defaultCalmFx);
    setGameState(loaded);
    setSelectedDistrictId(getDistrictIdForAction(getNextRecommendedAction(loaded)));
    setView({ kind: 'board' });
  }, [activeStudentId, activeStudentName, defaultCalmFx]);

  const handleToggleCalmFx = useCallback(() => {
    setGameState((prev) => {
      const nextCalm = !prev.calmFx;
      const saved = saveViceCityState({ ...prev, calmFx: nextCalm });
      setAccessibilitySettings((acc) => ({
        ...acc,
        reducedSensory: nextCalm,
        preset: nextCalm ? 'direct_reduced_sensory' : 'standard',
      }));
      return saved;
    });
  }, [setAccessibilitySettings]);

  const handleStartRecap = useCallback(
    (districtId: ViceDistrictId) => {
      const seed = (gameState.completedDistrictRecaps?.[districtId]?.attempts ?? 0) * 3 + (Date.now() % 7);
      const questions = generateDistrictRecapQuestions(districtId, seed);
      setSelectedDistrictId(districtId);
      setView({ kind: 'recap', districtId, questions, runKey: Date.now() });
    },
    [gameState]
  );

  const handleCompleteRecap = useCallback(
    (districtId: ViceDistrictId, correctCount: number, totalCount: number) => {
      const outcome = evaluateDistrictRecap(gameState, districtId, correctCount, totalCount);
      const saved = saveViceCityState(outcome.updatedState);
      setGameState(saved);
      return { ...outcome, updatedState: saved };
    },
    [gameState]
  );

  const handleStartMission = useCallback(
    (stepId: string) => {
      const district = getDistrictForStep(stepId);
      const access = getDistrictAccessStatus(gameState, district.id);
      if (access === 'recap_required') {
        handleStartRecap(district.id);
        return;
      }
      if (access === 'locked') {
        setSelectedDistrictId(district.id);
        return;
      }
      const tier = getMissionTier(gameState, stepId);
      const seed = (gameState.clearedMissions[stepId]?.attempts ?? 0) * 4 + (Date.now() % 11);
      const questions = generateMissionRunQuestions(stepId, seed, tier);
      setSelectedDistrictId(district.id);
      setView({ kind: 'mission', stepId, districtId: district.id, tier, questions, runKey: Date.now() });
    },
    [gameState, handleStartRecap]
  );

  const handleStartBoss = useCallback((districtId: ViceDistrictId) => {
    setSelectedDistrictId(districtId);
    setView({ kind: 'boss_prep', districtId });
  }, []);

  const handleEarnBossEquipment = useCallback(
    (districtId: ViceDistrictId, equipmentId: BossEquipmentId) => {
      const updated = grantPreparedBossEquipment(gameState, districtId, equipmentId);
      setGameState(saveViceCityState(updated));
    },
    [gameState]
  );

  const handleConfirmBossLoadout = useCallback(
    (districtId: ViceDistrictId, wagerMinutes: number) => {
      const committed = commitBossEntry(gameState, districtId, wagerMinutes);
      const saved = saveViceCityState(committed.updatedState);
      setGameState(saved);
      const seed = (saved.clearedBosses[districtId]?.attempts ?? 0) * 6 + (Date.now() % 13);
      const questions = generateDistrictBossQuestions(districtId, seed, 2);
      setSelectedDistrictId(districtId);
      setView({
        kind: 'boss',
        districtId,
        tier: 2,
        questions,
        runKey: Date.now(),
        wagerMinutes: committed.wagerMinutes,
        purchasedEquipment: committed.purchasedEquipment,
      });
    },
    [gameState]
  );

  const handleBossRecoveryCracked = useCallback(
    (districtId: ViceDistrictId, minutes: number): number => {
      const { updatedState, earnedMinutes } = awardBossRecoveryMinutes(
        gameState,
        districtId,
        minutes
      );
      setGameState(saveViceCityState(updatedState));
      return earnedMinutes;
    },
    [gameState]
  );

  const handleBreakdownCracked = useCallback(
    (stepId: string): number => {
      const { updatedState, earnedMinutes } = awardBreakdownBonus(gameState, stepId);
      setGameState(saveViceCityState(updatedState));
      return earnedMinutes;
    },
    [gameState]
  );

  const handleCompleteMission = useCallback(
    (
      stepId: string,
      correctCount: number,
      totalCount: number,
      maxCombo: number,
      totalActiveSeconds: number,
      missedQuestions: Array<{ prompt: string; userAnswer: string; correctAnswer: string }> = []
    ) => {
      const outcome = evaluateMissionRun(
        gameState,
        stepId,
        correctCount,
        totalCount,
        maxCombo,
        totalActiveSeconds,
        getEffectiveNow(gameState)
      );
      const nowIso = new Date().toISOString();
      const codename = getViceMissionMeta(stepId).codename;
      const newMistakes = missedQuestions.map((m) => ({
        stepId,
        codename,
        prompt: m.prompt,
        userAnswer: m.userAnswer,
        correctAnswer: m.correctAnswer,
        timestamp: nowIso,
      }));
      const mergedMistakes = [...newMistakes, ...(outcome.updatedState.recentMistakes ?? [])].slice(0, 5);
      const saved = saveViceCityState({
        ...outcome.updatedState,
        recentMistakes: mergedMistakes,
      });
      setGameState(saved);
      if (outcome.passed) {
        syncClearedStepsToMicroProgress(activeStudentId, activeStudentName, [stepId]);
      }
      return { ...outcome, updatedState: saved };
    },
    [gameState, activeStudentId, activeStudentName]
  );

  const handleCompleteBoss = useCallback(
    (
      districtId: ViceDistrictId,
      correctCount: number,
      totalCount: number,
      totalActiveSeconds: number
    ) => {
      const activeWager = view.kind === 'boss' ? view.wagerMinutes : 0;
      const outcome = evaluateBossRun(
        gameState,
        districtId,
        correctCount,
        totalCount,
        totalActiveSeconds,
        activeWager
      );
      const saved = saveViceCityState(outcome.updatedState);
      setGameState(saved);
      return { ...outcome, updatedState: saved };
    },
    [gameState, view]
  );

  const handleStartFastTrack = useCallback(() => {
    setCalibInput('');
    setView({
      kind: 'calibration',
      placement: createPlacementState(0, 'pythagoras', 'coarse_to_fine'),
      questionStartMs: Date.now(),
    });
  }, []);

  const handleAnswerCalibration = (rawAnswer: string) => {
    if (view.kind !== 'calibration' || view.placement.isFinished) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;
    const step = PYTHAGORAS_STEPS[view.placement.currentStepIndex] ?? PYTHAGORAS_STEPS[0];
    const elapsed = Math.max(1, Math.round((Date.now() - view.questionStartMs) / 1000));
    const evalRes = evaluateAnswerFluency(step, view.placement.currentQuestion, trimmed, elapsed);
    const nextPlacement = advancePlacement(view.placement, evalRes);

    setCalibInput('');
    if (nextPlacement.isFinished) {
      const { updatedState, bonusMinutes } = applyFastTrackCalibration(
        gameState,
        nextPlacement.masteredStepIds
      );
      const saved = saveViceCityState(updatedState);
      setGameState(saved);
      syncClearedStepsToMicroProgress(activeStudentId, activeStudentName, nextPlacement.masteredStepIds);
      setSelectedDistrictId(getDistrictForStep(getNextRecommendedStepId(saved)).id);
      setView({
        kind: 'calibration',
        placement: nextPlacement,
        questionStartMs: Date.now(),
        bonusAwarded: bonusMinutes,
      });
    } else {
      setView({
        kind: 'calibration',
        placement: nextPlacement,
        questionStartMs: Date.now(),
      });
    }
  };

  const handleRedeemMinutes = useCallback(
    (minutes: number, note?: string) => {
      const updated = redeemVaultMinutes(gameState, minutes, note);
      setGameState(saveViceCityState(updated));
    },
    [gameState]
  );

  const handleAdjustVault = useCallback(
    (deltaMinutes: number, note: string) => {
      const updated = coachAdjustVault(gameState, deltaMinutes, note);
      setGameState(saveViceCityState(updated));
    },
    [gameState]
  );

  const handleToggleMission = useCallback(
    (stepId: string) => {
      const updated = coachToggleMissionCleared(gameState, stepId);
      setGameState(saveViceCityState(updated));
    },
    [gameState]
  );

  const handleToggleDistrictUnlock = useCallback(
    (districtId: ViceDistrictId) => {
      const updated = coachToggleDistrictUnlocked(gameState, districtId);
      setGameState(saveViceCityState(updated));
    },
    [gameState]
  );

  const handleStartDailyMission = useCallback(() => {
    const summary = getDailyRecallSummary(gameStateRef.current);
    if (summary.dueTopics.length === 0) return;
    setView({
      kind: 'daily_mission',
      dueTopics: summary.dueTopics,
      runKey: Date.now(),
    });
  }, []);

  const handleCompleteDailyTopic = useCallback(
    (input: {
      stepId: string;
      startingTier: MissionTier;
      resolvedTier: MissionTier;
      cleanFirstTry: boolean;
      wasFast: boolean;
      droppedToTier1AndFailed: boolean;
    }): DailyRecallTopicReport => {
      const { report, updatedState } = recordDailyRecallTopicOutcome(
        gameStateRef.current,
        input
      );
      const saved = saveViceCityState(updatedState);
      gameStateRef.current = saved;
      setGameState(saved);
      return report;
    },
    []
  );

  const handleShiftDebugDays = useCallback((deltaDays: number) => {
    const updated = coachShiftDebugDays(gameStateRef.current, deltaDays);
    const saved = saveViceCityState(updated);
    gameStateRef.current = saved;
    setGameState(saved);
  }, []);

  const handleResetDebugDays = useCallback(() => {
    const updated = coachResetDebugDays(gameStateRef.current);
    const saved = saveViceCityState(updated);
    gameStateRef.current = saved;
    setGameState(saved);
  }, []);

  const handleResetGame = useCallback(() => {
    const fresh = resetViceCityState(activeStudentId, activeStudentName, gameState.calmFx);
    setGameState(fresh);
    setSelectedDistrictId(getDistrictForStep(getNextRecommendedStepId(fresh)).id);
    setView({ kind: 'board' });
  }, [activeStudentId, activeStudentName, gameState.calmFx]);

  return (
    <div
      className={`vice-city-shell${gameState.calmFx ? ' calm-fx' : ''}`}
      data-testid="vice-city-pythagoras-page"
    >
      <div className="vice-city-inner">
        <ViceCityHud
          gameState={gameState}
          studentName={activeStudentName}
          onOpenStudentSwitcher={() => setIsSwitcherOpen(true)}
          onToggleCalmFx={handleToggleCalmFx}
          onStartFastTrack={handleStartFastTrack}
          onOpenCoachDrawer={() => setIsCoachOpen(true)}
          onOpenKiCoachChat={() => setIsBoardChatOpen(true)}
        />

        {view.kind === 'board' && (
          <DistrictMissionBoard
            gameState={gameState}
            selectedDistrictId={selectedDistrictId}
            onSelectDistrict={setSelectedDistrictId}
            onStartMission={handleStartMission}
            onStartBoss={handleStartBoss}
            onStartRecap={handleStartRecap}
            onStartDailyMission={handleStartDailyMission}
          />
        )}

        {view.kind === 'daily_mission' && (
          <DailyMissionArena
            key={view.runKey}
            dueTopics={view.dueTopics}
            studentName={activeStudentName}
            calmFx={gameState.calmFx}
            onCompleteTopic={handleCompleteDailyTopic}
            onBackToBoard={() => setView({ kind: 'board' })}
          />
        )}

        {view.kind === 'recap' && (
          <DistrictRecapArena
            key={view.runKey}
            targetDistrictId={view.districtId}
            questions={view.questions}
            studentName={activeStudentName}
            calmFx={gameState.calmFx}
            onCompleteRecap={handleCompleteRecap}
            onEnterDistrict={(dId) => {
              setSelectedDistrictId(dId);
              setView({ kind: 'board' });
            }}
            onRetryRecap={handleStartRecap}
            onBackToBoard={() => setView({ kind: 'board' })}
          />
        )}

        {view.kind === 'boss_prep' && (
          <BossLoadoutScreen
            gameState={gameState}
            districtId={view.districtId}
            onCancel={() => setView({ kind: 'board' })}
            onEarnEquipment={(eqId) => handleEarnBossEquipment(view.districtId, eqId)}
            onLaunchBoss={(wager) => handleConfirmBossLoadout(view.districtId, wager)}
          />
        )}

        {(view.kind === 'mission' || view.kind === 'boss') && (
          <HeistRunArena
            key={view.runKey}
            mode={view.kind}
            stepId={view.kind === 'mission' ? view.stepId : undefined}
            districtId={view.districtId}
            tier={view.tier}
            studentName={activeStudentName}
            questions={view.questions}
            calmFx={gameState.calmFx}
            wagerMinutes={view.kind === 'boss' ? view.wagerMinutes : 0}
            purchasedEquipment={view.kind === 'boss' ? view.purchasedEquipment : []}
            onCompleteMission={handleCompleteMission}
            onCompleteBoss={handleCompleteBoss}
            onBreakdownCracked={handleBreakdownCracked}
            onBossRecoveryCracked={handleBossRecoveryCracked}
            onStartBoss={handleStartBoss}
            onBackToBoard={() => {
              if (view.kind === 'boss') {
                setSelectedDistrictId(getDistrictIdForAction(getNextRecommendedAction(gameState)));
              }
              setView({ kind: 'board' });
            }}
            onRetry={() => {
              if (view.kind === 'mission') {
                handleStartMission(view.stepId);
              } else {
                handleStartBoss(view.districtId);
              }
            }}
            onContinueNext={() => {
              const nextAction = getNextRecommendedAction(gameState);
              if (nextAction.kind === 'boss') {
                handleStartBoss(nextAction.districtId);
              } else if (nextAction.kind === 'recap') {
                handleStartRecap(nextAction.districtId);
              } else {
                handleStartMission(nextAction.stepId);
              }
            }}
          />
        )}

        {view.kind === 'calibration' && (
          <section className="vice-hero-card" style={{ padding: '1.5rem', maxWidth: 700, width: '100%', margin: '0 auto' }}>
            {!view.placement.isFinished ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 900, color: '#00F0FF', letterSpacing: '0.06em' }}>
                    <Compass size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    SPEED-CALIBRATION (SICHERE BASICS ÜBERSPRINGEN)
                  </span>
                  <button
                    type="button"
                    onClick={() => setView({ kind: 'board' })}
                    className="vice-btn-ghost"
                    style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem' }}
                  >
                    <ArrowLeft size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Zurück
                  </button>
                </div>

                <div style={{ fontSize: '0.86rem', color: '#94A3B8' }}>
                  Check {view.placement.totalAnswered + 1} · Wenn du hier triffst, überspringen wir ganze Basis-Stufen.
                </div>

                <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: '#FFFFFF' }}>
                  {view.placement.currentQuestion.prompt}
                </h2>

                {view.placement.currentQuestion.visualAid && (
                  <VisualAidRenderer
                    aid={view.placement.currentQuestion.visualAid}
                    theme="vice"
                    abstractMode={true}
                  />
                )}

                {view.placement.currentQuestion.inputMode === 'choice' && view.placement.currentQuestion.options ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.65rem' }}>
                    {view.placement.currentQuestion.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswerCalibration(opt)}
                        className="vice-btn-ghost"
                        style={{ padding: '0.85rem', fontSize: '1rem' }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAnswerCalibration(calibInput);
                    }}
                    style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center' }}
                  >
                    <input
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      value={calibInput}
                      onChange={(e) => setCalibInput(e.target.value)}
                      placeholder="Antwort..."
                      style={{
                        width: 190,
                        padding: '0.75rem 0.9rem',
                        borderRadius: '10px',
                        border: '1.5px solid rgba(0, 240, 255, 0.5)',
                        backgroundColor: '#070916',
                        color: '#FFFFFF',
                        fontSize: '1.2rem',
                        fontWeight: 800,
                        textAlign: 'center',
                      }}
                    />
                    <button type="submit" disabled={!calibInput.trim()} className="vice-btn-cyan" style={{ padding: '0.75rem 1.2rem' }}>
                      Weiter
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 900, color: '#00E676', letterSpacing: '0.06em' }}>
                  CALIBRATION COMPLETE
                </div>
                <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#FFFFFF' }}>
                  {view.placement.masteredStepIds.length > 0
                    ? `${view.placement.masteredStepIds.length} Basis-Missionen freigeschaltet!`
                    : 'Perfekter Startpunkt direkt bei Mission 1!'}
                </h2>
                <p style={{ margin: 0, color: '#CBD5E1', fontSize: '0.95rem' }}>
                  Nächster Fokus:{' '}
                  <strong style={{ color: '#00F0FF' }}>
                    {getViceMissionMeta(getNextRecommendedStepId(gameState)).codename}
                  </strong>
                </p>
                {Boolean(view.bonusAwarded) && (
                  <div className="vice-vault-pill" style={{ padding: '0.75rem 1rem', borderRadius: '12px', display: 'inline-flex', alignItems: 'center', gap: '0.6rem', width: 'fit-content' }}>
                    <Vault size={20} color="#FFB800" />
                    <strong style={{ color: '#FFB800' }}>+{view.bonusAwarded} MIN GTA 6 Calibration-Bonus</strong>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setView({ kind: 'board' })}
                    className="vice-btn-ghost"
                    style={{ padding: '0.7rem 1.1rem' }}
                  >
                    Zur Karte
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartMission(getNextRecommendedStepId(gameState))}
                    className="vice-btn-primary"
                    style={{ padding: '0.7rem 1.25rem' }}
                  >
                    Direkt starten
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Subtle footer link to classic /microsteps (for ESA basics / coach view) */}
        <footer
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
            paddingTop: '0.5rem',
            fontSize: '0.78rem',
            color: '#64748B',
          }}
        >
          <span>Kein Audio · Einsatz & Wiederholungen geben immer Loot</span>
          <Link to="/microsteps" style={{ color: '#94A3B8', textDecoration: 'underline' }}>
            Klassische Ansicht & ESA-Grundlagen (/microsteps)
          </Link>
        </footer>
      </div>

      <CoachVaultDrawer
        isOpen={isCoachOpen}
        gameState={gameState}
        onClose={() => setIsCoachOpen(false)}
        onRedeemMinutes={handleRedeemMinutes}
        onAdjustVault={handleAdjustVault}
        onToggleMission={handleToggleMission}
        onToggleDistrictUnlock={handleToggleDistrictUnlock}
        onShiftDebugDays={handleShiftDebugDays}
        onResetDebugDays={handleResetDebugDays}
        onResetGame={handleResetGame}
      />

      {(() => {
        const focusId = getNextRecommendedStepId(gameState);
        const focusMeta = getViceMissionMeta(focusId);
        const focusTier = getMissionTier(gameState, focusId);
        const clearedCodenames = Object.keys(gameState.clearedMissions).map(
          (id) => getViceMissionMeta(id).codename
        );
        const recentForPrompt = (gameState.recentMistakes ?? []).slice(0, 3).map((m) => ({
          prompt: m.prompt,
          userAnswer: m.userAnswer,
          correctAnswer: m.correctAnswer,
        }));
        return (
          <KiCoachChatModal
            isOpen={isBoardChatOpen}
            onClose={() => setIsBoardChatOpen(false)}
            missionLabel={`${focusMeta.codename} · ${TIER_LABELS[focusTier]}`}
            systemPrompt={buildStagnationTeacherPrompt({
              studentName: activeStudentName,
              missionCodename: focusMeta.codename,
              stepTitle: getMissionTitle(focusId),
              tier: focusTier,
              consecutiveFails: gameState.consecutiveFailsByStep?.[focusId] ?? 0,
              recentlyClearedCodenames: clearedCodenames,
              missedQuestions: recentForPrompt,
            })}
          />
        );
      })()}

      <StudentSwitcherModal isOpen={isSwitcherOpen} onClose={() => setIsSwitcherOpen(false)} />
      <DevWidget />
    </div>
  );
};

export default ViceCityPythagorasPage;
