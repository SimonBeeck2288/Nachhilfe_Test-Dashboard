import React from 'react';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import type { MicroAnswerResult } from '../../microsteps/types';
import type { StallReason } from '../../microsteps/engine';
import { formatMicroSeconds } from '../../microsteps/engine';

interface MicroEvaluationSummaryProps {
  history: MicroAnswerResult[];
  masteredCount?: number;
  stallReason?: StallReason | null;
  focusStepTitle?: string;
}

export const MicroEvaluationSummary: React.FC<MicroEvaluationSummaryProps> = ({
  history,
  masteredCount = 0,
  stallReason,
  focusStepTitle,
}) => {
  const fluentItems = history.filter((h) => h.isFluent);
  const slowCorrectItems = history.filter((h) => h.isCorrect && !h.isFluent);
  const incorrectItems = history.filter((h) => !h.isCorrect);

  const getWhyMessage = () => {
    if (!focusStepTitle) return null;
    if (stallReason === 'fluency' || (slowCorrectItems.length > 0 && incorrectItems.length === 0)) {
      return `Die Aufgaben bei „${focusStepTitle}“ waren richtig gelöst, haben aber länger als die Zielzeit gedauert. Wir festigen das Tempo genau hier, damit später genug Ruhe und Zeit für komplexere Aufgaben (wie den Satz des Pythagoras) bleibt.`;
    }
    if (stallReason === 'mixed') {
      return `Bei „${focusStepTitle}“ gab es noch leichte Unsicherheiten beim Ergebnis oder beim Tempo. Genau diese Einheit schauen wir uns jetzt Schritt für Schritt an.`;
    }
    return `Bei „${focusStepTitle}“ waren Aufgaben noch nicht sicher gelöst. Genau dort setzen wir heute an und bauen diesen Baustein gemeinsam auf.`;
  };

  const whyMessage = getWhyMessage();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Highlights: What went well & Why here */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '0.85rem' }}>
        <div
          style={{
            backgroundColor: '#ECFDF5',
            border: '1px solid #A7F3D0',
            borderRadius: '12px',
            padding: '1rem',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#047857', marginBottom: '0.3rem' }}>
            WAS SCHON GUT GEKLAPPT HAT
          </div>
          <div style={{ fontSize: '0.95rem', color: '#065F46', lineHeight: 1.5 }}>
            {fluentItems.length > 0 ? (
              <>
                <strong>{fluentItems.length}</strong> von <strong>{history.length}</strong> Aufgaben
                wurden direkt richtig <strong>und</strong> in der Zielzeit gelöst
                {masteredCount > 0 ? ` (${masteredCount} Bausteine sicher bestätigt).` : '.'}
              </>
            ) : (
              <>
                Du hast alle {history.length} Aufgaben in Ruhe zu Ende gerechnet — jetzt wissen wir
                genau, wo wir gemeinsam starten.
              </>
            )}
          </div>
        </div>

        {whyMessage && (
          <div
            style={{
              backgroundColor: '#F0F9FF',
              border: '1px solid #BAE6FD',
              borderRadius: '12px',
              padding: '1rem',
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0369A1', marginBottom: '0.3rem' }}>
              WARUM WIR GENAU HIER ARBEITEN
            </div>
            <div style={{ fontSize: '0.94rem', color: '#0C4A6E', lineHeight: 1.5 }}>{whyMessage}</div>
          </div>
        )}
      </div>

      {/* Task-by-task Breakdown */}
      {history.length > 0 && (
        <div
          style={{
            border: '1px solid #E2E8F0',
            borderRadius: '12px',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div
            style={{
              padding: '0.7rem 1rem',
              backgroundColor: '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
              fontSize: '0.84rem',
              fontWeight: 800,
              color: '#334155',
            }}
          >
            GEMEINSAME AUSWERTUNG IM DETAIL ({history.length} Aufgaben)
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {history.map((item, idx) => {
              const status = item.isFluent
                ? { label: 'Sicher & flüssig', bg: '#ECFDF5', color: '#065F46', border: '#A7F3D0', Icon: CheckCircle2 }
                : item.isCorrect
                  ? { label: 'Richtig, aber über Zielzeit', bg: '#FFFBEB', color: '#92400E', border: '#FCD34D', Icon: Clock }
                  : { label: 'Noch unsicher', bg: '#FEF2F2', color: '#991B1B', border: '#FCA5A5', Icon: AlertCircle };

              const StatusIcon = status.Icon;

              return (
                <div
                  key={`${item.questionId}-${idx}`}
                  style={{
                    padding: '0.75rem 1rem',
                    borderBottom: idx < history.length - 1 ? '1px solid #F1F5F9' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.65rem',
                  }}
                >
                  <div style={{ flex: '1 1 260px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748B' }}>
                      {item.stepTitle}
                    </div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 600, color: '#0F172A' }}>
                      {item.prompt}
                    </div>
                    <div style={{ fontSize: '0.83rem', color: '#475569', marginTop: '0.15rem' }}>
                      Antwort: <strong>{item.userAnswer}</strong>
                      {!item.isCorrect && (
                        <>
                          {' '}· Richtig: <strong style={{ color: '#065F46' }}>{item.correctAnswer}</strong>
                        </>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: item.elapsedSeconds <= item.targetSeconds ? '#065F46' : '#B91C1C',
                        backgroundColor: '#F1F5F9',
                        padding: '0.25rem 0.55rem',
                        borderRadius: '8px',
                      }}
                    >
                      {formatMicroSeconds(item.elapsedSeconds)} / Ziel {formatMicroSeconds(item.targetSeconds)}
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        backgroundColor: status.bg,
                        color: status.color,
                        border: `1px solid ${status.border}`,
                        padding: '0.25rem 0.6rem',
                        borderRadius: '999px',
                      }}
                    >
                      <StatusIcon size={14} />
                      {status.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
