import React, { useEffect } from 'react';
import { CheckCircle2, Flame, Lock, Play, ShieldAlert, Sparkles, Star, Trophy } from 'lucide-react';
import {
  getDistrictById,
  getDistrictForStep,
  getViceMissionMeta,
  VICE_DISTRICTS,
} from '../../pythagoras/viceCityData';
import {
  BOSS_RUN_LENGTH,
  getBossWagerBounds,
  getCampaignStats,
  getDistrictAccessStatus,
  getMissionTier,
  getNextRecommendedAction,
  getNextRecommendedStepId,
  getPreviousDistrict,
  isDistrictBossUnlocked,
  previewMissionReward,
  RECAP_BONUS_MINUTES,
  RECAP_PASS_THRESHOLD,
  RECAP_RUN_LENGTH,
} from '../../pythagoras/viceCityEngine';
import { ALL_VICE_STEP_IDS, getMissionTitle, TIER_LABELS } from '../../pythagoras/viceCityTiers';
import type { ViceCityGameState, ViceDistrictId } from '../../pythagoras/viceCityTypes';
import { DailyMissionHeroCard } from './DailyMissionHeroCard';

interface DistrictMissionBoardProps {
  gameState: ViceCityGameState;
  selectedDistrictId: ViceDistrictId;
  onSelectDistrict: (districtId: ViceDistrictId) => void;
  onStartMission: (stepId: string) => void;
  onStartBoss: (districtId: ViceDistrictId) => void;
  onStartRecap: (districtId: ViceDistrictId) => void;
  onStartDailyMission?: () => void;
}

export const DistrictMissionBoard: React.FC<DistrictMissionBoardProps> = ({
  gameState,
  selectedDistrictId,
  onSelectDistrict,
  onStartMission,
  onStartBoss,
  onStartRecap,
  onStartDailyMission,
}) => {
  const recommendedAction = getNextRecommendedAction(gameState);
  const recommendedStepId = getNextRecommendedStepId(gameState);
  const recommendedTitle = getMissionTitle(recommendedStepId);
  const recommendedTier = getMissionTier(gameState, recommendedStepId);
  const recommendedMeta = getViceMissionMeta(recommendedStepId);
  const recommendedDistrict = getDistrictForStep(recommendedStepId);
  const recommendedReward = previewMissionReward(gameState, recommendedStepId);

  const selectedDistrict = getDistrictById(selectedDistrictId);
  const selectedAccess = getDistrictAccessStatus(gameState, selectedDistrict.id);
  const selectedPrevDistrict = getPreviousDistrict(selectedDistrict.id);
  const isSelectedOpen = selectedAccess === 'open';
  const bossUnlocked = isSelectedOpen && isDistrictBossUnlocked(gameState, selectedDistrict.id);
  const bossCleared = gameState.clearedBosses[selectedDistrict.id];
  const selectedBossBounds = getBossWagerBounds(gameState, selectedDistrict.id);

  const heroBossDistrict =
    recommendedAction.kind === 'boss' ? getDistrictById(recommendedAction.districtId) : null;
  const heroBossBounds = heroBossDistrict
    ? getBossWagerBounds(gameState, heroBossDistrict.id)
    : null;
  const heroRecapDistrict =
    recommendedAction.kind === 'recap' ? getDistrictById(recommendedAction.districtId) : null;
  const heroRecapPrevDistrict = heroRecapDistrict
    ? getPreviousDistrict(heroRecapDistrict.id)
    : null;

  const stats = getCampaignStats(gameState);

  // Keyboard Enter on board immediately launches the next recommended action (boss, recap, or mission)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'BUTTON')) {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (recommendedAction.kind === 'boss') {
          onStartBoss(recommendedAction.districtId);
        } else if (recommendedAction.kind === 'recap') {
          onStartRecap(recommendedAction.districtId);
        } else {
          onStartMission(recommendedAction.stepId);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStartBoss, onStartMission, onStartRecap, recommendedAction]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* FOMO SPACED-REPETITION DAILY MISSION HERO */}
      <DailyMissionHeroCard
        gameState={gameState}
        onStartDailyMission={onStartDailyMission}
      />

      {/* HERO: NEXT BOSS OR NEXT MISSION */}
      {heroBossDistrict ? (
        <section
          className="vice-hero-card"
          style={{
            overflow: 'hidden',
            border: '1.5px solid rgba(255, 46, 147, 0.72)',
          }}
        >
          <div
            className="vice-art-banner"
            style={{
              height: 155,
              borderRadius: '18px 18px 0 0',
              border: 'none',
              borderBottom: '1px solid rgba(255, 46, 147, 0.45)',
            }}
          >
            <img
              src={heroBossDistrict.imagePath}
              alt={heroBossDistrict.name}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(180deg, rgba(25,6,22,0.28) 0%, rgba(18,10,34,0.82) 70%, rgba(14,16,38,0.98) 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '0.9rem 1.5rem',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.08em', color: '#FF7AC6' }}>
                BEZIRKS-BOSS FREIGESCHALTET · OPERATION 90°
              </div>
              <div style={{ fontSize: '0.92rem', color: '#E2E8F0', maxWidth: 720, marginTop: '0.2rem' }}>
                {heroBossDistrict.storyHook}
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '1.25rem 1.5rem 1.4rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 900,
                    letterSpacing: '0.07em',
                    color: '#06121E',
                    backgroundColor: heroBossDistrict.accentColor,
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    textTransform: 'uppercase',
                  }}
                >
                  BEZIRK {heroBossDistrict.order}: {heroBossDistrict.name}
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 900,
                    color: '#FF7AC6',
                    backgroundColor: 'rgba(255, 46, 147, 0.2)',
                    border: '1px solid rgba(255, 46, 147, 0.55)',
                    padding: '0.18rem 0.6rem',
                    borderRadius: '999px',
                  }}
                >
                  BEZIRKS-BOSS · {BOSS_RUN_LENGTH} MIX-AUFGABEN
                </span>
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    color: '#FFB800',
                    backgroundColor: 'rgba(255, 184, 0, 0.14)',
                    border: '1px solid rgba(255, 184, 0, 0.45)',
                    padding: '0.18rem 0.6rem',
                    borderRadius: '999px',
                  }}
                >
                  {heroBossBounds && heroBossBounds.maxWager > 0
                    ? `HIGH RISK · BIS +${heroBossBounds.maxWager} MIN (2× EINSATZ)`
                    : 'HIGH RISK · 2× EINSATZ'}
                </span>
              </div>

              <h1 style={{ margin: '0.15rem 0 0', fontSize: '1.5rem', fontWeight: 900, color: '#FFFFFF' }}>
                {heroBossDistrict.bossName}
                <span style={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.95rem', marginLeft: '0.6rem' }}>
                  ({heroBossDistrict.bossSubtitle})
                </span>
              </h1>

              <div className="vice-comms-box">
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 900,
                    padding: '0.16rem 0.48rem',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255, 46, 147, 0.2)',
                    color: '#FF7AC6',
                    flexShrink: 0,
                  }}
                >
                  BOSS
                </span>
                <span style={{ color: '#E2E8F0', fontSize: '0.9rem', lineHeight: 1.4 }}>
                  {heroBossDistrict.bossStoryIntro}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
              <button
                type="button"
                data-testid="start-next-boss-btn"
                onClick={() => onStartBoss(heroBossDistrict.id)}
                className="vice-btn-primary"
                style={{
                  padding: '0.9rem 1.55rem',
                  fontSize: '1rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                }}
              >
                <ShieldAlert size={18} />
                BOSS STARTEN
                <span
                  style={{
                    fontSize: '0.72rem',
                    backgroundColor: 'rgba(0, 0, 0, 0.28)',
                    padding: '0.15rem 0.45rem',
                    borderRadius: '6px',
                  }}
                >
                  Enter ↵
                </span>
              </button>
              <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                Kampagne: <strong style={{ color: '#00E676' }}>{stats.clearedMissionsCount}/{stats.totalMissionsCount}</strong> Missionen ·{' '}
                <strong style={{ color: '#FFB800' }}>{stats.clearedBossesCount}/{stats.totalBossesCount}</strong> Bosse
              </div>
            </div>
          </div>
        </section>
      ) : heroRecapDistrict && heroRecapPrevDistrict ? (
        <section
          className="vice-hero-card"
          style={{
            overflow: 'hidden',
            border: '1.5px solid rgba(0, 240, 255, 0.7)',
          }}
        >
          <div
            className="vice-art-banner"
            style={{
              height: 155,
              borderRadius: '18px 18px 0 0',
              border: 'none',
              borderBottom: '1px solid rgba(0, 240, 255, 0.4)',
            }}
          >
            <img src={heroRecapDistrict.imagePath} alt={heroRecapDistrict.name} />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(180deg, rgba(6,16,28,0.28) 0%, rgba(10,18,40,0.84) 70%, rgba(14,16,38,0.98) 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '0.9rem 1.5rem',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.08em', color: '#00F0FF' }}>
                WEISST DU NOCH? · KAPITEL-ÜBERGANG
              </div>
              <div style={{ fontSize: '0.92rem', color: '#E2E8F0', maxWidth: 720, marginTop: '0.2rem' }}>
                {heroRecapPrevDistrict.name} → {heroRecapDistrict.name}
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '1.25rem 1.5rem 1.4rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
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
                    textTransform: 'uppercase',
                  }}
                >
                  BEZIRK {heroRecapDistrict.order}: {heroRecapDistrict.name}
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 900,
                    color: '#00F0FF',
                    backgroundColor: 'rgba(0, 240, 255, 0.14)',
                    border: '1px solid rgba(0, 240, 255, 0.45)',
                    padding: '0.18rem 0.6rem',
                    borderRadius: '999px',
                  }}
                >
                  {RECAP_RUN_LENGTH} RÜCKBLICK-AUFGABEN · AB {RECAP_PASS_THRESHOLD}/{RECAP_RUN_LENGTH} FREI
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#FFB800',
                    backgroundColor: 'rgba(255, 184, 0, 0.14)',
                    border: '1px solid rgba(255, 184, 0, 0.45)',
                    padding: '0.18rem 0.6rem',
                    borderRadius: '999px',
                  }}
                >
                  +{RECAP_BONUS_MINUTES} MIN &amp; RESPECT BONUS
                </span>
              </div>

              <h1 style={{ margin: '0.15rem 0 0', fontSize: '1.5rem', fontWeight: 900, color: '#FFFFFF' }}>
                Weißt du noch?
                <span style={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.95rem', marginLeft: '0.6rem' }}>
                  (Kurzer Check aus {heroRecapPrevDistrict.name})
                </span>
              </h1>

              <div className="vice-comms-box">
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 900,
                    padding: '0.16rem 0.48rem',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(0, 240, 255, 0.18)',
                    color: '#00F0FF',
                    flexShrink: 0,
                  }}
                >
                  RECAP
                </span>
                <span style={{ color: '#E2E8F0', fontSize: '0.9rem', lineHeight: 1.4 }}>
                  Knack {RECAP_PASS_THRESHOLD} von {RECAP_RUN_LENGTH} schnellen Aufgaben aus {heroRecapPrevDistrict.name}, um {heroRecapDistrict.name} freizuschalten — Einmal-Bonus inklusive.
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
              <button
                type="button"
                data-testid="start-next-recap-btn"
                onClick={() => onStartRecap(heroRecapDistrict.id)}
                className="vice-btn-cyan"
                style={{
                  padding: '0.9rem 1.55rem',
                  fontSize: '1rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                }}
              >
                <Sparkles size={18} />
                WEISST DU NOCH? STARTEN
                <span
                  style={{
                    fontSize: '0.72rem',
                    backgroundColor: 'rgba(0, 0, 0, 0.28)',
                    padding: '0.15rem 0.45rem',
                    borderRadius: '6px',
                  }}
                >
                  Enter ↵
                </span>
              </button>
              <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                Kampagne: <strong style={{ color: '#00E676' }}>{stats.clearedMissionsCount}/{stats.totalMissionsCount}</strong> Missionen ·{' '}
                <strong style={{ color: '#FFB800' }}>{stats.clearedBossesCount}/{stats.totalBossesCount}</strong> Bosse
              </div>
            </div>
          </div>
        </section>
      ) : (
      <section className="vice-hero-card" style={{ overflow: 'hidden' }}>
        <div
          className="vice-art-banner"
          style={{
            height: 155,
            borderRadius: '18px 18px 0 0',
            border: 'none',
            borderBottom: '1px solid rgba(0, 240, 255, 0.25)',
          }}
        >
          <img
            src={recommendedDistrict.imagePath}
            alt={recommendedDistrict.name}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(8,9,20,0.22) 0%, rgba(11,14,34,0.78) 70%, rgba(14,16,38,0.98) 100%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              padding: '0.9rem 1.5rem',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.08em', color: recommendedDistrict.accentColor }}>
              {recommendedDistrict.chapterTitle.toUpperCase()} · OPERATION 90°
            </div>
            <div style={{ fontSize: '0.92rem', color: '#E2E8F0', maxWidth: 720, marginTop: '0.2rem' }}>
              {recommendedDistrict.storyHook}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '1.25rem 1.5rem 1.4rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 900,
                  letterSpacing: '0.07em',
                  color: '#06121E',
                  backgroundColor: recommendedDistrict.accentColor,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '999px',
                  textTransform: 'uppercase',
                }}
              >
                BEZIRK {recommendedDistrict.order}: {recommendedDistrict.name}
              </span>
              <span
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  color: '#FFB800',
                  backgroundColor: 'rgba(255, 184, 0, 0.14)',
                  border: '1px solid rgba(255, 184, 0, 0.45)',
                  padding: '0.18rem 0.6rem',
                  borderRadius: '999px',
                }}
              >
                LOOT: +{recommendedReward.minutes} MIN GTA 6
              </span>
              <span style={{ fontSize: '0.76rem', color: '#00F0FF', fontWeight: 800 }}>
                {TIER_LABELS[recommendedTier]}
              </span>
            </div>

            <h1 style={{ margin: '0.15rem 0 0', fontSize: '1.5rem', fontWeight: 900, color: '#FFFFFF' }}>
              {recommendedMeta.codename}
              <span style={{ color: '#94A3B8', fontWeight: 600, fontSize: '0.95rem', marginLeft: '0.6rem' }}>
                ({recommendedTitle})
              </span>
            </h1>

            <div className="vice-comms-box">
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 900,
                  padding: '0.16rem 0.48rem',
                  borderRadius: '6px',
                  backgroundColor: recommendedMeta.speaker === 'Rico' ? 'rgba(0, 240, 255, 0.18)' : 'rgba(255, 46, 147, 0.2)',
                  color: recommendedMeta.speaker === 'Rico' ? '#00F0FF' : '#FF7AC6',
                  flexShrink: 0,
                }}
              >
                {recommendedMeta.speaker.toUpperCase()}
              </span>
              <span style={{ color: '#E2E8F0', fontSize: '0.9rem', lineHeight: 1.4 }}>
                {recommendedMeta.storyIntro}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
            <button
              type="button"
              data-testid="start-next-mission-btn"
              onClick={() => onStartMission(recommendedStepId)}
              className="vice-btn-primary"
              style={{
                padding: '0.9rem 1.55rem',
                fontSize: '1rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
              }}
            >
              <Play size={18} fill="#FFFFFF" />
              MISSION STARTEN
              <span
                style={{
                  fontSize: '0.72rem',
                  backgroundColor: 'rgba(0, 0, 0, 0.28)',
                  padding: '0.15rem 0.45rem',
                  borderRadius: '6px',
                }}
              >
                Enter ↵
              </span>
            </button>
            <div style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
              Kampagne: <strong style={{ color: '#00E676' }}>{stats.clearedMissionsCount}/{stats.totalMissionsCount}</strong> Missionen ·{' '}
              <strong style={{ color: '#FFB800' }}>{stats.clearedBossesCount}/{stats.totalBossesCount}</strong> Bosse
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 7-DISTRICT MAP STRIP */}
      <section aria-label="Vice City Bezirke" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(138px, 1fr))',
            gap: '0.55rem',
          }}
        >
          {VICE_DISTRICTS.map((district) => {
            const clearedInDistrict = district.stepIds.filter((id) => Boolean(gameState.clearedMissions[id])).length;
            const totalInDistrict = district.stepIds.length;
            const isSelected = district.id === selectedDistrict.id;
            const isConquered = Boolean(gameState.clearedBosses[district.id]);
            const allMissionsDone = clearedInDistrict === totalInDistrict;
            const access = getDistrictAccessStatus(gameState, district.id);
            const isLocked = access === 'locked';
            const isRecapRequired = access === 'recap_required';

            return (
              <button
                key={district.id}
                type="button"
                onClick={() => onSelectDistrict(district.id)}
                style={{
                  textAlign: 'left',
                  padding: 0,
                  overflow: 'hidden',
                  borderRadius: '14px',
                  backgroundColor: isSelected ? 'rgba(26, 30, 66, 0.96)' : 'rgba(15, 17, 38, 0.82)',
                  border: isSelected
                    ? `2px solid ${district.accentColor}`
                    : isRecapRequired
                      ? '1.5px solid rgba(0, 240, 255, 0.72)'
                      : allMissionsDone && !isConquered && !isLocked
                        ? '1.5px solid rgba(255, 46, 147, 0.75)'
                        : isConquered
                          ? '1px solid rgba(0, 230, 118, 0.45)'
                          : '1px solid rgba(148, 163, 184, 0.2)',
                  color: '#F8FAFC',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  opacity: isLocked && !isSelected ? 0.68 : 1,
                }}
              >
                <div style={{ position: 'relative', height: 54, width: '100%', overflow: 'hidden' }}>
                  <img
                    src={district.imagePath}
                    alt={district.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      opacity: isLocked ? 0.35 : isSelected ? 0.95 : 0.72,
                      filter: isLocked ? 'grayscale(0.9)' : 'none',
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(8,9,20,0.15) 0%, rgba(15,17,38,0.92) 100%)',
                    }}
                  />
                </div>
                <div style={{ padding: '0.5rem 0.75rem 0.7rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: isLocked ? '#94A3B8' : district.accentColor }}>
                      BEZIRK {district.order}
                    </span>
                    {isLocked ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                          fontSize: '0.64rem',
                          fontWeight: 800,
                          color: '#94A3B8',
                        }}
                      >
                        <Lock size={11} color="#64748B" />
                        Gesperrt
                      </span>
                    ) : isRecapRequired ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                          fontSize: '0.62rem',
                          fontWeight: 900,
                          letterSpacing: '0.04em',
                          color: '#00F0FF',
                          backgroundColor: 'rgba(0, 240, 255, 0.16)',
                          border: '1px solid rgba(0, 240, 255, 0.5)',
                          padding: '0.08rem 0.35rem',
                          borderRadius: '999px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Sparkles size={10} color="#00F0FF" />
                        RECAP
                      </span>
                    ) : isConquered ? (
                      <Trophy size={13} color="#FFB800" />
                    ) : allMissionsDone ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.2rem',
                          fontSize: '0.62rem',
                          fontWeight: 900,
                          letterSpacing: '0.04em',
                          color: '#FF7AC6',
                          backgroundColor: 'rgba(255, 46, 147, 0.2)',
                          border: '1px solid rgba(255, 46, 147, 0.55)',
                          padding: '0.08rem 0.35rem',
                          borderRadius: '999px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <Flame size={11} color="#FF2E93" />
                        BOSS BEREIT
                      </span>
                    ) : (
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94A3B8' }}>
                        {clearedInDistrict}/{totalInDistrict}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 800, lineHeight: 1.2 }}>{district.name}</div>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8', lineHeight: 1.2 }}>{district.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SELECTED DISTRICT MISSIONS + BOSS */}
      <section className="vice-card" style={{ padding: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.85rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: '1 1 360px' }}>
            <img
              src={selectedDistrict.imagePath}
              alt={selectedDistrict.name}
              style={{
                width: 84,
                height: 54,
                borderRadius: '10px',
                objectFit: 'cover',
                border: `1px solid ${selectedDistrict.accentColor}`,
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: selectedDistrict.accentColor, letterSpacing: '0.06em' }}>
                {selectedDistrict.chapterTitle.toUpperCase()} · {selectedDistrict.tagline.toUpperCase()}
              </div>
              <h2 style={{ margin: '0.1rem 0 0', fontSize: '1.25rem', fontWeight: 900, color: '#FFFFFF' }}>
                {selectedDistrict.name} — Aufträge
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#CBD5E1', marginTop: '0.15rem' }}>
                {selectedDistrict.storyHook}
              </div>
            </div>
          </div>

          <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
            Auch Wiederholungen &amp; Einsatz bringen GTA-6-Minuten.
          </span>
        </div>

        {/* LOCK OR RECAP GATE BANNER */}
        {selectedAccess === 'locked' && selectedPrevDistrict && (
          <div
            data-testid="district-locked-banner"
            style={{
              marginBottom: '1rem',
              padding: '0.95rem 1.15rem',
              borderRadius: '14px',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.35)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: '1 1 280px' }}>
              <Lock size={20} color="#94A3B8" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.88rem', color: '#E2E8F0', lineHeight: 1.45 }}>
                Bezirk {selectedDistrict.order} ({selectedDistrict.name}) ist noch gesperrt. Besiege zuerst den Boss in{' '}
                <strong>
                  Bezirk {selectedPrevDistrict.order} ({selectedPrevDistrict.name})
                </strong>
                , um den „Weißt du noch?“-Check freizuschalten.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectDistrict(selectedPrevDistrict.id)}
              className="vice-btn-ghost"
              style={{ padding: '0.52rem 0.95rem', fontSize: '0.84rem' }}
            >
              Zu Bezirk {selectedPrevDistrict.order} wechseln
            </button>
          </div>
        )}

        {selectedAccess === 'recap_required' && selectedPrevDistrict && (
          <div
            data-testid="district-recap-banner"
            style={{
              marginBottom: '1rem',
              padding: '1rem 1.2rem',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, rgba(0, 240, 255, 0.14), rgba(15, 23, 42, 0.9))',
              border: '1.5px solid rgba(0, 240, 255, 0.55)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', flex: '1 1 300px' }}>
              <Sparkles size={22} color="#00F0FF" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#00F0FF', letterSpacing: '0.06em' }}>
                  WEISST DU NOCH? · {selectedPrevDistrict.name.toUpperCase()} → {selectedDistrict.name.toUpperCase()}
                </div>
                <div style={{ fontSize: '0.9rem', color: '#F8FAFC', marginTop: '0.15rem', lineHeight: 1.4 }}>
                  {RECAP_RUN_LENGTH} knackige Rückblick-Aufgaben aus {selectedPrevDistrict.name}. Ab{' '}
                  {RECAP_PASS_THRESHOLD}/{RECAP_RUN_LENGTH} ist Bezirk {selectedDistrict.order} frei (+Respect XP &amp; einmalig +{RECAP_BONUS_MINUTES} Min Bonus).
                </div>
              </div>
            </div>
            <button
              type="button"
              data-testid="district-start-recap-btn"
              onClick={() => onStartRecap(selectedDistrict.id)}
              className="vice-btn-cyan"
              style={{
                padding: '0.68rem 1.15rem',
                fontSize: '0.88rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Sparkles size={15} />
              Weißt du noch? starten ({RECAP_RUN_LENGTH} Aufgaben)
            </button>
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '0.75rem',
            opacity: selectedAccess === 'locked' ? 0.52 : selectedAccess === 'recap_required' ? 0.58 : 1,
          }}
        >
          {selectedDistrict.stepIds.map((stepId) => {
            const orderNum = ALL_VICE_STEP_IDS.indexOf(stepId) + 1;
            const title = getMissionTitle(stepId);
            const meta = getViceMissionMeta(stepId);
            const record = gameState.clearedMissions[stepId];
            const reward = previewMissionReward(gameState, stepId);
            const tier = getMissionTier(gameState, stepId);
            const isNext = isSelectedOpen && stepId === recommendedStepId;

            return (
              <div
                key={stepId}
                style={{
                  padding: '0.95rem',
                  borderRadius: '14px',
                  backgroundColor: isNext ? 'rgba(0, 240, 255, 0.08)' : 'rgba(10, 12, 28, 0.78)',
                  border: isNext
                    ? `1.5px solid ${selectedDistrict.accentColor}`
                    : record
                      ? '1px solid rgba(0, 230, 118, 0.35)'
                      : '1px solid rgba(148, 163, 184, 0.18)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94A3B8' }}>
                    #{orderNum} · Tier {tier}/4
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    {record?.cleanSweepClaimed && (
                      <span
                        title="Clean Sweep (4/4)"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.15rem',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          color: '#FFB800',
                        }}
                      >
                        <Star size={12} fill="#FFB800" />
                        4/4
                      </span>
                    )}
                    {record ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          color: '#00E676',
                        }}
                      >
                        <CheckCircle2 size={13} />
                        {record.fastTracked ? 'Fast-Track' : 'Cleared'}
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          color: '#FFB800',
                        }}
                      >
                        +{reward.minutes} Min
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#F8FAFC' }}>{meta.codename}</div>
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginTop: '0.1rem' }}>{title}</div>
                </div>

                <button
                  type="button"
                  disabled={!isSelectedOpen}
                  onClick={() => {
                    if (isSelectedOpen) onStartMission(stepId);
                  }}
                  className={isNext ? 'vice-btn-cyan' : 'vice-btn-ghost'}
                  style={{
                    marginTop: 'auto',
                    padding: '0.55rem 0.85rem',
                    fontSize: '0.84rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {selectedAccess === 'locked' ? (
                    <>
                      <Lock size={13} />
                      Gesperrt
                    </>
                  ) : selectedAccess === 'recap_required' ? (
                    <>
                      <Sparkles size={13} />
                      Recap nötig
                    </>
                  ) : (
                    <>
                      <Play size={14} />
                      {record && !record.fastTracked ? `Replay (+~${reward.minutes} Min)` : `Starten (+${reward.minutes} Min)`}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* DISTRICT BOSS CARD */}
        <div
          style={{
            marginTop: '1rem',
            padding: '1rem 1.15rem',
            borderRadius: '16px',
            background: bossCleared
              ? 'linear-gradient(135deg, rgba(0, 230, 118, 0.14), rgba(15, 23, 42, 0.9))'
              : bossUnlocked
                ? 'linear-gradient(135deg, rgba(255, 46, 147, 0.18), rgba(255, 184, 0, 0.12))'
                : 'rgba(10, 12, 26, 0.72)',
            border: bossCleared
              ? '1.5px solid rgba(0, 230, 118, 0.55)'
              : bossUnlocked
                ? '1.5px solid rgba(255, 46, 147, 0.6)'
                : '1px dashed rgba(148, 163, 184, 0.3)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '12px',
                backgroundColor: bossCleared
                  ? 'rgba(0, 230, 118, 0.18)'
                  : bossUnlocked
                    ? 'rgba(255, 46, 147, 0.2)'
                    : 'rgba(51, 65, 85, 0.4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {bossCleared ? (
                <Trophy size={22} color="#00E676" />
              ) : bossUnlocked ? (
                <ShieldAlert size={22} color="#FF2E93" />
              ) : (
                <Lock size={20} color="#64748B" />
              )}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 900, color: '#FFB800', letterSpacing: '0.05em' }}>
                  BEZIRKS-BOSS · {BOSS_RUN_LENGTH} MIX-AUFGABEN
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#FFB800',
                    backgroundColor: 'rgba(255, 184, 0, 0.16)',
                    padding: '0.1rem 0.5rem',
                    borderRadius: '999px',
                  }}
                >
                  {selectedBossBounds.maxWager > 0
                    ? `HIGH RISK · BIS +${selectedBossBounds.maxWager} MIN (2× EINSATZ)`
                    : 'HIGH RISK · 2× EINSATZ'}
                </span>
              </div>
              <div style={{ fontSize: '1.08rem', fontWeight: 900, color: '#FFFFFF', marginTop: '0.1rem' }}>
                {selectedDistrict.bossName}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>
                {bossUnlocked
                  ? selectedDistrict.bossSubtitle
                  : 'Schließe erst alle Missionen in diesem Bezirk ab, um den Boss freizuschalten.'}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!bossUnlocked}
            onClick={() => onStartBoss(selectedDistrict.id)}
            className={bossUnlocked ? 'vice-btn-primary' : 'vice-btn-ghost'}
            style={{
              padding: '0.68rem 1.15rem',
              fontSize: '0.88rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            {bossCleared ? 'Boss Replay' : bossUnlocked ? 'Boss starten' : 'Gesperrt'}
          </button>
        </div>
      </section>
    </div>
  );
};
