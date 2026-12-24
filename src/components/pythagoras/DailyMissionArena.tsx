import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Flame,
  ShieldAlert,
  TrendingDown,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { isMicroAnswerCorrect } from '../../microsteps/engine';
import type { MicroQuestion } from '../../microsteps/types';
import { getViceMissionMeta } from '../../pythagoras/viceCityData';
import {
  computeNextSpacedRepetitionState,
  generateDailyRecallQuestion,
} from '../../pythagoras/viceCityDailyEngine';
import { getMissionTitle, TIER_LABELS } from '../../pythagoras/viceCityTiers';
import type {
  DailyRecallTopicReport,
  DueDailyTopic,
  MissionTier,
  RunQuestionOutcome,
} from '../../pythagoras/viceCityTypes';
import { BreakdownMinigame } from './BreakdownMinigame';
import { ViceMissionScene } from './ViceMissionScene';

interface DailyMissionArenaProps {
  dueTopics: DueDailyTopic[];
  studentName: string;
  calmFx: boolean;
  onCompleteTopic: (input: {
    stepId: string;
    startingTier: MissionTier;
    resolvedTier: MissionTier;
    cleanFirstTry: boolean;
    wasFast: boolean;
    droppedToTier1AndFailed: boolean;
  }) => DailyRecallTopicReport;
  onBackToBoard: () => void;
}

type TopicPhase = 'check' | 'recovery' | 'topic_done';

const DEFAULT_TARGET_SECONDS = 20;

export const DailyMissionArena: React.FC<DailyMissionArenaProps> = ({
  dueTopics,
  studentName,
  calmFx,
  onCompleteTopic,
  onBackToBoard,
}) => {
  const [topicIdx, setTopicIdx] = useState(0);
  const [phase, setPhase] = useState<TopicPhase>('check');
  const [checkSlot, setCheckSlot] = useState<0 | 1>(0);
  const [currentTier, setCurrentTier] = useState<MissionTier>(
    dueTopics[0]?.startingTier ?? 1
  );
  const [seedCounter, setSeedCounter] = useState(0);
  const [droppedToTier1AndFailed, setDroppedToTier1AndFailed] = useState(false);
  const [allFastSoFar, setAllFastSoFar] = useState(true);
  const [hadMistakeInTopic, setHadMistakeInTopic] = useState(false);

  const [currentQuestion, setCurrentQuestion] = useState<MicroQuestion>(() => {
    const first = dueTopics[0];
    return first
      ? generateDailyRecallQuestion(first.stepId, first.startingTier, 1)
      : generateDailyRecallQuestion('py-01', 1, 1);
  });

  const [inputVal, setInputVal] = useState('');
  const [lastOutcome, setLastOutcome] = useState<RunQuestionOutcome | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [activeTopicReport, setActiveTopicReport] = useState<DailyRecallTopicReport | null>(null);
  const [completedReports, setCompletedReports] = useState<DailyRecallTopicReport[]>([]);
  const [isRunFinished, setIsRunFinished] = useState(dueTopics.length === 0);

  const inputRef = useRef<HTMLInputElement>(null);
  const questionStartMsRef = useRef<number>(Date.now());

  const activeTopic = dueTopics[topicIdx];
  const targetSeconds = currentQuestion.targetSeconds ?? DEFAULT_TARGET_SECONDS;

  // Reset question timer & focus input whenever a fresh question appears
  useEffect(() => {
    questionStartMsRef.current = Date.now();
    if (!lastOutcome && phase !== 'topic_done' && !isRunFinished && currentQuestion.inputMode === 'number') {
      inputRef.current?.focus();
    }
  }, [currentQuestion.id, lastOutcome, phase, isRunFinished, currentQuestion.inputMode]);

  const totalEarnedMinutesSoFar = completedReports.reduce(
    (sum, r) => sum + r.earnedMinutes + r.instantBonusMinutes,
    0
  );
  const totalEarnedXpSoFar = completedReports.reduce((sum, r) => sum + r.respectEarned, 0);

  const loadNextQuestion = useCallback(
    (stepId: string, tier: MissionTier, nextSeed: number) => {
      setSeedCounter(nextSeed);
      setCurrentQuestion(generateDailyRecallQuestion(stepId, tier, nextSeed));
      setInputVal('');
      setLastOutcome(null);
      setShowBreakdown(false);
    },
    []
  );

  const finalizeTopic = useCallback(
    (args: {
      cleanFirstTry: boolean;
      wasFast: boolean;
      resolvedTier: MissionTier;
      droppedT1: boolean;
    }) => {
      if (!activeTopic) return;
      const report = onCompleteTopic({
        stepId: activeTopic.stepId,
        startingTier: activeTopic.startingTier,
        resolvedTier: args.resolvedTier,
        cleanFirstTry: args.cleanFirstTry,
        wasFast: args.wasFast,
        droppedToTier1AndFailed: args.droppedT1,
      });
      setActiveTopicReport(report);
      setCompletedReports((prev) => [...prev, report]);
      setPhase('topic_done');
    },
    [activeTopic, onCompleteTopic]
  );

  const handleSubmit = useCallback(
    (rawAnswer: string) => {
      if (!activeTopic || lastOutcome || phase === 'topic_done' || isRunFinished) return;
      const trimmed = rawAnswer.trim();
      if (!trimmed) return;

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - questionStartMsRef.current) / 1000)
      );
      const isCorrect = isMicroAnswerCorrect(currentQuestion, trimmed);
      const meta = getViceMissionMeta(activeTopic.stepId);
      const wasThisFast = elapsedSeconds <= targetSeconds;

      const outcome: RunQuestionOutcome = {
        question: currentQuestion,
        userAnswer: trimmed,
        isCorrect,
        elapsedSeconds,
        proTip: currentQuestion.hint || meta.proTip,
      };
      setLastOutcome(outcome);

      if (phase === 'check') {
        if (isCorrect) {
          const nextFast = allFastSoFar && wasThisFast;
          setAllFastSoFar(nextFast);
          if (checkSlot === 1) {
            // Instant completion on 2/2 clean first try!
            finalizeTopic({
              cleanFirstTry: true,
              wasFast: nextFast,
              resolvedTier: activeTopic.startingTier,
              droppedT1: false,
            });
          }
        } else {
          setHadMistakeInTopic(true);
          if (currentTier === 1) {
            setDroppedToTier1AndFailed(true);
          }
        }
      } else if (phase === 'recovery') {
        if (isCorrect) {
          finalizeTopic({
            cleanFirstTry: false,
            wasFast: false,
            resolvedTier: currentTier,
            droppedT1: droppedToTier1AndFailed,
          });
        } else if (currentTier === 1) {
          setDroppedToTier1AndFailed(true);
        }
      }
    },
    [
      activeTopic,
      allFastSoFar,
      checkSlot,
      currentQuestion,
      currentTier,
      droppedToTier1AndFailed,
      finalizeTopic,
      isRunFinished,
      lastOutcome,
      phase,
      targetSeconds,
    ]
  );

  const handleAdvanceQuestion = useCallback(() => {
    if (!activeTopic || !lastOutcome || phase === 'topic_done' || isRunFinished) return;
    const nextSeed = seedCounter + 3 + (checkSlot === 0 ? 1 : 2);

    if (phase === 'check') {
      if (lastOutcome.isCorrect && checkSlot === 0) {
        setCheckSlot(1);
        loadNextQuestion(activeTopic.stepId, activeTopic.startingTier, nextSeed);
        return;
      }
      if (!lastOutcome.isCorrect) {
        // Drop down 1 tier into recovery phase
        const lowered = Math.max(1, currentTier - 1) as MissionTier;
        setCurrentTier(lowered);
        setPhase('recovery');
        loadNextQuestion(activeTopic.stepId, lowered, nextSeed);
        return;
      }
    }

    if (phase === 'recovery' && !lastOutcome.isCorrect) {
      const lowered = Math.max(1, currentTier - 1) as MissionTier;
      setCurrentTier(lowered);
      loadNextQuestion(activeTopic.stepId, lowered, nextSeed);
    }
  }, [
    activeTopic,
    checkSlot,
    currentTier,
    isRunFinished,
    lastOutcome,
    loadNextQuestion,
    phase,
    seedCounter,
  ]);

  const handleNextTopic = useCallback(() => {
    const nextIdx = topicIdx + 1;
    if (nextIdx >= dueTopics.length) {
      setIsRunFinished(true);
      return;
    }
    const nextTopic = dueTopics[nextIdx];
    setTopicIdx(nextIdx);
    setPhase('check');
    setCheckSlot(0);
    setCurrentTier(nextTopic.startingTier);
    setDroppedToTier1AndFailed(false);
    setAllFastSoFar(true);
    setHadMistakeInTopic(false);
    setActiveTopicReport(null);
    loadNextQuestion(nextTopic.stepId, nextTopic.startingTier, seedCounter + 7);
  }, [dueTopics, loadNextQuestion, seedCounter, topicIdx]);

  // Global keyboard shortcuts: Enter to advance, 1-4 for multiple-choice options
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (isRunFinished) {
        if (e.key === 'Enter' && !isInput) {
          e.preventDefault();
          onBackToBoard();
        }
        return;
      }

      if (phase === 'topic_done') {
        if (e.key === 'Enter' && !isInput) {
          e.preventDefault();
          handleNextTopic();
        }
        return;
      }

      if (lastOutcome && !showBreakdown) {
        if (e.key === 'Enter' && !isInput) {
          e.preventDefault();
          handleAdvanceQuestion();
        }
        return;
      }

      if (!lastOutcome && currentQuestion.inputMode === 'choice' && currentQuestion.options) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentQuestion.options.length && !isInput) {
          e.preventDefault();
          handleSubmit(currentQuestion.options[idx]);
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    currentQuestion.inputMode,
    currentQuestion.options,
    handleAdvanceQuestion,
    handleNextTopic,
    handleSubmit,
    isRunFinished,
    lastOutcome,
    onBackToBoard,
    phase,
    showBreakdown,
  ]);

  // FINAL SUMMARY SCREEN
  if (isRunFinished) {
    const totalMinutes = completedReports.reduce(
      (sum, r) => sum + r.earnedMinutes + r.instantBonusMinutes,
      0
    );
    const totalInstantBonus = completedReports.reduce((sum, r) => sum + r.instantBonusMinutes, 0);
    const totalXp = completedReports.reduce((sum, r) => sum + r.respectEarned, 0);
    const cleanCount = completedReports.filter((r) => r.cleanFirstTry).length;

    return (
      <section
        className={calmFx ? 'vice-card' : 'vice-daily-hero-card'}
        data-testid="daily-mission-summary"
        style={{ padding: '1.6rem', maxWidth: 780, width: '100%', margin: '0 auto' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#FFB800', fontSize: '0.78rem', fontWeight: 900, letterSpacing: '0.07em' }}>
            <Trophy size={18} />
            TAGESMISSION ABGESCHLOSSEN · {studentName.toUpperCase()}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 900, color: '#FFFFFF' }}>
            Gedächtnis-Tresor aufgefüllt!
          </h1>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '0.75rem',
            }}
          >
            <div className="vice-vault-pill" style={{ padding: '0.9rem', borderRadius: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FDE68A' }}>TRESOR-LOOT</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#FFB800' }}>+{totalMinutes} Min</div>
              <div style={{ fontSize: '0.7rem', color: '#CBD5E1' }}>ohne Wochen-Dämpfung</div>
            </div>
            <div style={{ padding: '0.9rem', borderRadius: '14px', backgroundColor: 'rgba(0, 230, 118, 0.12)', border: '1px solid rgba(0, 230, 118, 0.45)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#86EFAC' }}>INSTANT-BONUS</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#00E676' }}>+{totalInstantBonus} Min</div>
              <div style={{ fontSize: '0.7rem', color: '#CBD5E1' }}>Speed-Treffer</div>
            </div>
            <div style={{ padding: '0.9rem', borderRadius: '14px', backgroundColor: 'rgba(0, 240, 255, 0.12)', border: '1px solid rgba(0, 240, 255, 0.45)', textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#A5F3FC' }}>RESPECT-XP</div>
              <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#00F0FF' }}>+{totalXp} XP</div>
              <div style={{ fontSize: '0.7rem', color: '#CBD5E1' }}>{cleanCount}/{completedReports.length} direkt sicher</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {completedReports.map((r) => (
              <div
                key={r.stepId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(8, 9, 20, 0.72)',
                  border: `1px solid ${r.cleanFirstTry ? 'rgba(0, 230, 118, 0.4)' : 'rgba(255, 184, 0, 0.4)'}`,
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {r.cleanFirstTry ? (
                    <CheckCircle2 size={16} color="#00E676" />
                  ) : (
                    <ShieldAlert size={16} color="#FFB800" />
                  )}
                  <strong style={{ color: '#FFFFFF' }}>{getMissionTitle(r.stepId)}</strong>
                  <span style={{ color: '#94A3B8', fontSize: '0.76rem' }}>
                    {r.prevIntervalDays}T → <strong style={{ color: r.cleanFirstTry ? '#00E676' : '#FFB800' }}>{r.nextIntervalDays}T</strong>
                    {r.longTermMastered ? ' · Langzeit-Gefestigt!' : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 800 }}>
                  {r.wasFast && r.cleanFirstTry && (
                    <span style={{ color: '#FFB800', fontSize: '0.74rem' }}>⚡ Instant</span>
                  )}
                  <span style={{ color: '#00E676' }}>+{r.earnedMinutes + r.instantBonusMinutes} Min</span>
                  <span style={{ color: '#00F0FF', fontSize: '0.78rem' }}>+{r.respectEarned} XP</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              data-testid="daily-summary-back-btn"
              onClick={onBackToBoard}
              className="vice-btn-cyan"
              style={{
                padding: '0.85rem 1.5rem',
                fontSize: '0.98rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              Zurück zur Karte
              <span style={{ fontSize: '0.72rem', backgroundColor: 'rgba(0,0,0,0.2)', padding: '0.12rem 0.4rem', borderRadius: '6px' }}>
                Enter ↵
              </span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!activeTopic) return null;

  const previewNextIfClean = computeNextSpacedRepetitionState(
    activeTopic.record,
    { cleanFirstTry: true, droppedToTier1AndFailed: false },
    activeTopic.record.dueDay
  );

  return (
    <section
      data-testid="daily-mission-arena"
      style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: 820, width: '100%', margin: '0 auto' }}
    >
      {/* Top Progress Strip */}
      <div
        className="vice-card"
        style={{
          padding: '0.85rem 1.15rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onBackToBoard}
              className="vice-btn-ghost"
              style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
            >
              <ArrowLeft size={14} /> Karte
            </button>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 900, color: '#FFB800', letterSpacing: '0.05em' }}>
              <Flame size={14} />
              TAGESMISSION · THEMA {topicIdx + 1}/{dueTopics.length}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.8rem', fontWeight: 800 }}>
            <span style={{ color: '#FFB800' }}>+{totalEarnedMinutesSoFar} Min</span>
            <span style={{ color: '#00F0FF' }}>+{totalEarnedXpSoFar} XP</span>
            <span
              style={{
                padding: '0.16rem 0.5rem',
                borderRadius: '999px',
                backgroundColor: 'rgba(255, 184, 0, 0.2)',
                border: '1px solid rgba(255, 184, 0, 0.6)',
                color: '#FDE68A',
                fontSize: '0.72rem',
              }}
            >
              {activeTopic.cadencePercent}% Kadenz
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {dueTopics.map((topic, idx) => {
            const done = idx < topicIdx || (idx === topicIdx && phase === 'topic_done');
            const active = idx === topicIdx && phase !== 'topic_done';
            return (
              <div
                key={topic.stepId}
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.55rem',
                  borderRadius: '999px',
                  backgroundColor: done
                    ? 'rgba(0, 230, 118, 0.2)'
                    : active
                      ? 'rgba(255, 184, 0, 0.24)'
                      : 'rgba(30, 41, 59, 0.7)',
                  border: `1px solid ${done ? '#00E676' : active ? '#FFB800' : 'rgba(148, 163, 184, 0.25)'}`,
                  color: done ? '#86EFAC' : active ? '#FDE68A' : '#94A3B8',
                }}
              >
                {done ? '✓ ' : ''}{getMissionTitle(topic.stepId)}
              </div>
            );
          })}
        </div>
      </div>

      {/* TOPIC RESOLVED BANNER */}
      {phase === 'topic_done' && activeTopicReport && (
        <div
          data-testid="daily-topic-result"
          className={
            activeTopicReport.cleanFirstTry
              ? activeTopicReport.wasFast
                ? 'vice-instant-burst'
                : 'vice-mission-passed-banner'
              : 'vice-card'
          }
          style={{
            padding: '1.5rem',
            borderRadius: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
            borderColor: activeTopicReport.cleanFirstTry ? undefined : '#FFB800',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.8rem', fontWeight: 900, letterSpacing: '0.07em', color: activeTopicReport.cleanFirstTry ? (activeTopicReport.wasFast ? '#FFB800' : '#00E676') : '#FDE68A' }}>
            {activeTopicReport.cleanFirstTry ? (
              activeTopicReport.wasFast ? (
                <>
                  <Zap size={18} />
                  INSTANT-TREFFER! SPEED-BONUS KASSIERT
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  GEFESTIGT! 2/2 AUF {TIER_LABELS[activeTopicReport.startingTier].toUpperCase()}
                </>
              )
            ) : (
              <>
                <Brain size={18} />
                WIEDER VERANKERT (STUFEN-KORREKTUR)
              </>
            )}
          </div>

          <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900, color: '#FFFFFF' }}>
            {getMissionTitle(activeTopicReport.stepId)}
          </h2>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span className="vice-vault-pill" style={{ padding: '0.45rem 0.85rem', borderRadius: '10px', fontWeight: 900, color: '#FFB800', fontSize: '0.95rem' }}>
              +{activeTopicReport.earnedMinutes + activeTopicReport.instantBonusMinutes} Min GTA 6
              {activeTopicReport.instantBonusMinutes > 0 && (
                <span style={{ color: '#00E676', fontSize: '0.78rem', marginLeft: 6 }}>
                  (inkl. +{activeTopicReport.instantBonusMinutes} Instant)
                </span>
              )}
            </span>
            <span style={{ padding: '0.45rem 0.85rem', borderRadius: '10px', backgroundColor: 'rgba(0, 240, 255, 0.14)', border: '1px solid rgba(0, 240, 255, 0.45)', fontWeight: 900, color: '#00F0FF', fontSize: '0.95rem' }}>
              +{activeTopicReport.respectEarned} Respect-XP
            </span>
            <span style={{ padding: '0.45rem 0.85rem', borderRadius: '10px', backgroundColor: 'rgba(15, 23, 42, 0.8)', border: '1px solid rgba(148, 163, 184, 0.35)', fontWeight: 800, color: '#E2E8F0', fontSize: '0.88rem' }}>
              Intervall: {activeTopicReport.prevIntervalDays}T →{' '}
              <strong style={{ color: activeTopicReport.cleanFirstTry ? '#00E676' : '#FFB800' }}>
                {activeTopicReport.nextIntervalDays}T
              </strong>
              {activeTopicReport.longTermMastered ? ' · Langzeit-Gefestigt!' : ''}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              data-testid="daily-next-topic-btn"
              onClick={handleNextTopic}
              className="vice-btn-primary"
              style={{
                padding: '0.85rem 1.45rem',
                fontSize: '0.96rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              {topicIdx + 1 < dueTopics.length ? 'Nächstes Thema' : 'Auswertung anzeigen'}
              <ArrowRight size={17} />
              <span style={{ fontSize: '0.72rem', backgroundColor: 'rgba(0,0,0,0.28)', padding: '0.12rem 0.4rem', borderRadius: '6px' }}>
                Enter ↵
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE QUESTION CARD */}
      {phase !== 'topic_done' && (
        <div
          className="vice-hero-card"
          style={{
            padding: '1.4rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            borderColor: phase === 'recovery' ? 'rgba(255, 184, 0, 0.68)' : 'rgba(0, 240, 255, 0.45)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 900,
                  padding: '0.18rem 0.55rem',
                  borderRadius: '999px',
                  backgroundColor: phase === 'check' ? 'rgba(0, 240, 255, 0.18)' : 'rgba(255, 184, 0, 0.2)',
                  border: `1px solid ${phase === 'check' ? 'rgba(0, 240, 255, 0.5)' : 'rgba(255, 184, 0, 0.6)'}`,
                  color: phase === 'check' ? '#00F0FF' : '#FDE68A',
                }}
              >
                {phase === 'check'
                  ? `RECALL-CHECK ${checkSlot + 1}/2`
                  : 'STUFEN-WIEDERAUFBAU (1 TREFFER REICHT)'}
              </span>
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#CBD5E1' }}>
                {TIER_LABELS[currentTier]}
              </span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94A3B8' }}>
                Intervall: {activeTopic.record.intervalDays}T → {previewNextIfClean.intervalDays}T
              </span>
            </div>

            {phase === 'check' && !hadMistakeInTopic && (
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#FFB800', display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
                <Zap size={13} /> ≤ {targetSeconds}s = Instant-Bonus (+{activeTopic.instantBonusMinutes} Min)
              </span>
            )}
          </div>

          {phase === 'recovery' && (
            <div
              data-testid="daily-recovery-banner"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 184, 0, 0.12)',
                border: '1px solid rgba(255, 184, 0, 0.45)',
                color: '#FDE68A',
                fontSize: '0.82rem',
                fontWeight: 700,
              }}
            >
              <TrendingDown size={15} color="#FFB800" />
              Kein Problem! Wir gehen eine Stufe runter auf <strong>{TIER_LABELS[currentTier]}</strong> — sobald 1 Aufgabe sitzt, ist das Thema wieder verankert.
            </div>
          )}

          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', marginBottom: '0.2rem' }}>
              {getMissionTitle(activeTopic.stepId)}
            </div>
            <h2 style={{ margin: 0, fontSize: '1.38rem', fontWeight: 900, color: '#FFFFFF', lineHeight: 1.35 }}>
              {currentQuestion.prompt}
            </h2>
          </div>

          <ViceMissionScene
            question={currentQuestion}
            stepId={activeTopic.stepId}
            tier={currentTier}
            isSolved={Boolean(lastOutcome)}
            isCorrect={Boolean(lastOutcome?.isCorrect)}
          />

          {/* Answer Input */}
          {!lastOutcome && (
            currentQuestion.inputMode === 'choice' && currentQuestion.options ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.65rem' }}>
                {currentQuestion.options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    data-testid={`daily-choice-${idx}`}
                    onClick={() => handleSubmit(opt)}
                    className="vice-btn-ghost"
                    style={{
                      padding: '0.9rem 1rem',
                      fontSize: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <span style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 900 }}>[{idx + 1}]</span>
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit(inputVal);
                }}
                style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="decimal"
                  data-testid="daily-answer-input"
                  autoFocus
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Antwort eingeben..."
                  style={{
                    width: 210,
                    padding: '0.8rem 1rem',
                    borderRadius: '12px',
                    border: '1.5px solid rgba(0, 240, 255, 0.55)',
                    backgroundColor: '#070916',
                    color: '#FFFFFF',
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    textAlign: 'center',
                  }}
                />
                <button
                  type="submit"
                  data-testid="daily-submit-btn"
                  disabled={!inputVal.trim()}
                  className="vice-btn-cyan"
                  style={{ padding: '0.8rem 1.4rem', fontSize: '0.98rem' }}
                >
                  Prüfen [Enter ↵]
                </button>
              </form>
            )
          )}

          {/* Per-question Feedback (ZERO SOLUTION SPOILERS on wrong answer!) */}
          {lastOutcome && (
            <div
              data-testid="daily-question-feedback"
              style={{
                padding: '0.95rem 1.15rem',
                borderRadius: '14px',
                backgroundColor: lastOutcome.isCorrect
                  ? 'rgba(0, 230, 118, 0.14)'
                  : 'rgba(255, 46, 147, 0.14)',
                border: `1.5px solid ${lastOutcome.isCorrect ? 'rgba(0, 230, 118, 0.55)' : 'rgba(255, 46, 147, 0.55)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 900, fontSize: '0.96rem', color: lastOutcome.isCorrect ? '#86EFAC' : '#FDA4AF' }}>
                  {lastOutcome.isCorrect ? (
                    <>
                      <CheckCircle2 size={18} color="#00E676" />
                      Treffer in {lastOutcome.elapsedSeconds}s!
                      {phase === 'check' && lastOutcome.elapsedSeconds <= targetSeconds && (
                        <span style={{ color: '#FFB800', fontSize: '0.8rem' }}>⚡ Speed-Pace!</span>
                      )}
                    </>
                  ) : (
                    <>
                      <XCircle size={18} color="#FF2E93" />
                      Noch nicht ganz — deine Eingabe: „{lastOutcome.userAnswer}“.
                    </>
                  )}
                </div>

                {!lastOutcome.isCorrect && currentTier === 1 && !showBreakdown && (
                  <button
                    type="button"
                    onClick={() => setShowBreakdown(true)}
                    className="vice-btn-ghost"
                    style={{ padding: '0.35rem 0.7rem', fontSize: '0.76rem', color: '#00F0FF' }}
                  >
                    Safe-Cracker öffnen
                  </button>
                )}
              </div>

              {!lastOutcome.isCorrect && (
                <div style={{ fontSize: '0.86rem', color: '#E2E8F0', lineHeight: 1.4 }}>
                  <strong style={{ color: '#00F0FF' }}>Strategie-Tipp:</strong> {lastOutcome.proTip}
                </div>
              )}

              {showBreakdown && !lastOutcome.isCorrect && (
                <BreakdownMinigame
                  missedItems={[lastOutcome]}
                  onTaskCracked={() => 0}
                  onAskKiCoach={() => {}}
                />
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  data-testid="daily-continue-btn"
                  onClick={handleAdvanceQuestion}
                  className={lastOutcome.isCorrect ? 'vice-btn-cyan' : 'vice-btn-primary'}
                  style={{ padding: '0.68rem 1.25rem', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                >
                  {lastOutcome.isCorrect
                    ? 'Zweite Frage starten'
                    : currentTier > 1
                      ? `Auf ${TIER_LABELS[(currentTier - 1) as MissionTier]} weiter`
                      : 'Neue Tier-1-Aufgabe'}
                  <ArrowRight size={15} />
                  <span style={{ fontSize: '0.7rem', backgroundColor: 'rgba(0,0,0,0.22)', padding: '0.1rem 0.36rem', borderRadius: '5px' }}>
                    Enter ↵
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
