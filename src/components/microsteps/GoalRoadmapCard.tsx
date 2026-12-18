import React from 'react';
import { CheckCircle2, Flag, MapPin, ChevronRight } from 'lucide-react';
import type { MicroGoalDefinition, StudentMicroProgress } from '../../microsteps/types';

interface GoalRoadmapCardProps {
  goal: MicroGoalDefinition;
  progress: StudentMicroProgress;
  compact?: boolean;
  onOpenLadder?: () => void;
}

export const GoalRoadmapCard: React.FC<GoalRoadmapCardProps> = ({
  goal,
  progress,
  compact = false,
  onOpenLadder,
}) => {
  const totalSteps = goal.steps.length;
  const masteredSteps = goal.steps.filter((s) => progress.stepStates[s.id]?.status === 'mastered').length;
  const remainingSteps = Math.max(0, totalSteps - masteredSteps);
  const percent = totalSteps > 0 ? Math.round((masteredSteps / totalSteps) * 100) : 0;

  const focusStep =
    goal.steps.find((s) => s.id === progress.currentFocusStepId) ??
    goal.steps.find((s) => progress.stepStates[s.id]?.status !== 'mastered') ??
    goal.steps[goal.steps.length - 1];

  const activeStage = goal.stages.find((st) => st.id === focusStep?.stageId) ?? goal.stages[0];
  const allDone = masteredSteps === totalSteps && totalSteps > 0;

  return (
    <section
      data-testid="goal-roadmap-card"
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '18px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
        padding: compact ? '1.15rem 1.3rem' : '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.1rem',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.6rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#059669', letterSpacing: '0.03em' }}>
            DEIN STANDORT AUF DEM WEG ZUM ZIEL
          </div>
          <h3 style={{ margin: '0.1rem 0 0', fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
            {goal.title}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#3730A3',
              backgroundColor: '#EEF2FF',
              border: '1px solid #C7D2FE',
              padding: '0.25rem 0.65rem',
              borderRadius: '999px',
            }}
          >
            {goal.id === 'pythagoras' ? 'Ziel: a² + b² = c²' : 'Ziel: ESA-Basis'}
          </span>
          <span
            style={{
              fontSize: '0.88rem',
              fontWeight: 800,
              color: '#065F46',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              padding: '0.25rem 0.7rem',
              borderRadius: '999px',
            }}
          >
            {masteredSteps}/{totalSteps} ({percent} %)
          </span>
        </div>
      </div>

      {/* Stage Milestone Path */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${goal.stages.length}, minmax(105px, 1fr))`,
          gap: '0.5rem',
          overflowX: 'auto',
          paddingBottom: '0.25rem',
        }}
      >
        {goal.stages.map((stage, idx) => {
          const stageSteps = goal.steps.filter((s) => s.stageId === stage.id);
          const stageMastered = stageSteps.filter(
            (s) => progress.stepStates[s.id]?.status === 'mastered'
          ).length;
          const isCompleted = stageSteps.length > 0 && stageMastered === stageSteps.length;
          const isActive = !allDone && stage.id === activeStage?.id;
          const isLast = idx === goal.stages.length - 1;

          // Strip leading "1. " number prefix for compact label
          const shortTitle = stage.title.replace(/^\d+\.\s*/, '');

          return (
            <div
              key={stage.id}
              data-stage-status={isCompleted ? 'completed' : isActive ? 'active' : 'upcoming'}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                padding: '0.65rem 0.65rem',
                borderRadius: '12px',
                backgroundColor: isCompleted ? '#ECFDF5' : isActive ? '#EEF2FF' : '#F8FAFC',
                border: isCompleted
                  ? '1px solid #6EE7B7'
                  : isActive
                    ? '2px solid #4F46E5'
                    : '1px solid #E2E8F0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.25rem' }}>
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    backgroundColor: isCompleted ? '#10B981' : isActive ? '#4F46E5' : '#CBD5E1',
                    color: '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  {isCompleted ? (
                    <CheckCircle2 size={15} />
                  ) : isLast ? (
                    <Flag size={13} />
                  ) : (
                    idx + 1
                  )}
                </span>

                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: isCompleted ? '#047857' : isActive ? '#3730A3' : '#64748B',
                  }}
                >
                  {stageMastered}/{stageSteps.length}
                </span>
              </div>

              <div
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: isCompleted ? '#065F46' : isActive ? '#1E1B4B' : '#475569',
                  lineHeight: 1.25,
                }}
              >
                {shortTitle}
              </div>

              {isActive && (
                <div
                  style={{
                    marginTop: 'auto',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.2rem',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    color: '#4338CA',
                    textTransform: 'uppercase',
                  }}
                >
                  <MapPin size={11} />
                  Hier sind wir
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Atomic Step Segments Bar */}
      {!compact && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div
            aria-label="Fortschritt über alle atomaren Bausteine"
            style={{
              display: 'flex',
              gap: '3px',
              alignItems: 'center',
            }}
          >
            {goal.steps.map((step) => {
              const status = progress.stepStates[step.id]?.status;
              const isMastered = status === 'mastered';
              const isFocus = !allDone && step.id === focusStep?.id;
              return (
                <div
                  key={step.id}
                  title={`#${step.order} ${step.title}${isMastered ? ' (geschafft)' : isFocus ? ' (aktuell)' : ''}`}
                  style={{
                    flex: 1,
                    height: isFocus ? 14 : 10,
                    borderRadius: '4px',
                    backgroundColor: isMastered ? '#10B981' : isFocus ? '#4F46E5' : '#E2E8F0',
                    border: isFocus ? '2px solid #312E81' : 'none',
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B' }}>
            <span>Start: {goal.steps[0]?.title}</span>
            <span>Ziel: {goal.steps[goal.steps.length - 1]?.title}</span>
          </div>
        </div>
      )}

      {/* Footer status & optional link */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          paddingTop: '0.5rem',
          borderTop: '1px solid #F1F5F9',
          fontSize: '0.88rem',
          color: '#334155',
        }}
      >
        <div>
          {allDone ? (
            <strong style={{ color: '#059669' }}>
              Ziel erreicht! Alle {totalSteps} Bausteine gemeistert.
            </strong>
          ) : (
            <span>
              Aktuelle Etappe: <strong>{activeStage?.title}</strong> · Noch{' '}
              <strong>{remainingSteps}</strong>{' '}
              {remainingSteps === 1 ? 'Baustein' : 'Bausteine'} bis zum Ziel
            </span>
          )}
        </div>

        {onOpenLadder && (
          <button
            type="button"
            onClick={onOpenLadder}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: '#4F46E5',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.2rem',
            }}
          >
            Alle Bausteine ansehen
            <ChevronRight size={15} />
          </button>
        )}
      </div>
    </section>
  );
};
