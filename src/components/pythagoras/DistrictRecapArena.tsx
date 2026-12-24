import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockOpen,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { isMicroAnswerCorrect } from '../../microsteps/engine';
import type { MicroQuestion } from '../../microsteps/types';
import { getDistrictById, getViceMissionMeta } from '../../pythagoras/viceCityData';
import {
  getPreviousDistrict,
  RECAP_PASS_THRESHOLD,
} from '../../pythagoras/viceCityEngine';
import { buildStagnationTeacherPrompt } from '../../pythagoras/viceCityPromptBuilder';
import { getMissionTitle } from '../../pythagoras/viceCityTiers';
import type {
  DistrictRecapOutcome,
  RunQuestionOutcome,
  ViceDistrictId,
} from '../../pythagoras/viceCityTypes';
import { MiniPythagorasCalculator } from '../microsteps/MiniPythagorasCalculator';
import { BreakdownMinigame } from './BreakdownMinigame';
import { KiCoachChatModal } from './KiCoachChatModal';
import { ViceMissionScene } from './ViceMissionScene';

interface DistrictRecapArenaProps {
  targetDistrictId: ViceDistrictId;
  questions: MicroQuestion[];
  studentName: string;
  calmFx: boolean;
  onCompleteRecap: (
    districtId: ViceDistrictId,
    correctCount: number,
    totalCount: number
  ) => DistrictRecapOutcome;
  onEnterDistrict: (districtId: ViceDistrictId) => void;
  onRetryRecap: (districtId: ViceDistrictId) => void;
  onBackToBoard: () => void;
}

export const DistrictRecapArena: React.FC<DistrictRecapArenaProps> = ({
  targetDistrictId,
  questions,
  studentName,
  calmFx,
  onCompleteRecap,
  onEnterDistrict,
  onRetryRecap,
  onBackToBoard,
}) => {
  const targetDistrict = getDistrictById(targetDistrictId);
  const prevDistrict = getPreviousDistrict(targetDistrictId) ?? targetDistrict;

  const [index, setIndex] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [history, setHistory] = useState<RunQuestionOutcome[]>([]);
  const [lastOutcome, setLastOutcome] = useState<RunQuestionOutcome | null>(null);
  const [recapResult, setRecapResult] = useState<DistrictRecapOutcome | null>(null);
  const [isCoachChatOpen, setIsCoachChatOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const questionStartMsRef = useRef<number>(Date.now());
  const currentQ = questions[index];

  useEffect(() => {
    questionStartMsRef.current = Date.now();
    if (!lastOutcome && !recapResult && currentQ?.inputMode === 'number') {
      inputRef.current?.focus();
    }
  }, [index, lastOutcome, recapResult, currentQ?.inputMode]);

  const handleSubmit = useCallback(
    (rawAnswer: string) => {
      if (!currentQ || lastOutcome || recapResult) return;
      const trimmed = rawAnswer.trim();
      if (!trimmed) return;

      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - questionStartMsRef.current) / 1000)
      );
      const isCorrect = isMicroAnswerCorrect(currentQ, trimmed);
      const meta = getViceMissionMeta(currentQ.stepId);
      const outcome: RunQuestionOutcome = {
        question: currentQ,
        userAnswer: trimmed,
        isCorrect,
        elapsedSeconds,
        proTip: currentQ.hint || meta.proTip,
      };
      setLastOutcome(outcome);
      setHistory((prev) => [...prev, outcome]);
    },
    [currentQ, lastOutcome, recapResult]
  );

  const handleAdvance = useCallback(() => {
    if (!lastOutcome || recapResult) return;
    if (index + 1 >= questions.length) {
      const correctCount = history.filter((h) => h.isCorrect).length;
      const result = onCompleteRecap(targetDistrictId, correctCount, questions.length);
      setRecapResult(result);
      return;
    }
    setIndex((i) => i + 1);
    setInputVal('');
    setLastOutcome(null);
  }, [history, index, lastOutcome, onCompleteRecap, questions.length, recapResult, targetDistrictId]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

      if (recapResult) {
        if (e.key === 'Enter' && !isInput && !isCoachChatOpen) {
          e.preventDefault();
          if (recapResult.passed) {
            onEnterDistrict(targetDistrictId);
          } else {
            onRetryRecap(targetDistrictId);
          }
        }
        return;
      }

      if (lastOutcome) {
        if (e.key === 'Enter' && !isInput) {
          e.preventDefault();
          handleAdvance();
        }
        return;
      }

      if (currentQ?.inputMode === 'choice' && currentQ.options && !isInput) {
        const num = Number(e.key);
        if (num >= 1 && num <= currentQ.options.length) {
          e.preventDefault();
          handleSubmit(currentQ.options[num - 1]);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    currentQ,
    handleAdvance,
    handleSubmit,
    isCoachChatOpen,
    lastOutcome,
    onEnterDistrict,
    onRetryRecap,
    recapResult,
    targetDistrictId,
  ]);

  if (questions.length === 0) {
    return (
      <section className="vice-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
        <p style={{ color: '#E2E8F0' }}>Keine Recap-Aufgaben gefunden.</p>
        <button type="button" onClick={onBackToBoard} className="vice-btn-ghost" style={{ padding: '0.6rem 1rem' }}>
          Zurück zur Karte
        </button>
      </section>
    );
  }

  // =========================================================================
  // RESULT SCREEN
  // =========================================================================
  if (recapResult) {
    const missed = history.filter((h) => !h.isCorrect);
    const passThreshold = Math.min(RECAP_PASS_THRESHOLD, recapResult.totalCount);
    const firstMissedStepId = missed[0]?.question.stepId ?? prevDistrict.stepIds[0] ?? 'py-01';
    const teacherPrompt = buildStagnationTeacherPrompt({
      studentName,
      missionCodename: `Weißt du noch? (${prevDistrict.name})`,
      stepTitle: getMissionTitle(firstMissedStepId),
      tier: 2,
      consecutiveFails: recapResult.passed ? 0 : 1,
      missedQuestions: missed.map((m) => ({
        prompt: m.question.prompt,
        userAnswer: m.userAnswer,
        correctAnswer: m.question.correctAnswer,
      })),
    });

    return (
      <section
        data-testid="district-recap-result"
        className={recapResult.passed ? 'vice-mission-passed-banner' : 'vice-card'}
        style={{
          padding: '1.5rem 1.75rem',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
          maxWidth: 780,
          width: '100%',
          margin: '0 auto',
          border: recapResult.passed ? undefined : '1.5px solid rgba(255, 184, 0, 0.5)',
        }}
      >
        <div className="vice-art-banner" style={{ height: 112 }}>
          <img src={targetDistrict.imagePath} alt={targetDistrict.name} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(8,9,20,0.28) 0%, rgba(11,14,34,0.88) 70%, rgba(14,16,38,0.98) 100%)',
              display: 'flex',
              alignItems: 'flex-end',
              padding: '0.9rem 1.25rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              {recapResult.passed ? (
                <LockOpen size={24} color="#00E676" />
              ) : (
                <RotateCcw size={22} color="#FFB800" />
              )}
              <div>
                <div
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 900,
                    letterSpacing: '0.08em',
                    color: recapResult.passed ? '#00E676' : '#FFB800',
                  }}
                >
                  WEISST DU NOCH? · {prevDistrict.name.toUpperCase()} → {targetDistrict.name.toUpperCase()}
                </div>
                <h2 style={{ margin: '0.1rem 0 0', fontSize: '1.4rem', fontWeight: 900, color: '#FFFFFF' }}>
                  {recapResult.passed
                    ? 'WEISST DU NOCH? BESTANDEN!'
                    : `NOCH NICHT FREI (${recapResult.correctCount}/${recapResult.totalCount})`}
                </h2>
              </div>
            </div>
          </div>
        </div>

        <p style={{ margin: 0, color: '#E2E8F0', fontSize: '0.95rem', lineHeight: 1.5 }}>
          {recapResult.passed
            ? `Stark gemacht! Bezirk ${targetDistrict.order}: ${targetDistrict.name} ist jetzt dauerhaft freigeschaltet.`
            : `Ab ${passThreshold}/${recapResult.totalCount} öffnet sich ${targetDistrict.name}. 0 Min verloren — knacke die offenen Stellen kurz als Übung und starte direkt nochmal!`}
        </p>

        {/* Reward Summary */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '0.7rem',
          }}
        >
          <div
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(10, 12, 28, 0.78)',
              border: '1px solid rgba(148, 163, 184, 0.22)',
            }}
          >
            <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 800 }}>TREFFER</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: recapResult.passed ? '#00E676' : '#FFB800' }}>
              {recapResult.correctCount}/{recapResult.totalCount}
            </div>
          </div>

          <div
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(10, 12, 28, 0.78)',
              border: '1px solid rgba(0, 240, 255, 0.28)',
            }}
          >
            <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 800 }}>RESPECT XP</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#00F0FF' }}>
              +{recapResult.respectEarned} XP
            </div>
          </div>

          <div
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(10, 12, 28, 0.78)',
              border: '1px solid rgba(255, 184, 0, 0.3)',
            }}
          >
            <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 800 }}>GTA 6 BONUS</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 900, color: recapResult.earnedMinutes > 0 ? '#FFB800' : '#94A3B8' }}>
              {recapResult.earnedMinutes > 0 ? `+${recapResult.earnedMinutes} Min` : '0 Min'}
            </div>
          </div>
        </div>

        {/* Practice-only breakdown on missed items (strictly 0 Min so failed recaps can never be farmed) */}
        {missed.length > 0 && (
          <BreakdownMinigame
            missedItems={missed}
            onTaskCracked={() => 0}
            onAskKiCoach={() => setIsCoachChatOpen(true)}
          />
        )}

        <KiCoachChatModal
          isOpen={isCoachChatOpen}
          onClose={() => setIsCoachChatOpen(false)}
          missionLabel={`Weißt du noch? · ${prevDistrict.name} → ${targetDistrict.name}`}
          systemPrompt={teacherPrompt}
        />

        <div style={{ display: 'flex', gap: '0.7rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onBackToBoard}
            className="vice-btn-ghost"
            style={{ padding: '0.7rem 1.15rem', fontSize: '0.9rem' }}
          >
            Zurück zur Karte
          </button>

          {recapResult.passed ? (
            <button
              type="button"
              data-testid="recap-enter-district-btn"
              onClick={() => onEnterDistrict(targetDistrictId)}
              className="vice-btn-primary"
              style={{
                padding: '0.75rem 1.35rem',
                fontSize: '0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              Bezirk {targetDistrict.order} betreten
              <ArrowRight size={17} />
              <span
                style={{
                  fontSize: '0.72rem',
                  backgroundColor: 'rgba(0, 0, 0, 0.28)',
                  padding: '0.12rem 0.4rem',
                  borderRadius: '6px',
                }}
              >
                Enter ↵
              </span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="recap-retry-btn"
              onClick={() => onRetryRecap(targetDistrictId)}
              className="vice-btn-primary"
              style={{
                padding: '0.75rem 1.35rem',
                fontSize: '0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <RotateCcw size={16} />
              Nochmal versuchen
              <span
                style={{
                  fontSize: '0.72rem',
                  backgroundColor: 'rgba(0, 0, 0, 0.28)',
                  padding: '0.12rem 0.4rem',
                  borderRadius: '6px',
                }}
              >
                Enter ↵
              </span>
            </button>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // QUESTION PHASE (Tier 2 abstract schematics, zero solution spoilers)
  // =========================================================================
  const passThreshold = Math.min(RECAP_PASS_THRESHOLD, questions.length);
  const progressPct = ((index + (lastOutcome ? 1 : 0)) / questions.length) * 100;

  return (
    <section
      data-testid="district-recap-arena"
      className="vice-hero-card"
      style={{
        padding: '1.4rem 1.5rem',
        maxWidth: 780,
        width: '100%',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 900,
              letterSpacing: '0.07em',
              color: '#06121E',
              backgroundColor: '#00F0FF',
              padding: '0.2rem 0.6rem',
              borderRadius: '999px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <Sparkles size={12} />
            WEISST DU NOCH? · RECAP-CHECK
          </span>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#CBD5E1' }}>
            {prevDistrict.name} → {targetDistrict.name}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: '#FFB800',
              backgroundColor: 'rgba(255, 184, 0, 0.14)',
              border: '1px solid rgba(255, 184, 0, 0.4)',
              padding: '0.16rem 0.55rem',
              borderRadius: '999px',
            }}
          >
            Ab {passThreshold}/{questions.length} bestanden
          </span>
        </div>

        <button
          type="button"
          onClick={onBackToBoard}
          className="vice-btn-ghost"
          style={{ padding: '0.35rem 0.65rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <ArrowLeft size={13} />
          Zurück
        </button>
      </div>

      {/* Progress Bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#94A3B8', fontWeight: 700 }}>
          <span>Aufgabe {index + 1}/{questions.length} · {getMissionTitle(currentQ.stepId)}</span>
          <span>Tier 2 · Rückblick</span>
        </div>
        <div
          style={{
            height: 7,
            borderRadius: '999px',
            backgroundColor: 'rgba(148, 163, 184, 0.18)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              background: calmFx ? '#00F0FF' : 'linear-gradient(90deg, #00F0FF, #FF2E93)',
              transition: calmFx ? 'none' : 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {/* Prompt */}
      <h2 style={{ margin: 0, fontSize: '1.38rem', fontWeight: 900, color: '#FFFFFF', lineHeight: 1.35 }}>
        {currentQ.prompt}
      </h2>

      {/* Tier-2 Abstract Visual Scene (never leaks solution on unsolved/wrong) */}
      <ViceMissionScene
        question={currentQ}
        stepId={currentQ.stepId}
        tier={2}
        isSolved={Boolean(lastOutcome)}
        isCorrect={Boolean(lastOutcome?.isCorrect)}
      />

      {currentQ.allowCalculator && (
        <MiniPythagorasCalculator
          theme="vice"
          onUseResult={(formatted) => {
            if (!lastOutcome) setInputVal(formatted);
          }}
        />
      )}

      {/* Input Area */}
      {currentQ.inputMode === 'choice' && currentQ.options ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.65rem' }}>
          {currentQ.options.map((opt, optIdx) => {
            const isChosen = lastOutcome?.userAnswer === opt;
            const isChosenCorrect = Boolean(lastOutcome?.isCorrect && isChosen);
            const isChosenWrong = Boolean(lastOutcome && !lastOutcome.isCorrect && isChosen);

            return (
              <button
                key={`${currentQ.id}-opt-${optIdx}`}
                type="button"
                disabled={Boolean(lastOutcome)}
                onClick={() => handleSubmit(opt)}
                className="vice-btn-ghost"
                style={{
                  padding: '0.85rem 1rem',
                  fontSize: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  justifyContent: 'flex-start',
                  borderColor: isChosenCorrect
                    ? '#00E676'
                    : isChosenWrong
                      ? '#FFB800'
                      : undefined,
                  backgroundColor: isChosenCorrect
                    ? 'rgba(0, 230, 118, 0.16)'
                    : isChosenWrong
                      ? 'rgba(255, 184, 0, 0.16)'
                      : undefined,
                }}
              >
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 900,
                    padding: '0.1rem 0.4rem',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(148, 163, 184, 0.2)',
                    color: '#CBD5E1',
                  }}
                >
                  {optIdx + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (lastOutcome) {
              handleAdvance();
            } else {
              handleSubmit(inputVal);
            }
          }}
          style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}
        >
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={inputVal}
            disabled={Boolean(lastOutcome)}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Deine Antwort…"
            style={{
              flex: '1 1 180px',
              padding: '0.8rem 1rem',
              borderRadius: '12px',
              border: '1.5px solid rgba(0, 240, 255, 0.45)',
              backgroundColor: '#070916',
              color: '#FFFFFF',
              fontSize: '1.1rem',
              fontWeight: 700,
            }}
          />
          {!lastOutcome && (
            <button
              type="submit"
              className="vice-btn-cyan"
              style={{ padding: '0.8rem 1.35rem', fontSize: '0.96rem' }}
            >
              Check
            </button>
          )}
        </form>
      )}

      {/* Feedback Banner (ZERO solution spoilers on wrong answers!) */}
      {lastOutcome && (
        <div
          data-testid="recap-question-feedback"
          style={{
            padding: '0.9rem 1rem',
            borderRadius: '12px',
            border: lastOutcome.isCorrect
              ? '1.5px solid rgba(0, 230, 118, 0.55)'
              : '1.5px solid rgba(255, 184, 0, 0.55)',
            backgroundColor: lastOutcome.isCorrect
              ? 'rgba(0, 230, 118, 0.12)'
              : 'rgba(255, 184, 0, 0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.85rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: '1 1 260px' }}>
            {lastOutcome.isCorrect ? (
              <CheckCircle2 size={20} color="#00E676" style={{ flexShrink: 0 }} />
            ) : (
              <XCircle size={20} color="#FFB800" style={{ flexShrink: 0 }} />
            )}
            <div style={{ fontSize: '0.9rem', color: '#F8FAFC', lineHeight: 1.4 }}>
              {lastOutcome.isCorrect ? (
                <strong>Sitzt! Genau richtig.</strong>
              ) : (
                <span>
                  <strong>Nicht ganz getroffen</strong> — Merk-Tipp:{' '}
                  {currentQ.hint || 'Geh den Rechenweg Schritt für Schritt im Kopf durch.'}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdvance}
            className="vice-btn-primary"
            style={{
              padding: '0.62rem 1.15rem',
              fontSize: '0.88rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            {index + 1 >= questions.length ? 'Auswertung' : 'Nächste'}
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </section>
  );
};
