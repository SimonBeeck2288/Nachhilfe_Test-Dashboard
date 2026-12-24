import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Lightbulb, Lock, Sparkles, Unlock } from 'lucide-react';
import { isMicroAnswerCorrect } from '../../microsteps/engine';
import { buildTaskBreakdown } from '../../pythagoras/breakdownGenerator';
import type { RunQuestionOutcome } from '../../pythagoras/viceCityTypes';

type StepFeedback =
  | null
  | { kind: 'step_unlocked'; message: string }
  | { kind: 'final_too_early'; submitted: string; finalAnswer: string }
  | { kind: 'wrong'; submitted: string };

interface BreakdownMinigameProps {
  missedItems: RunQuestionOutcome[];
  onTaskCracked: (stepId: string, taskIndex: number) => number;
  onAskKiCoach: () => void;
  recoveryShares?: number[];
  recoveryCapMinutes?: number;
}

const SingleTaskCracker: React.FC<{
  item: RunQuestionOutcome;
  onCracked: () => void;
  onAskKiCoach: () => void;
  crackedBadgeText?: string;
}> = ({ item, onCracked, onAskKiCoach, crackedBadgeText }) => {
  const breakdown = useMemo(
    () => buildTaskBreakdown(item.question, item.question.stepId),
    [item.question]
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [val, setVal] = useState('');
  const [showStepHint, setShowStepHint] = useState(false);
  const [feedback, setFeedback] = useState<StepFeedback>(null);
  const [isDone, setIsDone] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeStep = breakdown.steps[stepIdx];
  const lastStep = breakdown.steps[breakdown.steps.length - 1];
  const isIntermediateStep = stepIdx + 1 < breakdown.steps.length;

  const handleCrackDirect = () => {
    setVal('');
    setFeedback(null);
    setShowStepHint(false);
    setWrongCount(0);
    setIsDone(true);
    onCracked();
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStep || !val.trim()) return;
    const trimmed = val.trim();

    const ok = isMicroAnswerCorrect(
      {
        id: 'bd',
        stepId: item.question.stepId,
        prompt: activeStep.prompt,
        inputMode: 'number',
        correctAnswer: activeStep.answer,
        acceptedAnswers: activeStep.acceptedAnswers,
        hint: activeStep.hint,
        numericTolerance: 0.01,
      },
      trimmed
    );

    if (ok) {
      setVal('');
      setShowStepHint(false);
      setWrongCount(0);
      if (stepIdx + 1 >= breakdown.steps.length) {
        setFeedback(null);
        setIsDone(true);
        onCracked();
      } else {
        setFeedback({
          kind: 'step_unlocked',
          message: `Schloss ${stepIdx + 1} geknackt (${activeStep.answer})! Jetzt weiter zu Schloss ${stepIdx + 2}:`,
        });
        setStepIdx((i) => i + 1);
        inputRef.current?.focus();
      }
      return;
    }

    if (isIntermediateStep && lastStep) {
      const matchesOriginalFinal = isMicroAnswerCorrect(
        {
          ...item.question,
          numericTolerance: item.question.numericTolerance ?? 0.01,
        },
        trimmed
      );
      const matchesLastStep = isMicroAnswerCorrect(
        {
          id: 'bd-final',
          stepId: item.question.stepId,
          prompt: lastStep.prompt,
          inputMode: 'number',
          correctAnswer: lastStep.answer,
          acceptedAnswers: lastStep.acceptedAnswers,
          hint: lastStep.hint,
          numericTolerance: 0.01,
        },
        trimmed
      );

      if (matchesOriginalFinal || matchesLastStep) {
        setFeedback({
          kind: 'final_too_early',
          submitted: trimmed,
          finalAnswer: lastStep.answer,
        });
        setShowStepHint(true);
        return;
      }
    }

    setFeedback({ kind: 'wrong', submitted: trimmed });
    setShowStepHint(true);
    setWrongCount((c) => c + 1);
  };

  return (
    <div
      data-testid={`breakdown-card-${item.question.id}`}
      style={{
        padding: '1rem 1.1rem',
        borderRadius: '14px',
        backgroundColor: isDone ? 'rgba(0, 230, 118, 0.1)' : 'rgba(12, 15, 34, 0.92)',
        border: isDone
          ? '1.5px solid rgba(0, 230, 118, 0.55)'
          : '1.5px solid rgba(0, 240, 255, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.7rem',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          {isDone ? <Unlock size={16} color="#00E676" /> : <Lock size={16} color="#00F0FF" />}
          <span style={{ fontSize: '0.74rem', fontWeight: 900, color: isDone ? '#00E676' : '#00F0FF', letterSpacing: '0.05em' }}>
            {isDone
              ? crackedBadgeText ?? 'SAFE GEKNACKT! (+1 MIN BONUS)'
              : `SAFE-CRACKER: ${breakdown.title.toUpperCase()}`}
          </span>
        </div>
        <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
          Aufgabe: <strong style={{ color: '#FFFFFF' }}>{breakdown.originalPrompt}</strong>
        </span>
      </div>

      {/* Lock Progress Pills */}
      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
        {breakdown.steps.map((st, idx) => {
          const unlocked = isDone || idx < stepIdx;
          const isCurrent = !isDone && idx === stepIdx;
          return (
            <span
              key={idx}
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '0.2rem 0.55rem',
                borderRadius: '999px',
                backgroundColor: unlocked
                  ? 'rgba(0, 230, 118, 0.18)'
                  : isCurrent
                    ? 'rgba(0, 240, 255, 0.16)'
                    : 'rgba(51, 65, 85, 0.4)',
                color: unlocked ? '#00E676' : isCurrent ? '#00F0FF' : '#94A3B8',
                border: isCurrent ? '1px solid #00F0FF' : '1px solid transparent',
              }}
            >
              {unlocked ? `✓ ${st.answer}` : `Schloss ${idx + 1}`}
            </span>
          );
        })}
      </div>

      {/* Active Mini-Lock Input */}
      {!isDone && activeStep && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {feedback?.kind === 'step_unlocked' && (
            <div
              data-testid="breakdown-step-unlocked"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.65rem',
                borderRadius: '8px',
                backgroundColor: 'rgba(0, 230, 118, 0.14)',
                border: '1px solid rgba(0, 230, 118, 0.45)',
                color: '#86EFAC',
                fontSize: '0.82rem',
                fontWeight: 700,
              }}
            >
              <CheckCircle2 size={14} color="#00E676" style={{ flexShrink: 0 }} />
              <span>{feedback.message}</span>
            </div>
          )}

          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#94A3B8' }}>
            {activeStep.label}
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#FFFFFF' }}>
            {activeStep.prompt}
          </div>

          <form onSubmit={handleCheck} style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              placeholder={isIntermediateStep ? 'Zwischenschritt...' : 'Endergebnis...'}
              aria-label={activeStep.prompt}
              style={{
                width: 155,
                padding: '0.55rem 0.75rem',
                borderRadius: '10px',
                border:
                  feedback?.kind === 'wrong'
                    ? '1.5px solid #FFB800'
                    : feedback?.kind === 'final_too_early'
                      ? '1.5px solid #00E676'
                      : '1.5px solid rgba(0, 240, 255, 0.5)',
                backgroundColor: '#070916',
                color: '#FFFFFF',
                fontSize: '1.05rem',
                fontWeight: 800,
                textAlign: 'center',
              }}
            />
            <button
              type="submit"
              disabled={!val.trim()}
              className="vice-btn-cyan"
              style={{ padding: '0.55rem 1rem', fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <KeyRound size={14} />
              Knacken
            </button>

            {wrongCount >= 2 && (
              <button
                type="button"
                onClick={onAskKiCoach}
                className="vice-btn-ghost"
                style={{ padding: '0.5rem 0.85rem', fontSize: '0.8rem', color: '#FFB800', borderColor: 'rgba(255, 184, 0, 0.45)' }}
              >
                Hänge fest → KI-Coach (Gemini)
              </button>
            )}
          </form>

          {feedback?.kind === 'final_too_early' && (
            <div
              data-testid="breakdown-final-early-banner"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                padding: '0.6rem 0.75rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(0, 240, 255, 0.1)',
                border: '1px solid rgba(0, 240, 255, 0.45)',
                fontSize: '0.84rem',
                color: '#E0F2FE',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem' }}>
                <CheckCircle2 size={15} color="#00E676" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  „<strong>{feedback.submitted}</strong>“ ist schon das richtige Endergebnis! Für Schloss{' '}
                  {stepIdx + 1} ist erst der Zwischenschritt gefragt — oder direkt übernehmen:
                </span>
              </div>
              <div>
                <button
                  type="button"
                  data-testid="breakdown-crack-direct-btn"
                  onClick={handleCrackDirect}
                  className="vice-btn-cyan"
                  style={{
                    padding: '0.4rem 0.8rem',
                    fontSize: '0.8rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Unlock size={13} />
                  Safe direkt mit {feedback.finalAnswer} knacken
                </button>
              </div>
            </div>
          )}

          {feedback?.kind === 'wrong' && (
            <div
              data-testid="breakdown-wrong-feedback"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.4rem',
                fontSize: '0.84rem',
                color: '#FCD34D',
                fontWeight: 700,
              }}
            >
              <AlertCircle size={15} color="#FFB800" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                „{feedback.submitted}“ passt für Schloss {stepIdx + 1} noch nicht.
              </span>
            </div>
          )}

          {showStepHint && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', fontSize: '0.84rem', color: '#FDE68A' }}>
              <Lightbulb size={15} color="#FFB800" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{activeStep.hint}</span>
            </div>
          )}
        </div>
      )}

      {/* Foolproof "Warum das klappt" Explanation once cracked */}
      {isDone && (
        <div
          style={{
            padding: '0.75rem 0.9rem',
            borderRadius: '10px',
            backgroundColor: 'rgba(6, 12, 28, 0.85)',
            border: '1px solid rgba(0, 230, 118, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', fontWeight: 900, color: '#00E676' }}>
            <CheckCircle2 size={14} />
            WARUM DAS KLAPPT:
          </div>
          <div style={{ fontSize: '0.9rem', color: '#E2E8F0', lineHeight: 1.45 }}>
            {breakdown.whyItWorks}
          </div>
        </div>
      )}
    </div>
  );
};

export const BreakdownMinigame: React.FC<BreakdownMinigameProps> = ({
  missedItems,
  onTaskCracked,
  onAskKiCoach,
  recoveryShares,
  recoveryCapMinutes,
}) => {
  const [crackedIds, setCrackedIds] = useState<Record<string, boolean>>({});
  const [earnedById, setEarnedById] = useState<Record<string, number>>({});
  const [bonusTotal, setBonusTotal] = useState(0);

  if (missedItems.length === 0) return null;

  const crackedCount = Object.keys(crackedIds).length;
  const isRecoveryMode = recoveryCapMinutes !== undefined;

  return (
    <div
      data-testid="breakdown-minigame"
      style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', fontWeight: 900, color: '#00F0FF', letterSpacing: '0.05em' }}>
          <Sparkles size={15} color="#00F0FF" />
          {isRecoveryMode
            ? `VERLORENE ZEIT ZURÜCKHOLEN: KNACK DIE ${missedItems.length} ${missedItems.length === 1 ? 'AUFGABE' : 'AUFGABEN'}`
            : `NACHBESPRECHUNGS-MINIGAME: KNACK DIE ${missedItems.length} ${missedItems.length === 1 ? 'AUFGABE' : 'AUFGABEN'} IN MINI-SCHRITTEN`}
        </div>
        <span style={{ fontSize: '0.78rem', color: '#FFB800', fontWeight: 800 }}>
          Geknackt: {crackedCount}/{missedItems.length}
          {isRecoveryMode
            ? ` · Gerettet: +${bonusTotal}/${recoveryCapMinutes} Min (max. 50%)`
            : bonusTotal > 0
              ? ` (+${bonusTotal} Min Extra-Loot!)`
              : ' (+1 Min pro Safe)'}
        </span>
      </div>

      {missedItems.map((item, idx) => {
        const itemKey = `${item.question.id}-${idx}`;
        const earned = earnedById[itemKey];
        const plannedShare = recoveryShares?.[idx] ?? 0;
        const crackedBadgeText = isRecoveryMode
          ? earned !== undefined && earned > 0
            ? `SAFE GEKNACKT! (+${earned} MIN ZURÜCK)`
            : plannedShare > 0
              ? `SAFE GEKNACKT! (+${plannedShare} MIN ZURÜCK)`
              : 'SAFE GEKNACKT! (50%-LIMIT ERREICHT)'
          : undefined;

        return (
          <SingleTaskCracker
            key={itemKey}
            item={item}
            onAskKiCoach={onAskKiCoach}
            crackedBadgeText={crackedBadgeText}
            onCracked={() => {
              if (!crackedIds[itemKey]) {
                setCrackedIds((prev) => ({ ...prev, [itemKey]: true }));
                const added = onTaskCracked(item.question.stepId, idx);
                setEarnedById((prev) => ({ ...prev, [itemKey]: added }));
                setBonusTotal((t) => t + added);
              }
            }}
          />
        );
      })}
    </div>
  );
};
