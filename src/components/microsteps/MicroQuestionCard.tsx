import React, { useState, useEffect, useRef } from 'react';
import { Lightbulb, ArrowRight, CheckCircle2, HelpCircle, Clock } from 'lucide-react';
import type { MicroQuestion } from '../../microsteps/types';
import { formatClockMMSS, isMicroAnswerCorrect } from '../../microsteps/engine';
import { VisualAidRenderer } from './VisualAidRenderer';
import { MiniPythagorasCalculator } from './MiniPythagorasCalculator';

export interface MicroAnsweredMeta {
  elapsedSeconds: number;
  targetSeconds: number;
  isFluent: boolean;
}

interface MicroQuestionCardProps {
  question: MicroQuestion;
  targetSeconds?: number;
  immediateFeedback?: boolean;
  showTimer?: boolean;
  onAnswered: (isCorrect: boolean, userAnswer: string, meta: MicroAnsweredMeta) => void;
  showHintButton?: boolean;
  abstractVisualAid?: boolean;
}

export const MicroQuestionCard: React.FC<MicroQuestionCardProps> = ({
  question,
  targetSeconds = 30,
  immediateFeedback = true,
  showTimer = true,
  onAnswered,
  showHintButton = true,
  abstractVisualAid = false,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [wasFluent, setWasFluent] = useState(false);
  const [finalElapsed, setFinalElapsed] = useState(0);
  const [selectedValue, setSelectedValue] = useState('');
  const [hintVisible, setHintVisible] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const effectiveTarget = question.targetSeconds ?? targetSeconds;

  const inputRef = useRef<HTMLInputElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  // Reset cleanly whenever a new question arrives
  useEffect(() => {
    setInputValue('');
    setSubmitted(false);
    setWasCorrect(false);
    setWasFluent(false);
    setFinalElapsed(0);
    setSelectedValue('');
    setHintVisible(false);
    setElapsedSeconds(0);
    elapsedRef.current = 0;
    if (question.inputMode === 'number') {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [question.id, question.inputMode]);

  // Running clock (counts up, never auto-aborts the student)
  useEffect(() => {
    if (submitted) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    const handleFastForward = () => {
      setElapsedSeconds((prev) => prev + 60);
    };
    const handleExpire = () => {
      setElapsedSeconds(effectiveTarget + 1);
    };

    window.addEventListener('dev:timer-fast-forward', handleFastForward);
    window.addEventListener('dev:timer-expire', handleExpire);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('dev:timer-fast-forward', handleFastForward);
      window.removeEventListener('dev:timer-expire', handleExpire);
    };
  }, [question.id, submitted, effectiveTarget]);

  useEffect(() => {
    if (submitted && immediateFeedback) {
      setTimeout(() => nextBtnRef.current?.focus(), 30);
    }
  }, [submitted, immediateFeedback]);

  const submitAnswer = (rawAnswer: string) => {
    if (submitted) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;

    const currentElapsed = elapsedRef.current;
    const correct = isMicroAnswerCorrect(question, trimmed);
    const fluent = correct && currentElapsed <= effectiveTarget;

    if (!immediateFeedback) {
      // No direct feedback during Start-Check / Mini-Check — advance immediately, review together at the end!
      onAnswered(correct, trimmed, {
        elapsedSeconds: currentElapsed,
        targetSeconds: effectiveTarget,
        isFluent: fluent,
      });
      return;
    }

    setSelectedValue(trimmed);
    setWasCorrect(correct);
    setWasFluent(fluent);
    setFinalElapsed(currentElapsed);
    setSubmitted(true);
  };

  // Keyboard shortcuts: 1-4 for choice options, Enter to advance after feedback
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (submitted && immediateFeedback) {
        if (e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          onAnswered(wasCorrect, selectedValue, {
            elapsedSeconds: finalElapsed,
            targetSeconds: effectiveTarget,
            isFluent: wasFluent,
          });
        }
        return;
      }
      if (!submitted && question.inputMode === 'choice' && question.options) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < question.options.length) {
          e.preventDefault();
          submitAnswer(question.options[idx]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleNumberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitAnswer(inputValue);
  };

  // Traffic-light color logic: green -> yellow (>= 70%) -> red (> 100%)
  const ratio = effectiveTarget > 0 ? elapsedSeconds / effectiveTarget : 0;
  const timerState: 'green' | 'yellow' | 'red' =
    ratio > 1 ? 'red' : ratio >= 0.7 ? 'yellow' : 'green';

  const timerColors = {
    green: { text: '#065F46', bg: '#ECFDF5', border: '#A7F3D0', bar: '#10B981' },
    yellow: { text: '#92400E', bg: '#FFFBEB', border: '#FCD34D', bar: '#F59E0B' },
    red: { text: '#991B1B', bg: '#FEF2F2', border: '#FCA5A5', bar: '#EF4444' },
  }[timerState];

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '18px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.35rem',
      }}
    >
      {/* Traffic-light running timer bar */}
      {showTimer && (
        <div
          data-testid="micro-timer-bar"
          data-timer-state={timerState}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            padding: '0.65rem 0.9rem',
            borderRadius: '12px',
            backgroundColor: timerColors.bg,
            border: `1px solid ${timerColors.border}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', fontWeight: 700, color: timerColors.text }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Clock size={16} />
              Zeit: {formatClockMMSS(elapsedSeconds)}
            </span>
            <span>Ziel: {formatClockMMSS(effectiveTarget)}</span>
          </div>
          <div style={{ width: '100%', height: 7, backgroundColor: '#FFFFFF', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, Math.round(ratio * 100))}%`,
                height: '100%',
                backgroundColor: timerColors.bar,
                borderRadius: '999px',
              }}
            />
          </div>
        </div>
      )}

      {/* Question prompt */}
      <h2
        style={{
          fontSize: '1.65rem',
          fontWeight: 700,
          color: '#0F172A',
          textAlign: 'center',
          lineHeight: 1.35,
          margin: 0,
        }}
      >
        {question.prompt}
      </h2>

      {/* Visual Aid */}
      {question.visualAid && (
        <VisualAidRenderer aid={question.visualAid} abstractMode={abstractVisualAid} />
      )}

      {/* Answer Area */}
      {question.inputMode === 'choice' && question.options ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: question.options.length === 2 ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '0.9rem',
          }}
        >
          {question.options.map((opt, idx) => {
            const isChosen = selectedValue === opt;
            const isRightOption = isMicroAnswerCorrect(question, opt);
            let bg = '#F8FAFC';
            let border = '2px solid #CBD5E1';
            let color = '#0F172A';

            if (submitted && immediateFeedback) {
              if (wasCorrect && isRightOption) {
                bg = '#ECFDF5';
                border = '2px solid #10B981';
                color = '#065F46';
              } else if (isChosen && !wasCorrect) {
                bg = '#FEF3C7';
                border = '2px solid #F59E0B';
                color = '#92400E';
              }
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={submitted}
                onClick={() => submitAnswer(opt)}
                style={{
                  padding: '1.1rem 1.25rem',
                  borderRadius: '14px',
                  backgroundColor: bg,
                  border,
                  color,
                  fontSize: '1.35rem',
                  fontWeight: 700,
                  cursor: submitted ? 'default' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.6rem',
                  minHeight: '68px',
                }}
              >
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#64748B',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '6px',
                    padding: '0.1rem 0.45rem',
                  }}
                >
                  {idx + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form
          onSubmit={handleNumberSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.75rem', width: '100%', maxWidth: '340px' }}>
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              value={inputValue}
              disabled={submitted}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Deine Antwort…"
              aria-label="Deine Antwort"
              style={{
                flex: 1,
                fontSize: '1.5rem',
                fontWeight: 700,
                textAlign: 'center',
                padding: '0.85rem 1rem',
                borderRadius: '12px',
                border: '2px solid #CBD5E1',
                backgroundColor: submitted ? '#F8FAFC' : '#FFFFFF',
                color: '#0F172A',
                outline: 'none',
              }}
            />
            {!submitted && (
              <button
                type="submit"
                disabled={!inputValue.trim()}
                className="btn btn-primary"
                style={{
                  padding: '0.85rem 1.4rem',
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  borderRadius: '12px',
                  opacity: inputValue.trim() ? 1 : 0.5,
                }}
              >
                {immediateFeedback ? 'Prüfen' : 'Weiter'}
              </button>
            )}
          </div>
          {question.allowCalculator && !submitted && (
            <MiniPythagorasCalculator onUseResult={(val) => setInputValue(val)} />
          )}
        </form>
      )}

      {/* Optional Hint Toggle (only in practice / immediateFeedback mode) */}
      {showHintButton && !submitted && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
          {!hintVisible ? (
            <button
              type="button"
              onClick={() => setHintVisible(true)}
              style={{
                background: 'none',
                border: '1px solid #CBD5E1',
                borderRadius: '999px',
                padding: '0.45rem 1rem',
                color: '#475569',
                fontSize: '0.9rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Lightbulb size={16} color="#F59E0B" />
              Kleinen Tipp anzeigen
            </button>
          ) : (
            <div
              style={{
                width: '100%',
                backgroundColor: '#F0F9FF',
                border: '1px solid #BAE6FD',
                borderRadius: '12px',
                padding: '0.9rem 1.15rem',
                color: '#0C4A6E',
                fontSize: '0.98rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.6rem',
              }}
            >
              <Lightbulb size={19} color="#0284C7" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{question.hint}</span>
            </div>
          )}
        </div>
      )}

      {/* Feedback box (Practice mode only; hidden in diagnostic tests) */}
      {submitted && immediateFeedback && (
        <div
          style={{
            backgroundColor: wasCorrect ? '#ECFDF5' : '#FFFBEB',
            border: wasCorrect ? '1px solid #6EE7B7' : '1px solid #FCD34D',
            borderRadius: '14px',
            padding: '1.15rem 1.35rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              {wasCorrect ? (
                <CheckCircle2 size={24} color="#059669" />
              ) : (
                <HelpCircle size={24} color="#D97706" />
              )}
              <strong style={{ fontSize: '1.1rem', color: wasCorrect ? '#065F46' : '#92400E' }}>
                {wasCorrect
                  ? wasFluent
                    ? 'Richtig & schön flüssig!'
                    : 'Richtig gerechnet! Noch etwas Tempo üben.'
                  : 'Noch nicht ganz — schau dir den Rechenweg an und probier die nächste Aufgabe!'}
              </strong>
            </div>
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#475569' }}>
              {finalElapsed} Sek. · Ziel: ≤ {effectiveTarget} Sek.
            </span>
          </div>

          {!wasCorrect && (
            <div style={{ fontSize: '0.95rem', color: '#78350F', lineHeight: 1.45 }}>
              <strong>Rechenweg:</strong> {question.hint}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              ref={nextBtnRef}
              type="button"
              onClick={() =>
                onAnswered(wasCorrect, selectedValue, {
                  elapsedSeconds: finalElapsed,
                  targetSeconds: effectiveTarget,
                  isFluent: wasFluent,
                })
              }
              className="btn btn-primary"
              style={{
                padding: '0.75rem 1.4rem',
                fontWeight: 700,
                borderRadius: '10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              Weiter
              <ArrowRight size={18} />
              <span style={{ fontSize: '0.78rem', opacity: 0.85 }}>[Enter ↵]</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
