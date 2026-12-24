import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Vault,
} from 'lucide-react';
import { isMicroAnswerCorrect } from '../../microsteps/engine';
import type { MicroQuestion } from '../../microsteps/types';
import { getDistrictById, getViceMissionMeta } from '../../pythagoras/viceCityData';
import {
  BOSS_EQUIPMENT_CATALOG,
  BOSS_PASS_THRESHOLD,
  BOSS_RUN_LENGTH,
  generateEquipmentPrepQuestions,
  getBossEquipmentItem,
  getBossWagerBounds,
  getPreparedBossEquipment,
} from '../../pythagoras/viceCityEngine';
import type {
  BossEquipmentId,
  ViceCityGameState,
  ViceDistrictId,
} from '../../pythagoras/viceCityTypes';
import { ViceMissionScene } from './ViceMissionScene';

interface BossLoadoutScreenProps {
  gameState: ViceCityGameState;
  districtId: ViceDistrictId;
  onCancel: () => void;
  onEarnEquipment: (equipmentId: BossEquipmentId) => void;
  onLaunchBoss: (wagerMinutes: number) => void;
}

interface ActivePrepState {
  equipmentId: BossEquipmentId;
  questions: MicroQuestion[];
  qIndex: number;
  correctCount: number;
  lastCorrect: boolean | null;
  lastAnswer: string;
  isFinished: boolean;
  passed: boolean;
}

const EQUIPMENT_ICONS: Record<BossEquipmentId, React.ReactNode> = {
  one_time_calculator: <Calculator size={20} color="#00F0FF" />,
  crew_hint: <Lightbulb size={20} color="#FFB800" />,
  error_shield: <Shield size={20} color="#00E676" />,
};

export const BossLoadoutScreen: React.FC<BossLoadoutScreenProps> = ({
  gameState,
  districtId,
  onCancel,
  onEarnEquipment,
  onLaunchBoss,
}) => {
  const district = getDistrictById(districtId);
  const earnedEquipment = getPreparedBossEquipment(gameState, districtId);
  const bounds = getBossWagerBounds(gameState, districtId);

  const [wagerMinutes, setWagerMinutes] = useState<number>(() => {
    if (bounds.maxWager === 0) return 0;
    return Math.min(
      bounds.maxWager,
      Math.max(bounds.minWager, Math.round((bounds.minWager + bounds.maxWager) / 2))
    );
  });
  const [activePrep, setActivePrep] = useState<ActivePrepState | null>(null);
  const [prepSeed, setPrepSeed] = useState(0);
  const [prepInput, setPrepInput] = useState('');
  const [unlockedBanner, setUnlockedBanner] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);

  const effectiveWager =
    bounds.maxWager === 0
      ? 0
      : Math.min(bounds.maxWager, Math.max(bounds.minWager, wagerMinutes));
  const maxRecoveryAtFullLoss =
    effectiveWager > 0 ? Math.max(1, Math.round(effectiveWager * 0.5)) : 0;

  const quarterWager =
    bounds.maxWager === 0
      ? 0
      : Math.min(
          bounds.maxWager,
          Math.max(bounds.minWager, Math.round(bounds.districtEarnedMinutes * 0.25))
        );

  const startPrep = (equipmentId: BossEquipmentId, nextSeed = prepSeed + 1) => {
    setPrepSeed(nextSeed);
    setUnlockedBanner(null);
    setPrepInput('');
    setActivePrep({
      equipmentId,
      questions: generateEquipmentPrepQuestions(districtId, equipmentId, nextSeed * 7),
      qIndex: 0,
      correctCount: 0,
      lastCorrect: null,
      lastAnswer: '',
      isFinished: false,
      passed: false,
    });
  };

  useEffect(() => {
    if (!activePrep || activePrep.isFinished) return;
    if (activePrep.lastCorrect !== null) {
      nextBtnRef.current?.focus();
    } else if (activePrep.questions[activePrep.qIndex]?.inputMode === 'number') {
      inputRef.current?.focus();
    }
  }, [activePrep]);

  const submitPrepAnswer = (rawAnswer: string) => {
    if (!activePrep || activePrep.isFinished || activePrep.lastCorrect !== null) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;
    const q = activePrep.questions[activePrep.qIndex];
    if (!q) return;

    const isCorrect = isMicroAnswerCorrect(q, trimmed);
    setActivePrep({
      ...activePrep,
      correctCount: isCorrect ? activePrep.correctCount + 1 : activePrep.correctCount,
      lastCorrect: isCorrect,
      lastAnswer: trimmed,
    });
  };

  const advancePrep = () => {
    if (!activePrep || activePrep.lastCorrect === null) return;
    const nextIdx = activePrep.qIndex + 1;
    if (nextIdx >= activePrep.questions.length) {
      const item = getBossEquipmentItem(activePrep.equipmentId);
      const passed = activePrep.correctCount >= item.prepPassThreshold;
      if (passed) {
        onEarnEquipment(item.id);
        setUnlockedBanner(`${item.name} freigeschaltet und für diesen Boss bereit!`);
        setActivePrep(null);
        setPrepInput('');
      } else {
        setActivePrep({
          ...activePrep,
          isFinished: true,
          passed: false,
        });
      }
      return;
    }

    setPrepInput('');
    setActivePrep({
      ...activePrep,
      qIndex: nextIdx,
      lastCorrect: null,
      lastAnswer: '',
    });
  };

  // Keyboard shortcuts during Heist-Prep challenge
  useEffect(() => {
    if (!activePrep || activePrep.isFinished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (activePrep.lastCorrect !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advancePrep();
        }
        return;
      }
      const q = activePrep.questions[activePrep.qIndex];
      if (q?.inputMode === 'choice' && q.options) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < q.options.length) {
          e.preventDefault();
          submitPrepAnswer(q.options[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // =========================================================================
  // INLINE HEIST-PREP MINI-CHALLENGE VIEW
  // =========================================================================
  if (activePrep) {
    const item = getBossEquipmentItem(activePrep.equipmentId);
    const currentQ = activePrep.questions[activePrep.qIndex] ?? activePrep.questions[0];
    const missionMeta = getViceMissionMeta(currentQ.stepId);

    return (
      <section
        data-testid="boss-prep-challenge"
        className="vice-hero-card"
        style={{
          maxWidth: 760,
          width: '100%',
          margin: '0 auto',
          padding: '1.35rem 1.5rem 1.6rem',
          border: '1.5px solid rgba(0, 240, 255, 0.55)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.65rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            {EQUIPMENT_ICONS[item.id]}
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#00F0FF', letterSpacing: '0.06em' }}>
                HEIST-PREP · {item.name.toUpperCase()}
              </div>
              <div style={{ fontSize: '0.86rem', color: '#CBD5E1' }}>
                Ziel: <strong style={{ color: '#FFFFFF' }}>{item.prepPassThreshold}/{item.prepQuestionCount}</strong> richtig · 0 Min Kosten
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePrep(null)}
            className="vice-btn-ghost"
            style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
          >
            <ArrowLeft size={14} />
            Zurück zum Loadout
          </button>
        </div>

        {/* Progress dots */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          {activePrep.questions.map((q, idx) => {
            const isPast = idx < activePrep.qIndex || (idx === activePrep.qIndex && activePrep.lastCorrect !== null);
            const isCurrent = idx === activePrep.qIndex && !activePrep.isFinished;
            return (
              <div
                key={q.id}
                style={{
                  flex: 1,
                  height: 8,
                  borderRadius: '999px',
                  backgroundColor: isCurrent
                    ? '#00F0FF'
                    : isPast
                      ? 'rgba(0, 230, 118, 0.5)'
                      : 'rgba(148, 163, 184, 0.22)',
                }}
              />
            );
          })}
          <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#CBD5E1' }}>
            {activePrep.correctCount}/{activePrep.questions.length} richtig
          </span>
        </div>

        {activePrep.isFinished ? (
          <div
            style={{
              padding: '1.25rem',
              borderRadius: '14px',
              backgroundColor: 'rgba(255, 184, 0, 0.1)',
              border: '1px solid rgba(255, 184, 0, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '0.75rem',
            }}
          >
            <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFB800' }}>
              Knapp daneben ({activePrep.correctCount}/{activePrep.questions.length})
            </div>
            <div style={{ fontSize: '0.9rem', color: '#E2E8F0', maxWidth: 460 }}>
              Für <strong>{item.name}</strong> brauchst du{' '}
              <strong>{item.prepPassThreshold}/{item.prepQuestionCount}</strong> richtige Antworten. Du kannst es sofort mit neuen Aufgaben nochmal versuchen — ohne Minutenverlust!
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setActivePrep(null)}
                className="vice-btn-ghost"
                style={{ padding: '0.6rem 1rem', fontSize: '0.86rem' }}
              >
                Zurück zum Loadout
              </button>
              <button
                type="button"
                onClick={() => startPrep(item.id)}
                className="vice-btn-primary"
                style={{
                  padding: '0.65rem 1.2rem',
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <RotateCcw size={15} />
                Nochmal versuchen
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(1.2rem, 2.4vw, 1.5rem)',
                fontWeight: 900,
                color: '#FFFFFF',
                textAlign: 'center',
                lineHeight: 1.35,
              }}
            >
              {currentQ.prompt}
            </h2>

            <ViceMissionScene
              question={currentQ}
              stepId={currentQ.stepId}
              tier={2}
              isSolved={activePrep.lastCorrect !== null}
              isCorrect={Boolean(activePrep.lastCorrect)}
            />

            {currentQ.inputMode === 'choice' && currentQ.options ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.65rem' }}>
                {currentQ.options.map((opt, idx) => {
                  const isCorrectOpt = activePrep.lastCorrect === true && opt === currentQ.correctAnswer;
                  const isWrongSelected =
                    activePrep.lastCorrect === false && activePrep.lastAnswer === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={activePrep.lastCorrect !== null}
                      onClick={() => submitPrepAnswer(opt)}
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '12px',
                        backgroundColor: isCorrectOpt
                          ? 'rgba(0, 230, 118, 0.2)'
                          : isWrongSelected
                            ? 'rgba(255, 184, 0, 0.16)'
                            : 'rgba(18, 22, 48, 0.92)',
                        border: isCorrectOpt
                          ? '2px solid #00E676'
                          : isWrongSelected
                            ? '2px solid #FFB800'
                            : '1.5px solid rgba(148, 163, 184, 0.3)',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '1rem',
                        cursor: activePrep.lastCorrect !== null ? 'default' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          color: '#94A3B8',
                          backgroundColor: 'rgba(148, 163, 184, 0.16)',
                          padding: '0.15rem 0.45rem',
                          borderRadius: '6px',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span style={{ flex: 1, textAlign: 'center' }}>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitPrepAnswer(prepInput);
                }}
                style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="decimal"
                  disabled={activePrep.lastCorrect !== null}
                  value={prepInput}
                  onChange={(e) => setPrepInput(e.target.value)}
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
                {activePrep.lastCorrect === null && (
                  <button
                    type="submit"
                    disabled={!prepInput.trim()}
                    className="vice-btn-cyan"
                    style={{ padding: '0.75rem 1.25rem' }}
                  >
                    Prüfen
                  </button>
                )}
              </form>
            )}

            {activePrep.lastCorrect !== null && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  backgroundColor: activePrep.lastCorrect
                    ? 'rgba(0, 230, 118, 0.14)'
                    : 'rgba(255, 184, 0, 0.14)',
                  border: activePrep.lastCorrect
                    ? '1px solid rgba(0, 230, 118, 0.5)'
                    : '1px solid rgba(255, 184, 0, 0.5)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ fontSize: '0.88rem', color: '#F8FAFC', flex: '1 1 260px' }}>
                  {activePrep.lastCorrect ? (
                    <strong style={{ color: '#00E676' }}>Sitzt! </strong>
                  ) : (
                    <>
                      <strong style={{ color: '#FFB800' }}>
                        Noch nicht ganz.{' '}
                      </strong>
                      <span>{currentQ.hint || missionMeta.proTip}</span>
                    </>
                  )}
                </div>
                <button
                  ref={nextBtnRef}
                  type="button"
                  onClick={advancePrep}
                  className="vice-btn-primary"
                  style={{
                    padding: '0.55rem 1.1rem',
                    fontSize: '0.86rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  {activePrep.qIndex + 1 >= activePrep.questions.length ? 'Abschließen' : 'Weiter'}
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    );
  }

  // =========================================================================
  // MAIN LOADOUT SCREEN (Wager + Earnable Equipment)
  // =========================================================================
  const earnedNames = BOSS_EQUIPMENT_CATALOG.filter((item) => earnedEquipment.includes(item.id))
    .map((item) => item.name)
    .join(', ');

  return (
    <section
      data-testid="boss-loadout-screen"
      className="vice-hero-card"
      style={{
        maxWidth: 820,
        width: '100%',
        margin: '0 auto',
        overflow: 'hidden',
        border: '1.5px solid rgba(255, 46, 147, 0.72)',
      }}
    >
      {/* Boss Banner */}
      <div
        className="vice-art-banner"
        style={{
          height: 150,
          borderRadius: '18px 18px 0 0',
          border: 'none',
          borderBottom: '1px solid rgba(255, 46, 147, 0.45)',
        }}
      >
        <img src={district.imagePath} alt={district.name} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(25,6,22,0.3) 0%, rgba(18,10,34,0.86) 68%, rgba(14,16,38,0.98) 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '1rem 1.4rem',
            gap: '0.25rem',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.08em', color: '#FF7AC6' }}>
            HIGH RISK · HIGH REWARD · {BOSS_RUN_LENGTH} MIX-AUFGABEN · EROBERUNG AB {BOSS_PASS_THRESHOLD}/{BOSS_RUN_LENGTH}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 900, color: '#FFFFFF' }}>
            {district.bossName}
          </h1>
          <div style={{ fontSize: '0.88rem', color: '#E2E8F0' }}>{district.bossStoryIntro}</div>
        </div>
      </div>

      <div style={{ padding: '1.35rem 1.5rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {unlockedBanner && (
          <div
            data-testid="prep-unlocked-banner"
            style={{
              padding: '0.7rem 1rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(0, 230, 118, 0.14)',
              border: '1px solid rgba(0, 230, 118, 0.55)',
              color: '#BBF7D0',
              fontSize: '0.88rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <CheckCircle2 size={17} color="#00E676" />
            {unlockedBanner}
          </div>
        )}

        {/* Step 1: Wager */}
        <div
          className="vice-card"
          style={{
            padding: '1.1rem 1.2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
            border: '1px solid rgba(255, 184, 0, 0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 900, color: '#FFB800', letterSpacing: '0.06em' }}>
                SCHRITT 1 · PFLICHT-EINSATZ (10%–50% DER BEZIRKS-ZEIT)
              </div>
              <div style={{ fontSize: '0.86rem', color: '#CBD5E1', marginTop: '0.15rem' }}>
                Im Bezirk erspielt: <strong style={{ color: '#FFFFFF' }}>{bounds.districtEarnedMinutes} Min</strong> ·{' '}
                Tresor verfügbar: <strong style={{ color: '#FFB800' }}>{bounds.availableVaultMinutes} Min</strong>
              </div>
            </div>

            <div
              className="vice-vault-pill"
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <Vault size={18} color="#FFB800" />
              <span style={{ fontSize: '1.15rem', fontWeight: 900, color: '#FFB800' }}>
                {effectiveWager} MIN
              </span>
            </div>
          </div>

          {bounds.maxWager === 0 ? (
            <div style={{ fontSize: '0.86rem', color: '#FDE68A' }}>
              Du hast aktuell keine verfügbaren Tresor-Minuten für einen Einsatz. Der Boss startet ausnahmsweise mit <strong>0 Min</strong> Einsatz.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <input
                  type="range"
                  data-testid="boss-wager-slider"
                  min={bounds.minWager}
                  max={bounds.maxWager}
                  step={1}
                  value={effectiveWager}
                  disabled={bounds.maxWager <= bounds.minWager}
                  onChange={(e) => setWagerMinutes(Number(e.target.value))}
                  aria-label="Boss-Einsatz in Minuten"
                  style={{ flex: '1 1 200px', accentColor: '#FF2E93', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    onClick={() => setWagerMinutes(bounds.minWager)}
                    className="vice-btn-ghost"
                    style={{ padding: '0.35rem 0.65rem', fontSize: '0.76rem' }}
                  >
                    Min ({bounds.minWager})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWagerMinutes(quarterWager)}
                    className="vice-btn-ghost"
                    style={{ padding: '0.35rem 0.65rem', fontSize: '0.76rem' }}
                  >
                    25% ({quarterWager})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWagerMinutes(bounds.maxWager)}
                    className="vice-btn-ghost"
                    style={{ padding: '0.35rem 0.65rem', fontSize: '0.76rem' }}
                  >
                    Max 50% ({bounds.maxWager})
                  </button>
                </div>
              </div>

              {/* Payout preview */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '0.55rem',
                }}
              >
                <div
                  style={{
                    padding: '0.65rem 0.8rem',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FCA5A5' }}>0/{BOSS_RUN_LENGTH} richtig</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#F87171' }}>
                    -{effectiveWager} Min
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#CBD5E1' }}>Alles verloren</div>
                </div>

                <div
                  style={{
                    padding: '0.65rem 0.8rem',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(148, 163, 184, 0.1)',
                    border: '1px solid rgba(148, 163, 184, 0.35)',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#CBD5E1' }}>3/{BOSS_RUN_LENGTH} richtig</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#FFFFFF' }}>
                    ±0 Min
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#CBD5E1' }}>Einsatz zurück</div>
                </div>

                <div
                  style={{
                    padding: '0.65rem 0.8rem',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(0, 230, 118, 0.12)',
                    border: '1px solid rgba(0, 230, 118, 0.42)',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#86EFAC' }}>{BOSS_RUN_LENGTH}/{BOSS_RUN_LENGTH} richtig</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#00E676' }}>
                    +{effectiveWager} Min
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#CBD5E1' }}>Verdoppelt! ({effectiveWager * 2} zurück)</div>
                </div>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                Bei Verlust kannst du in der Safe-Cracker-Nachbesprechung bis zu{' '}
                <strong style={{ color: '#00F0FF' }}>50% der verlorenen Zeit</strong> zurückholen
                {maxRecoveryAtFullLoss > 0 ? ` (bei Totalverlust max. +${maxRecoveryAtFullLoss} Min).` : '.'}
              </div>
            </>
          )}
        </div>

        {/* Step 2: Earnable One-Time Equipment via Heist-Prep */}
        <div
          className="vice-card"
          style={{
            padding: '1.1rem 1.2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.8rem',
            border: '1px solid rgba(0, 240, 255, 0.28)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 900, color: '#00F0FF', letterSpacing: '0.06em' }}>
              SCHRITT 2 · HEIST-PREP: EINMAL-EQUIPMENT ERARBEITEN
            </div>
            <div style={{ fontSize: '0.82rem', color: '#94A3B8', marginTop: '0.15rem' }}>
              Erarbeite dir Einmal-Items über kurze Bezirks-Aufgaben (0 Min Kosten, unbegrenzt wiederholbar). Gilt für genau diesen Boss-Run.
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
              gap: '0.7rem',
            }}
          >
            {BOSS_EQUIPMENT_CATALOG.map((item) => {
              const isEarned = earnedEquipment.includes(item.id);
              return (
                <div
                  key={item.id}
                  data-testid={`equipment-card-${item.id}`}
                  style={{
                    padding: '0.9rem',
                    borderRadius: '14px',
                    backgroundColor: isEarned
                      ? 'rgba(0, 230, 118, 0.12)'
                      : 'rgba(10, 12, 28, 0.8)',
                    border: isEarned
                      ? '1.5px solid #00E676'
                      : '1px solid rgba(148, 163, 184, 0.24)',
                    color: '#F8FAFC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.4rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      {EQUIPMENT_ICONS[item.id]}
                      {isEarned && <Check size={15} color="#00E676" />}
                    </span>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 900,
                        color: isEarned ? '#00E676' : '#00F0FF',
                        backgroundColor: isEarned
                          ? 'rgba(0, 230, 118, 0.18)'
                          : 'rgba(0, 240, 255, 0.14)',
                        padding: '0.12rem 0.5rem',
                        borderRadius: '999px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isEarned ? 'BEREIT ✓' : `${item.prepPassThreshold}/${item.prepQuestionCount} Aufgaben`}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.94rem', fontWeight: 900 }}>{item.name}</div>
                  <div style={{ fontSize: '0.78rem', color: '#CBD5E1', lineHeight: 1.35, flex: 1 }}>
                    {item.description}
                  </div>
                  {!isEarned ? (
                    <button
                      type="button"
                      data-testid={`start-prep-${item.id}`}
                      onClick={() => startPrep(item.id)}
                      className="vice-btn-cyan"
                      style={{
                        marginTop: '0.2rem',
                        padding: '0.48rem 0.85rem',
                        fontSize: '0.82rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Play size={13} />
                      Prep starten
                    </button>
                  ) : (
                    <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#86EFAC', textAlign: 'center', paddingTop: '0.2rem' }}>
                      Bereit für diesen Boss
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Summary */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.9rem',
            paddingTop: '0.2rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <div style={{ fontSize: '0.88rem', color: '#FFFFFF', fontWeight: 800 }}>
              Sofort-Abzug beim Start:{' '}
              <span style={{ color: '#FFB800' }}>{effectiveWager} Min Einsatz</span> · Equipment:{' '}
              <span style={{ color: '#00F0FF' }}>{earnedNames || 'Keins'}</span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', color: '#FDE68A' }}>
              <AlertTriangle size={13} color="#FFB800" />
              Einsatz & erarbeitetes Equipment gelten nur für diesen Boss und verfallen bei Abbruch.
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onCancel}
              className="vice-btn-ghost"
              style={{
                padding: '0.7rem 1.1rem',
                fontSize: '0.88rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <ArrowLeft size={15} />
              Zurück zur Karte
            </button>
            <button
              type="button"
              data-testid="confirm-boss-launch-btn"
              onClick={() => onLaunchBoss(effectiveWager)}
              className="vice-btn-primary"
              style={{
                padding: '0.78rem 1.4rem',
                fontSize: '0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <ShieldAlert size={17} />
              BOSS-HEIST STARTEN
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
