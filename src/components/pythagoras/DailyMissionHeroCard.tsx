import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Sparkles,
  TrendingDown,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  formatCountdownHms,
  getDailyRecallSummary,
  getEffectiveNow,
  getMsUntilNextMidnight,
} from '../../pythagoras/viceCityDailyEngine';
import { getMissionTitle } from '../../pythagoras/viceCityTiers';
import type { ViceCityGameState } from '../../pythagoras/viceCityTypes';

interface DailyMissionHeroCardProps {
  gameState: ViceCityGameState;
  onStartDailyMission?: () => void;
}

function getCadenceColors(cadence: 200 | 150 | 100 | 75): {
  text: string;
  bg: string;
  border: string;
} {
  if (cadence === 200) {
    return {
      text: '#06121E',
      bg: '#FFB800',
      border: 'rgba(255, 184, 0, 0.9)',
    };
  }
  if (cadence === 150) {
    return {
      text: '#FDE68A',
      bg: 'rgba(255, 184, 0, 0.2)',
      border: 'rgba(255, 184, 0, 0.6)',
    };
  }
  if (cadence === 100) {
    return {
      text: '#00F0FF',
      bg: 'rgba(0, 240, 255, 0.16)',
      border: 'rgba(0, 240, 255, 0.5)',
    };
  }
  return {
    text: '#FDA4AF',
    bg: 'rgba(255, 46, 147, 0.18)',
    border: 'rgba(255, 46, 147, 0.55)',
  };
}

export const DailyMissionHeroCard: React.FC<DailyMissionHeroCardProps> = ({
  gameState,
  onStartDailyMission,
}) => {
  const [tickMs, setTickMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const effectiveNow = getEffectiveNow(gameState, new Date(tickMs));
  const summary = getDailyRecallSummary(gameState, new Date(tickMs));
  const countdownText = formatCountdownHms(getMsUntilNextMidnight(effectiveNow));
  const hasDue = summary.dueTopics.length > 0;
  const isDebugShifted = Boolean(gameState.debugDayOffset);

  // Empty state: learner hasn't cleared any mission yet
  if (summary.totalTrackedCount === 0) {
    return (
      <section
        data-testid="daily-mission-teaser"
        style={{
          padding: '0.85rem 1.15rem',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, rgba(255, 184, 0, 0.1), rgba(20, 22, 52, 0.9))',
          border: '1px dashed rgba(255, 184, 0, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', flex: '1 1 300px' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: '10px',
              backgroundColor: 'rgba(255, 184, 0, 0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Brain size={19} color="#FFB800" />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.07em', color: '#FFB800' }}>
              SPEZIAL-TAGESMISSION · 200% LOOT AB MORGEN
            </div>
            <div style={{ fontSize: '0.84rem', color: '#E2E8F0', lineHeight: 1.35 }}>
              Schließe deine erste Mission ab — morgen wartet dein erster <strong>Hot-Recall-Jackpot</strong> im 1→3→7→14→30-Tage-Rhythmus (komplett ohne Wochen-Dämpfung).
            </div>
          </div>
        </div>
        {isDebugShifted && (
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: '#00F0FF',
              backgroundColor: 'rgba(0, 240, 255, 0.12)',
              border: '1px solid rgba(0, 240, 255, 0.4)',
              padding: '0.2rem 0.55rem',
              borderRadius: '999px',
            }}
          >
            Simuliert: {gameState.debugDayOffset && gameState.debugDayOffset > 0 ? `+${gameState.debugDayOffset}` : gameState.debugDayOffset} Tag(e)
          </span>
        )}
      </section>
    );
  }

  // Completed / All caught up state
  if (!hasDue) {
    const masteredPct =
      summary.totalTrackedCount > 0
        ? Math.round((summary.longTermMasteredCount / summary.totalTrackedCount) * 100)
        : 0;

    return (
      <section
        data-testid="daily-mission-caught-up"
        style={{
          padding: '0.9rem 1.2rem',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, rgba(0, 230, 118, 0.12), rgba(14, 16, 38, 0.94))',
          border: '1.5px solid rgba(0, 230, 118, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 320px' }}>
          <CheckCircle2 size={24} color="#00E676" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 900, letterSpacing: '0.07em', color: '#00E676' }}>
                GEDÄCHTNIS-TRESOR GESICHERT
              </span>
              {isDebugShifted && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    color: '#00F0FF',
                    backgroundColor: 'rgba(0, 240, 255, 0.12)',
                    border: '1px solid rgba(0, 240, 255, 0.4)',
                    padding: '0.08rem 0.45rem',
                    borderRadius: '999px',
                  }}
                >
                  Simuliert: {gameState.debugDayOffset && gameState.debugDayOffset > 0 ? `+${gameState.debugDayOffset}` : gameState.debugDayOffset}T ({summary.todayKey})
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.86rem', color: '#E2E8F0', marginTop: '0.15rem' }}>
              Alle heutigen Wiederholungen erledigt!{' '}
              {summary.nextUpcomingTopic && (
                <>
                  Nächste 200%-Tagesmission in{' '}
                  <strong style={{ color: '#FFB800' }}>
                    {summary.nextUpcomingTopic.daysUntilDue}{' '}
                    {summary.nextUpcomingTopic.daysUntilDue === 1 ? 'Tag' : 'Tagen'}
                  </strong>{' '}
                  ({getMissionTitle(summary.nextUpcomingTopic.stepId)} · {summary.nextUpcomingTopic.intervalDays}T-Check).
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ minWidth: 190, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 800, color: '#94A3B8' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
              <Trophy size={12} color="#FFB800" /> Langzeit-Gefestigt
            </span>
            <span style={{ color: '#00E676' }}>
              {summary.longTermMasteredCount}/{summary.totalTrackedCount} ({masteredPct}%)
            </span>
          </div>
          <div style={{ height: 7, borderRadius: '999px', backgroundColor: '#1E293B', overflow: 'hidden' }}>
            <div
              style={{
                width: `${masteredPct}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #00E676, #00F0FF)',
              }}
            />
          </div>
        </div>
      </section>
    );
  }

  // ACTIVE FOMO DAILY MISSION HERO CARD
  const headlineColors = getCadenceColors(summary.headlineCadencePercent);
  const nextDropCadence = summary.dueTopics.reduce<150 | 100 | 75>(
    (max, t) => (t.nextDayCadencePercent > max ? t.nextDayCadencePercent : max),
    75
  );

  return (
    <section
      className="vice-daily-hero-card"
      data-testid="daily-mission-hero-card"
      aria-label="Spezial-Tagesmission Hot Recall"
      style={{ padding: '1.25rem 1.45rem' }}
    >
      {/* Top urgency bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.6rem',
          marginBottom: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span
            className="vice-fomo-pulse"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.72rem',
              fontWeight: 900,
              letterSpacing: '0.07em',
              color: headlineColors.text,
              backgroundColor: headlineColors.bg,
              border: `1.5px solid ${headlineColors.border}`,
              padding: '0.22rem 0.65rem',
              borderRadius: '999px',
            }}
          >
            <Flame size={13} />
            SPEZIAL-TAGESMISSION · {summary.headlineCadencePercent}% LOOT
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.72rem',
              fontWeight: 900,
              color: '#00E676',
              backgroundColor: 'rgba(0, 230, 118, 0.16)',
              border: '1px solid rgba(0, 230, 118, 0.5)',
              padding: '0.2rem 0.6rem',
              borderRadius: '999px',
            }}
          >
            <Sparkles size={12} />
            OHNE WOCHEN-DÄMPFUNG
          </span>
          {isDebugShifted && (
            <span
              style={{
                fontSize: '0.7rem',
                fontWeight: 800,
                color: '#00F0FF',
                backgroundColor: 'rgba(0, 240, 255, 0.14)',
                border: '1px solid rgba(0, 240, 255, 0.45)',
                padding: '0.18rem 0.55rem',
                borderRadius: '999px',
              }}
            >
              Simuliert: {gameState.debugDayOffset && gameState.debugDayOffset > 0 ? `+${gameState.debugDayOffset}` : gameState.debugDayOffset}T ({summary.todayKey})
            </span>
          )}
        </div>

        {/* Live countdown to midnight */}
        <div
          data-testid="daily-mission-countdown"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.3rem 0.75rem',
            borderRadius: '10px',
            backgroundColor: 'rgba(8, 9, 20, 0.78)',
            border: '1.5px solid rgba(255, 46, 147, 0.6)',
            color: '#FFE4E6',
            fontSize: '0.82rem',
            fontWeight: 900,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <Clock size={14} color="#FF2E93" />
          <span>Noch {countdownText}</span>
          <span style={{ color: '#FFB800' }}>für {summary.headlineCadencePercent}%!</span>
        </div>
      </div>

      {/* Main row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.15rem',
        }}
      >
        <div style={{ flex: '1 1 390px', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <h2
            style={{
              margin: 0,
              fontSize: '1.42rem',
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: '-0.01em',
            }}
          >
            Hot Recall: {summary.dueTopics.length}{' '}
            {summary.dueTopics.length === 1 ? 'fälliges Thema' : 'fällige Themen'} sichern
          </h2>

          {/* Explicit Jackpot + Loss warning */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              flexWrap: 'wrap',
            }}
          >
            <div
              className="vice-vault-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '10px',
                fontSize: '0.86rem',
                fontWeight: 900,
                color: '#FFB800',
              }}
            >
              <Zap size={15} />
              Jackpot: bis +{summary.totalMaxMinutes} Min · +{summary.totalMaxXp} XP
            </div>

            {summary.nextDayDropMinutes > 0 ? (
              <div
                data-testid="daily-mission-loss-warning"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.32rem 0.7rem',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 46, 147, 0.16)',
                  border: '1px solid rgba(255, 46, 147, 0.55)',
                  color: '#FDA4AF',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                }}
              >
                <TrendingDown size={14} color="#FF2E93" />
                Verpasst du heute → morgen {summary.headlineCadencePercent}% → {nextDropCadence}% (−{summary.nextDayDropMinutes} Min!)
              </div>
            ) : (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.32rem 0.7rem',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 46, 147, 0.16)',
                  border: '1px solid rgba(255, 46, 147, 0.5)',
                  color: '#FDA4AF',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                }}
              >
                <AlertTriangle size={14} color="#FF2E93" />
                Auf 75%-Boden — hol dir die Punkte jetzt zurück in den 200%-Rhythmus!
              </div>
            )}
          </div>

          {/* Topic chips */}
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
            {summary.dueTopics.map((topic) => {
              const c = getCadenceColors(topic.cadencePercent);
              return (
                <span
                  key={topic.stepId}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    padding: '0.24rem 0.6rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(8, 9, 20, 0.72)',
                    border: `1px solid ${c.border}`,
                    color: '#F8FAFC',
                  }}
                >
                  <span>{getMissionTitle(topic.stepId)}</span>
                  <span style={{ color: '#00F0FF', fontSize: '0.7rem' }}>T{topic.startingTier}</span>
                  <span style={{ color: '#94A3B8', fontSize: '0.7rem' }}>
                    {topic.record.intervalDays}T
                  </span>
                  <span
                    style={{
                      color: c.text,
                      backgroundColor: c.bg,
                      padding: '0.04rem 0.32rem',
                      borderRadius: '4px',
                      fontSize: '0.67rem',
                      fontWeight: 900,
                    }}
                  >
                    {topic.cadencePercent}%
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Primary CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
          <button
            type="button"
            data-testid="start-daily-mission-btn"
            onClick={onStartDailyMission}
            className="vice-btn-primary"
            style={{
              padding: '0.95rem 1.65rem',
              fontSize: '1.02rem',
              background: 'linear-gradient(135deg, #FFB800 0%, #FF2E93 100%)',
              color: '#0B0D17',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.55rem',
              fontWeight: 900,
            }}
          >
            <Play size={18} fill="#0B0D17" />
            TAGESMISSION STARTEN
          </button>
          <div style={{ fontSize: '0.74rem', color: '#CBD5E1', textAlign: 'right' }}>
            2 schnelle Fragen pro Thema · Schnell richtig = <strong style={{ color: '#FFB800' }}>Instant-Bonus</strong>
          </div>
        </div>
      </div>
    </section>
  );
};
