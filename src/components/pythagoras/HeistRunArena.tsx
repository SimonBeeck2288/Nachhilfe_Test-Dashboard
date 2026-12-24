import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flame,
  Lightbulb,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Trophy,
  Vault,
} from 'lucide-react';
import { isMicroAnswerCorrect } from '../../microsteps/engine';
import type { MicroQuestion } from '../../microsteps/types';
import { getDistrictById, getDistrictForStep, getViceMissionMeta } from '../../pythagoras/viceCityData';
import {
  applyWeeklyCurve,
  BOSS_PASS_THRESHOLD,
  clampQuestionSeconds,
  distributeRecoveryShares,
  getNextPendingBossDistrictId,
  getNextRecommendedAction,
  getWeeklyEarnedMinutes,
  isDistrictBossUnlocked,
  MISSION_PASS_THRESHOLD,
} from '../../pythagoras/viceCityEngine';
import { getMissionTitle, TIER_LABELS } from '../../pythagoras/viceCityTiers';
import {
  buildStagnationTeacherPrompt,
  GEMINI_APP_URL,
} from '../../pythagoras/viceCityPromptBuilder';
import type {
  BossEquipmentId,
  BossRunOutcome,
  MissionRunOutcome,
  MissionTier,
  RunQuestionOutcome,
  ViceDistrictId,
} from '../../pythagoras/viceCityTypes';
import { MiniPythagorasCalculator } from '../microsteps/MiniPythagorasCalculator';
import { ViceMissionScene } from './ViceMissionScene';
import { BreakdownMinigame } from './BreakdownMinigame';
import { KiCoachChatModal } from './KiCoachChatModal';

export interface HeistRunProps {
  mode: 'mission' | 'boss';
  stepId?: string;
  districtId: ViceDistrictId;
  tier: MissionTier;
  studentName: string;
  questions: MicroQuestion[];
  calmFx: boolean;
  onCompleteMission: (
    stepId: string,
    correctCount: number,
    totalCount: number,
    maxCombo: number,
    totalActiveSeconds: number,
    missedQuestions?: Array<{ prompt: string; userAnswer: string; correctAnswer: string }>
  ) => MissionRunOutcome;
  onCompleteBoss: (
    districtId: ViceDistrictId,
    correctCount: number,
    totalCount: number,
    totalActiveSeconds: number
  ) => BossRunOutcome;
  onBreakdownCracked: (stepId: string) => number;
  onBackToBoard: () => void;
  onRetry: () => void;
  onContinueNext: () => void;
  onStartBoss?: (districtId: ViceDistrictId) => void;
  wagerMinutes?: number;
  purchasedEquipment?: BossEquipmentId[];
  onBossRecoveryCracked?: (districtId: ViceDistrictId, minutes: number) => number;
}

const RESPECTFUL_CORRECT_LINES = ['Sitzt.', 'Sauber.', 'Treffer.', 'Läuft.', 'Exakt.'];

export const HeistRunArena: React.FC<HeistRunProps> = ({
  mode,
  stepId,
  districtId,
  tier,
  studentName,
  questions,
  calmFx,
  onCompleteMission,
  onCompleteBoss,
  onBreakdownCracked,
  onBackToBoard,
  onRetry,
  onContinueNext,
  onStartBoss,
  wagerMinutes = 0,
  purchasedEquipment = [],
  onBossRecoveryCracked,
}) => {
  const district = getDistrictById(districtId);
  const currentStepId = useMemo(
    () => stepId ?? questions[0]?.stepId ?? district.stepIds[0] ?? 'py-01',
    [stepId, questions, district]
  );

  const [qIndex, setQIndex] = useState(0);
  const [inputVal, setInputVal] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [questionStartMs, setQuestionStartMs] = useState(() => Date.now());
  const [promptCopied, setPromptCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [isCoachChatOpen, setIsCoachChatOpen] = useState(false);

  const [lastOutcome, setLastOutcome] = useState<RunQuestionOutcome | null>(null);
  const [history, setHistory] = useState<RunQuestionOutcome[]>([]);

  const [missionResult, setMissionResult] = useState<MissionRunOutcome | null>(null);
  const [bossResult, setBossResult] = useState<BossRunOutcome | null>(null);

  // One-time Boss equipment state
  const [calcCharges, setCalcCharges] = useState<number>(() =>
    purchasedEquipment.includes('one_time_calculator') ? 1 : 0
  );
  const [calcActiveForIdx, setCalcActiveForIdx] = useState<number | null>(null);
  const [hintCharges, setHintCharges] = useState<number>(() =>
    purchasedEquipment.includes('crew_hint') ? 1 : 0
  );
  const [hintActiveForIdx, setHintActiveForIdx] = useState<number | null>(null);
  const [shieldCharges, setShieldCharges] = useState<number>(() =>
    purchasedEquipment.includes('error_shield') ? 1 : 0
  );
  const [shieldMessage, setShieldMessage] = useState<string | null>(null);
  const [showAbortConfirm, setShowAbortConfirm] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);

  const currentQuestion = questions[qIndex] ?? questions[0];
  const activeStepId = currentQuestion?.stepId ?? currentStepId;
  const missionMeta = getViceMissionMeta(activeStepId);

  // Focus management per question & feedback state
  useEffect(() => {
    if (missionResult || bossResult) return;
    if (lastOutcome) {
      nextBtnRef.current?.focus();
    } else if (currentQuestion?.inputMode === 'number') {
      inputRef.current?.focus();
    }
  }, [qIndex, lastOutcome, currentQuestion, missionResult, bossResult]);

  const submitAnswer = (rawAnswer: string) => {
    if (lastOutcome || !currentQuestion) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;

    const elapsedRaw = Math.round((Date.now() - questionStartMs) / 1000);
    const elapsedSeconds = clampQuestionSeconds(elapsedRaw);
    const isCorrect = isMicroAnswerCorrect(currentQuestion, trimmed);

    // One-time Error Shield absorbs the first wrong answer without counting it as a mistake
    if (!isCorrect && mode === 'boss' && shieldCharges > 0) {
      setShieldCharges(0);
      setShieldMessage(
        'Fehler-Schild ausgelöst! Dieser Versuch zählt nicht — probier es direkt nochmal!'
      );
      setInputVal('');
      setSelectedChoice(null);
      inputRef.current?.focus();
      return;
    }

    setShieldMessage(null);
    const nextCombo = isCorrect ? combo + 1 : 0;
    const nextMaxCombo = Math.max(maxCombo, nextCombo);
    setCombo(nextCombo);
    setMaxCombo(nextMaxCombo);

    const outcome: RunQuestionOutcome = {
      question: currentQuestion,
      userAnswer: trimmed,
      isCorrect,
      elapsedSeconds,
      proTip: currentQuestion.hint || missionMeta.proTip,
    };

    setLastOutcome(outcome);
    setHistory((prev) => [...prev, outcome]);
  };

  const handleAdvance = () => {
    if (!lastOutcome) return;
    const nextIdx = qIndex + 1;
    if (nextIdx >= questions.length) {
      const correctCount = history.filter((h) => h.isCorrect).length;
      const totalActiveSeconds = history.reduce((sum, h) => sum + h.elapsedSeconds, 0);
      if (mode === 'mission') {
        const missedForLog = history
          .filter((h) => !h.isCorrect)
          .map((h) => ({
            prompt: h.question.prompt,
            userAnswer: h.userAnswer,
            correctAnswer: h.question.correctAnswer,
          }));
        const res = onCompleteMission(
          currentStepId,
          correctCount,
          questions.length,
          maxCombo,
          totalActiveSeconds,
          missedForLog
        );
        setMissionResult(res);
      } else {
        const res = onCompleteBoss(districtId, correctCount, questions.length, totalActiveSeconds);
        setBossResult(res);
      }
      return;
    }

    setQIndex(nextIdx);
    setInputVal('');
    setSelectedChoice(null);
    setLastOutcome(null);
    setShieldMessage(null);
    setQuestionStartMs(Date.now());
  };

  // Keyboard shortcuts for choices (1-4) and Enter on feedback
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (missionResult || bossResult) {
        return;
      }

      if (lastOutcome) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleAdvance();
        }
        return;
      }

      if (currentQuestion?.inputMode === 'choice' && currentQuestion.options) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentQuestion.options.length) {
          e.preventDefault();
          const opt = currentQuestion.options[idx];
          setSelectedChoice(opt);
          submitAnswer(opt);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // =========================================================================
  // RESULT SCREEN (with Safe-Cracker Breakdown Minigame & Gemini KI-Coach)
  // =========================================================================
  if (missionResult || bossResult) {
    const passed = missionResult ? missionResult.passed : Boolean(bossResult?.passed);
    const totalLoot = missionResult
      ? missionResult.totalLootMinutes
      : bossResult?.earnedMinutes ?? 0;
    const correctCount = history.filter((h) => h.isCorrect).length;
    const missed = history.filter((h) => !h.isCorrect);
    const updatedVault = missionResult
      ? missionResult.updatedState.vaultMinutes
      : bossResult?.updatedState.vaultMinutes ?? 0;
    const isStagnating = Boolean(missionResult?.isStagnating);

    const pendingBossDistrictId: ViceDistrictId | null =
      mode === 'mission' && passed && missionResult
        ? isDistrictBossUnlocked(missionResult.updatedState, districtId) &&
          !missionResult.updatedState.clearedBosses[districtId]
          ? districtId
          : getNextPendingBossDistrictId(missionResult.updatedState)
        : null;
    const pendingBossDistrict = pendingBossDistrictId
      ? getDistrictById(pendingBossDistrictId)
      : null;
    const pendingBossRewardPreview =
      pendingBossDistrict && missionResult
        ? applyWeeklyCurve(
            pendingBossDistrict.bossBaseMinutes,
            getWeeklyEarnedMinutes(missionResult.updatedState)
          )
        : 0;

    const activeMeta = getViceMissionMeta(currentStepId);
    const storyBeat =
      mode === 'boss'
        ? passed
          ? district.bossStoryOutro
          : district.bossStoryIntro
        : passed
          ? `${activeMeta.speaker}: ${activeMeta.storyOutro}`
          : `${activeMeta.speaker}: ${activeMeta.storyIntro}`;

    const teacherPrompt = buildStagnationTeacherPrompt({
      studentName,
      missionCodename: mode === 'boss' ? district.bossName : activeMeta.codename,
      stepTitle: getMissionTitle(currentStepId),
      tier: missionResult?.tier ?? tier,
      consecutiveFails: missionResult?.consecutiveFails ?? 0,
      missedQuestions: missed.map((m) => ({
        prompt: m.question.prompt,
        userAnswer: m.userAnswer,
        correctAnswer: m.question.correctAnswer,
      })),
    });

    const handleLaunchGeminiCoach = async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(teacherPrompt);
        }
      } catch {
        // Fallback: open preview so user can copy manually
        setShowPromptPreview(true);
      }
      setPromptCopied(true);
      window.open(GEMINI_APP_URL, '_blank', 'noopener,noreferrer');
    };

    return (
      <section
        data-testid="heist-run-result"
        className={passed ? 'vice-mission-passed-banner' : 'vice-card'}
        style={{
          padding: '1.5rem 1.75rem',
          borderRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
          border: passed ? undefined : '1.5px solid rgba(255, 184, 0, 0.5)',
        }}
      >
        <div className="vice-art-banner" style={{ height: 112 }}>
          <img src={district.imagePath} alt={district.name} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, rgba(8,9,20,0.92) 0%, rgba(8,9,20,0.58) 55%, rgba(8,9,20,0.92) 100%)',
              display: 'flex',
              alignItems: 'center',
              padding: '0.85rem 1.15rem',
            }}
          >
            <div style={{ color: '#F8FAFC', fontSize: '0.96rem', fontWeight: 700, lineHeight: 1.4 }}>
              {storyBeat}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 900,
                letterSpacing: '0.08em',
                color: passed ? '#00E676' : '#FFB800',
              }}
            >
              {mode === 'boss'
                ? passed
                  ? 'DISTRICT CONQUERED!'
                  : 'BOSS-VERSUCH ABGESCHLOSSEN'
                : passed
                  ? 'MISSION PASSED!'
                  : 'KNAPP DANEBEN — EINSATZ ZÄHLT!'}
            </div>
            <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.65rem', fontWeight: 900, color: '#FFFFFF' }}>
              {mode === 'boss' ? district.bossName : activeMeta.codename}
            </h2>
            <p style={{ margin: '0.25rem 0 0', color: '#CBD5E1', fontSize: '0.95rem' }}>
              Ergebnis: <strong style={{ color: '#FFFFFF' }}>{correctCount} / {questions.length}</strong> richtig
              {missionResult?.isCleanSweep ? ' · Clean Sweep!' : ''}
              {!passed && ` (Für Clear brauchst du ${mode === 'boss' ? BOSS_PASS_THRESHOLD : MISSION_PASS_THRESHOLD}/${questions.length})`}
            </p>
            {missionResult && (
              <div style={{ marginTop: '0.35rem', fontSize: '0.82rem', fontWeight: 700, color: missionResult.passed ? '#00F0FF' : '#FDE68A' }}>
                {missionResult.passed
                  ? missionResult.nextTier > missionResult.tier
                    ? `Schwierigkeit steigt: Nächstes Mal ${TIER_LABELS[missionResult.nextTier]}`
                    : `Max-Stufe erreicht (${TIER_LABELS[missionResult.nextTier]})`
                  : missionResult.nextTier < missionResult.tier
                    ? `Automatisch sanfter: Nächster Versuch startet auf ${TIER_LABELS[missionResult.nextTier]}`
                    : `Wir bleiben entspannt auf ${TIER_LABELS[missionResult.nextTier]}`}
              </div>
            )}
          </div>

          <div
            className="vice-vault-pill"
            style={{
              padding: '0.9rem 1.25rem',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              borderColor:
                mode === 'boss' && bossResult
                  ? bossResult.netMinutesDelta > 0
                    ? 'rgba(0, 230, 118, 0.65)'
                    : bossResult.netMinutesDelta < 0
                      ? 'rgba(239, 68, 68, 0.65)'
                      : 'rgba(148, 163, 184, 0.5)'
                  : undefined,
            }}
          >
            <Vault
              size={28}
              color={
                mode === 'boss' && bossResult
                  ? bossResult.netMinutesDelta > 0
                    ? '#00E676'
                    : bossResult.netMinutesDelta < 0
                      ? '#F87171'
                      : '#CBD5E1'
                  : '#FFB800'
              }
            />
            <div>
              {mode === 'boss' && bossResult ? (
                <>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FDE68A' }}>
                    {bossResult.netMinutesDelta > 0
                      ? 'GEWINN'
                      : bossResult.netMinutesDelta === 0
                        ? 'EINSATZ ZURÜCK'
                        : 'VERLUST'}
                  </div>
                  <div
                    data-testid="boss-net-delta"
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 900,
                      color:
                        bossResult.netMinutesDelta > 0
                          ? '#00E676'
                          : bossResult.netMinutesDelta < 0
                            ? '#F87171'
                            : '#FFFFFF',
                      lineHeight: 1.1,
                    }}
                  >
                    {bossResult.netMinutesDelta > 0
                      ? `+${bossResult.netMinutesDelta} MIN`
                      : bossResult.netMinutesDelta === 0
                        ? '±0 MIN'
                        : `${bossResult.netMinutesDelta} MIN`}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#E2E8F0' }}>
                    Rückzahlung: <strong>{bossResult.returnedMinutes} Min</strong> (Einsatz: {bossResult.wagerMinutes} Min)
                  </div>
                  {bossResult.maxRecoverableMinutes > 0 && (
                    <div style={{ fontSize: '0.72rem', color: '#00F0FF', fontWeight: 700 }}>
                      Bis zu +{bossResult.maxRecoverableMinutes} Min unten zurückholbar (max. 50%)
                    </div>
                  )}
                  <div style={{ fontSize: '0.74rem', color: '#FDE68A' }}>
                    Tresor gesamt: <strong>{updatedVault} Min</strong>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FDE68A' }}>
                    {passed ? 'GTA 6 LOOT' : 'EINSATZ-LOOT'}
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#FFB800', lineHeight: 1.1 }}>
                    +{totalLoot} MIN
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#FDE68A' }}>
                    Tresor gesamt: <strong>{updatedVault} Min</strong>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Unlocked District Boss Banner */}
        {pendingBossDistrict && (
          <div
            data-testid="boss-unlocked-banner"
            style={{
              padding: '1rem 1.2rem',
              borderRadius: '16px',
              background:
                'linear-gradient(135deg, rgba(255, 46, 147, 0.22) 0%, rgba(255, 184, 0, 0.16) 100%)',
              border: '1.5px solid rgba(255, 46, 147, 0.72)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: '1 1 280px' }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255, 46, 147, 0.24)',
                  border: '1px solid rgba(255, 46, 147, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <ShieldAlert size={22} color="#FF2E93" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 900, color: '#FF7AC6', letterSpacing: '0.06em' }}>
                    BEZIRKS-BOSS FREIGESCHALTET!
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: '#FFB800',
                      backgroundColor: 'rgba(255, 184, 0, 0.18)',
                      padding: '0.1rem 0.5rem',
                      borderRadius: '999px',
                    }}
                  >
                    +{pendingBossRewardPreview} MIN GTA 6
                  </span>
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#FFFFFF', marginTop: '0.12rem' }}>
                  {pendingBossDistrict.bossName}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#E2E8F0' }}>
                  {pendingBossDistrict.bossSubtitle}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stagnation KI-Coach Banner (prominent on >= 2 consecutive fails, compact otherwise if missed > 0) */}
        {(isStagnating || missed.length > 0) && (
          <div
            data-testid="ki-coach-panel"
            style={{
              padding: isStagnating ? '1rem 1.15rem' : '0.75rem 1rem',
              borderRadius: '14px',
              background: isStagnating
                ? 'linear-gradient(135deg, rgba(129, 140, 248, 0.22), rgba(0, 240, 255, 0.14))'
                : 'rgba(15, 23, 42, 0.78)',
              border: isStagnating
                ? '1.5px solid #818CF8'
                : '1px solid rgba(148, 163, 184, 0.24)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: '1 1 280px' }}>
                <Bot size={22} color="#818CF8" />
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 900, color: '#C7D2FE', letterSpacing: '0.04em' }}>
                    {isStagnating
                      ? 'STAGNATION ERKANNT — HOL DIR DEN KI-COACH!'
                      : 'ZUSÄTZLICHE HILFE: GEDULDIGER KI-COACH'}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#CBD5E1' }}>
                    Chatte direkt hier im Spiel Schritt für Schritt mit Rico (Gemini API) oder kopiere den Prompt für die Gemini-App.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="open-ingame-coach-btn"
                  onClick={() => setIsCoachChatOpen(true)}
                  className={isStagnating ? 'vice-btn-primary' : 'vice-btn-cyan'}
                  style={{
                    padding: '0.6rem 1rem',
                    fontSize: '0.84rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Bot size={15} />
                  In-Game KI-Coach starten
                </button>
                <button
                  type="button"
                  data-testid="launch-gemini-coach-btn"
                  onClick={handleLaunchGeminiCoach}
                  className="vice-btn-ghost"
                  style={{
                    padding: '0.58rem 0.9rem',
                    fontSize: '0.82rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {promptCopied ? <Check size={14} color="#00E676" /> : <Copy size={14} />}
                  {promptCopied ? 'Kopiert!' : 'Gemini App'}
                  <ExternalLink size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowPromptPreview((v) => !v)}
                  className="vice-btn-ghost"
                  style={{ padding: '0.55rem 0.75rem', fontSize: '0.78rem' }}
                >
                  {showPromptPreview ? 'Prompt ausblenden' : 'Prompt'}
                </button>
              </div>
            </div>

            {showPromptPreview && (
              <textarea
                readOnly
                value={teacherPrompt}
                rows={7}
                style={{
                  width: '100%',
                  padding: '0.65rem',
                  borderRadius: '10px',
                  backgroundColor: '#060814',
                  color: '#CBD5E1',
                  border: '1px solid rgba(129, 140, 248, 0.35)',
                  fontSize: '0.78rem',
                  fontFamily: 'monospace',
                  resize: 'vertical',
                }}
              />
            )}
          </div>
        )}

        {/* Interactive Post-Run Safe-Cracker Breakdown Minigame */}
        {missed.length > 0 && (() => {
          const isBossLossRecovery =
            mode === 'boss' && Boolean(bossResult && bossResult.maxRecoverableMinutes > 0);
          const recoveryShares = isBossLossRecovery
            ? distributeRecoveryShares(bossResult?.maxRecoverableMinutes ?? 0, missed.length)
            : undefined;
          return (
            <BreakdownMinigame
              missedItems={missed}
              recoveryShares={recoveryShares}
              recoveryCapMinutes={
                isBossLossRecovery ? bossResult?.maxRecoverableMinutes : undefined
              }
              onTaskCracked={(sId, idx) => {
                if (isBossLossRecovery && recoveryShares) {
                  const share = recoveryShares[idx] ?? 0;
                  return onBossRecoveryCracked ? onBossRecoveryCracked(districtId, share) : 0;
                }
                return onBreakdownCracked(sId);
              }}
              onAskKiCoach={() => setIsCoachChatOpen(true)}
            />
          );
        })()}

        <KiCoachChatModal
          isOpen={isCoachChatOpen}
          onClose={() => setIsCoachChatOpen(false)}
          missionLabel={`${mode === 'boss' ? district.bossName : activeMeta.codename} · ${TIER_LABELS[missionResult?.tier ?? tier]}`}
          systemPrompt={teacherPrompt}
        />

        {/* Actions */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onBackToBoard}
            className="vice-btn-ghost"
            style={{ padding: '0.7rem 1.15rem', fontSize: '0.9rem' }}
          >
            Zurück zur Karte
          </button>

          <button
            type="button"
            onClick={onRetry}
            className={passed ? 'vice-btn-ghost' : 'vice-btn-primary'}
            style={{
              padding: '0.7rem 1.25rem',
              fontSize: '0.92rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <RotateCcw size={16} />
            {mode === 'boss'
              ? 'Boss nochmal spielen'
              : passed
                ? `Nächstes Tier (${TIER_LABELS[missionResult?.nextTier ?? tier]})`
                : 'Nochmal versuchen'}
          </button>

          {passed && (
            pendingBossDistrictId && pendingBossDistrict ? (
              <button
                type="button"
                data-testid="start-unlocked-boss-btn"
                onClick={() => (onStartBoss ? onStartBoss(pendingBossDistrictId) : onContinueNext())}
                className="vice-btn-primary"
                style={{
                  padding: '0.75rem 1.35rem',
                  fontSize: '0.95rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                <ShieldAlert size={17} />
                Boss starten: {pendingBossDistrict.bossName}
              </button>
            ) : (
              (() => {
                const nextActionAfterBoss =
                  mode === 'boss' && bossResult
                    ? getNextRecommendedAction(bossResult.updatedState)
                    : null;
                const recapDistrictAfterBoss =
                  nextActionAfterBoss?.kind === 'recap'
                    ? getDistrictById(nextActionAfterBoss.districtId)
                    : null;
                return (
                  <button
                    type="button"
                    onClick={onContinueNext}
                    className="vice-btn-primary"
                    style={{
                      padding: '0.75rem 1.35rem',
                      fontSize: '0.95rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    {recapDistrictAfterBoss
                      ? `Weiter: Weißt du noch? (Bezirk ${recapDistrictAfterBoss.order})`
                      : 'Weiter zur nächsten Mission'}
                    <ArrowRight size={17} />
                  </button>
                );
              })()
            )
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // ACTIVE QUESTION ARENA (Clean Run — No Direct Help Mid-Run)
  // =========================================================================
  const headerAccent = mode === 'boss' ? '#FF2E93' : getDistrictForStep(currentStepId).accentColor;
  const correctCheer = RESPECTFUL_CORRECT_LINES[qIndex % RESPECTFUL_CORRECT_LINES.length];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Run Top Bar */}
      <div
        className="vice-card"
        style={{
          padding: '0.85rem 1.1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={() => {
              if (mode === 'boss' && (wagerMinutes > 0 || purchasedEquipment.length > 0)) {
                setShowAbortConfirm(true);
              } else {
                onBackToBoard();
              }
            }}
            className="vice-btn-ghost"
            style={{
              padding: '0.4rem 0.7rem',
              fontSize: '0.8rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <ArrowLeft size={14} />
            Abbrechen
          </button>

          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: headerAccent, letterSpacing: '0.05em' }}>
              {mode === 'boss'
                ? `BEZIRKS-BOSS · ${district.name.toUpperCase()}`
                : `${district.name.toUpperCase()} · ${TIER_LABELS[tier].toUpperCase()}`}
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 900, color: '#FFFFFF' }}>
              {mode === 'boss' ? district.bossName : missionMeta.codename}
            </div>
          </div>
        </div>

        {/* Segment Progress Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flex: '1 1 200px', maxWidth: 320 }}>
          {questions.map((q, idx) => {
            const past = history[idx];
            const isCurrent = idx === qIndex && !lastOutcome;
            return (
              <div
                key={`${q.id}-${idx}`}
                style={{
                  flex: 1,
                  height: 10,
                  borderRadius: '999px',
                  backgroundColor: past
                    ? past.isCorrect
                      ? '#00E676'
                      : '#FFB800'
                    : isCurrent
                      ? '#00F0FF'
                      : 'rgba(148, 163, 184, 0.22)',
                }}
              />
            );
          })}
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#CBD5E1', marginLeft: '0.25rem' }}>
            {qIndex + 1}/{questions.length}
          </span>
        </div>

        {/* Wager & Combo Badge (Clean Run — no mid-run help spoilers) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {mode === 'boss' && (
            <span
              data-testid="boss-wager-pill"
              style={{
                padding: '0.32rem 0.65rem',
                borderRadius: '999px',
                backgroundColor: 'rgba(255, 184, 0, 0.16)',
                border: '1px solid rgba(255, 184, 0, 0.5)',
                color: '#FFB800',
                fontSize: '0.78rem',
                fontWeight: 900,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <Vault size={13} color="#FFB800" />
              EINSATZ: {wagerMinutes} MIN
            </span>
          )}
          <span
            className={!calmFx && combo >= 2 ? 'vice-combo-badge' : undefined}
            style={{
              padding: '0.32rem 0.65rem',
              borderRadius: '999px',
              backgroundColor: combo >= 2 ? 'rgba(0, 240, 255, 0.16)' : 'rgba(30, 41, 59, 0.7)',
              border: combo >= 2 ? '1px solid #00F0FF' : '1px solid rgba(148, 163, 184, 0.25)',
              color: combo >= 2 ? '#00F0FF' : '#94A3B8',
              fontSize: '0.78rem',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            {combo >= 2 ? <Flame size={13} color="#00F0FF" /> : <Sparkles size={13} />}
            COMBO x{Math.max(1, combo)}
          </span>
        </div>
      </div>

      {/* Abort Confirmation Guard for Boss Runs */}
      {showAbortConfirm && mode === 'boss' && (
        <div
          data-testid="boss-abort-confirm"
          className="vice-card"
          style={{
            padding: '0.85rem 1.15rem',
            border: '1.5px solid rgba(239, 68, 68, 0.7)',
            backgroundColor: 'rgba(42, 12, 22, 0.92)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color: '#FECACA', fontSize: '0.88rem', fontWeight: 700 }}>
            <AlertTriangle size={18} color="#F87171" />
            <span>
              Achtung: Dein Einsatz ({wagerMinutes} Min)
              {purchasedEquipment.length > 0 ? ' und dein erarbeitetes Equipment' : ''} verfallen bei Abbruch unwiderruflich!
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setShowAbortConfirm(false)}
              className="vice-btn-cyan"
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}
            >
              Weiterkämpfen
            </button>
            <button
              type="button"
              onClick={onBackToBoard}
              className="vice-btn-ghost"
              style={{ padding: '0.45rem 0.9rem', fontSize: '0.82rem', color: '#FCA5A5', borderColor: 'rgba(239, 68, 68, 0.5)' }}
            >
              Trotzdem abbrechen
            </button>
          </div>
        </div>
      )}

      {/* Boss One-Time Equipment Belt */}
      {mode === 'boss' && purchasedEquipment.length > 0 && (
        <div
          data-testid="boss-equipment-belt"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.55rem',
          }}
        >
          {purchasedEquipment.includes('one_time_calculator') && (
            <button
              type="button"
              data-testid="use-equipment-calculator"
              disabled={
                calcCharges === 0 ||
                calcActiveForIdx === qIndex ||
                Boolean(lastOutcome) ||
                Boolean(currentQuestion.allowCalculator)
              }
              onClick={() => {
                setCalcCharges(0);
                setCalcActiveForIdx(qIndex);
              }}
              className={calcCharges > 0 && !currentQuestion.allowCalculator ? 'vice-btn-cyan' : 'vice-btn-ghost'}
              style={{
                padding: '0.42rem 0.85rem',
                fontSize: '0.8rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                opacity: calcCharges === 0 && calcActiveForIdx !== qIndex ? 0.55 : 1,
              }}
            >
              <Calculator size={14} />
              {currentQuestion.allowCalculator
                ? 'Rechner schon frei'
                : calcActiveForIdx === qIndex
                  ? 'Rechner aktiv'
                  : calcCharges > 0
                    ? 'Einmal-Rechner nutzen (1×)'
                    : 'Rechner verbraucht'}
            </button>
          )}

          {purchasedEquipment.includes('crew_hint') && (
            <button
              type="button"
              data-testid="use-equipment-hint"
              disabled={hintCharges === 0 || hintActiveForIdx === qIndex || Boolean(lastOutcome)}
              onClick={() => {
                setHintCharges(0);
                setHintActiveForIdx(qIndex);
              }}
              className={hintCharges > 0 ? 'vice-btn-ghost' : 'vice-btn-ghost'}
              style={{
                padding: '0.42rem 0.85rem',
                fontSize: '0.8rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                borderColor: hintCharges > 0 ? 'rgba(255, 184, 0, 0.55)' : undefined,
                color: hintCharges > 0 ? '#FDE68A' : undefined,
                opacity: hintCharges === 0 && hintActiveForIdx !== qIndex ? 0.55 : 1,
              }}
            >
              <Lightbulb size={14} color={hintCharges > 0 ? '#FFB800' : undefined} />
              {hintActiveForIdx === qIndex
                ? 'Crew-Tipp aktiv'
                : hintCharges > 0
                  ? 'Crew-Tipp aufdecken (1×)'
                  : 'Crew-Tipp verbraucht'}
            </button>
          )}

          {purchasedEquipment.includes('error_shield') && (
            <span
              data-testid="equipment-shield-status"
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: '999px',
                backgroundColor: shieldCharges > 0 ? 'rgba(0, 230, 118, 0.14)' : 'rgba(51, 65, 85, 0.45)',
                border: shieldCharges > 0 ? '1px solid rgba(0, 230, 118, 0.5)' : '1px solid rgba(148, 163, 184, 0.25)',
                color: shieldCharges > 0 ? '#00E676' : '#94A3B8',
                fontSize: '0.78rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <Shield size={14} />
              {shieldCharges > 0 ? 'Fehler-Schild bereit' : 'Fehler-Schild ausgelöst'}
            </span>
          )}
        </div>
      )}

      {/* Main Question Card */}
      <section
        className="vice-hero-card"
        style={{
          padding: '1.35rem 1.5rem 1.6rem',
          maxWidth: 740,
          width: '100%',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.05rem',
        }}
      >
        {/* Story Comms Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.55rem 0.85rem',
            borderRadius: '12px',
            backgroundColor: 'rgba(8, 10, 24, 0.85)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
          }}
        >
          <img
            src={district.imagePath}
            alt={district.name}
            style={{ width: 64, height: 40, borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
          />
          <div style={{ fontSize: '0.84rem', color: '#CBD5E1', lineHeight: 1.35 }}>
            <strong style={{ color: missionMeta.speaker === 'Rico' ? '#00F0FF' : '#FF7AC6' }}>
              {mode === 'boss' ? 'CREW' : missionMeta.speaker.toUpperCase()}:
            </strong>{' '}
            {mode === 'boss' ? district.bossStoryIntro : missionMeta.storyIntro}
          </div>
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: 'clamp(1.25rem, 2.5vw, 1.6rem)',
            fontWeight: 900,
            color: '#FFFFFF',
            textAlign: 'center',
            lineHeight: 1.35,
          }}
        >
          {currentQuestion.prompt}
        </h2>

        <ViceMissionScene
          question={currentQuestion}
          stepId={activeStepId}
          tier={mode === 'boss' ? (Math.max(2, tier) as MissionTier) : tier}
          isSolved={Boolean(lastOutcome)}
          isCorrect={Boolean(lastOutcome?.isCorrect)}
        />

        {(currentQuestion.allowCalculator || calcActiveForIdx === qIndex) && (
          <MiniPythagorasCalculator
            theme="vice"
            onUseResult={(formatted) => {
              if (!lastOutcome) {
                setInputVal(formatted);
                inputRef.current?.focus();
              }
            }}
          />
        )}

        {hintActiveForIdx === qIndex && (
          <div
            data-testid="boss-crew-hint-box"
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 184, 0, 0.14)',
              border: '1px solid rgba(255, 184, 0, 0.55)',
              color: '#FDE68A',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
            }}
          >
            <Lightbulb size={16} color="#FFB800" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>CREW-TIPP:</strong> {currentQuestion.hint || missionMeta.proTip}
            </div>
          </div>
        )}

        {shieldMessage && (
          <div
            data-testid="boss-shield-triggered"
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '12px',
              backgroundColor: 'rgba(0, 230, 118, 0.15)',
              border: '1.5px solid rgba(0, 230, 118, 0.6)',
              color: '#BBF7D0',
              fontSize: '0.88rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Shield size={17} color="#00E676" style={{ flexShrink: 0 }} />
            <span>{shieldMessage}</span>
          </div>
        )}

        {/* Input / Choices */}
        {currentQuestion.inputMode === 'choice' && currentQuestion.options ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.7rem',
            }}
          >
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedChoice === opt;
              const isCorrectOpt = Boolean(lastOutcome?.isCorrect) && opt === currentQuestion.correctAnswer;
              const isWrongSelected = lastOutcome && isSelected && !lastOutcome.isCorrect;

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(lastOutcome)}
                  onClick={() => {
                    setSelectedChoice(opt);
                    submitAnswer(opt);
                  }}
                  style={{
                    padding: '0.95rem 1rem',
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
                    fontSize: '1.05rem',
                    cursor: lastOutcome ? 'default' : 'pointer',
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
              submitAnswer(inputVal);
            }}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '0.65rem',
              flexWrap: 'wrap',
            }}
          >
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              value={inputVal}
              disabled={Boolean(lastOutcome)}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Zahl eingeben..."
              aria-label="Antwort eingeben"
              style={{
                width: 210,
                padding: '0.8rem 1rem',
                borderRadius: '12px',
                border: '1.5px solid rgba(0, 240, 255, 0.5)',
                backgroundColor: '#070916',
                color: '#FFFFFF',
                fontSize: '1.3rem',
                fontWeight: 800,
                textAlign: 'center',
                outline: 'none',
              }}
            />
            {!lastOutcome && (
              <button
                type="submit"
                disabled={!inputVal.trim()}
                className="vice-btn-cyan"
                style={{ padding: '0.85rem 1.35rem', fontSize: '1rem' }}
              >
                Check [Enter]
              </button>
            )}
          </form>
        )}

        {/* Immediate Respectful Feedback */}
        {lastOutcome && (
          <div
            data-testid="run-question-feedback"
            style={{
              padding: '0.95rem 1.1rem',
              borderRadius: '14px',
              backgroundColor: lastOutcome.isCorrect
                ? 'rgba(0, 230, 118, 0.12)'
                : 'rgba(255, 184, 0, 0.12)',
              border: lastOutcome.isCorrect
                ? '1.5px solid rgba(0, 230, 118, 0.55)'
                : '1.5px solid rgba(255, 184, 0, 0.5)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem',
            }}
          >
            <div style={{ flex: '1 1 280px' }}>
              {lastOutcome.isCorrect ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#00E676', fontWeight: 900, fontSize: '1.02rem' }}>
                  <CheckCircle2 size={19} />
                  {correctCheer} {combo >= 2 ? `Combo x${combo}!` : ''}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#FFB800', fontWeight: 800 }}>
                    <ShieldAlert size={17} />
                    Noch nicht ganz — wir knacken die Aufgabe gleich Schritt für Schritt in der Nachbesprechung!
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', color: '#E2E8F0', fontSize: '0.88rem' }}>
                    <Lightbulb size={15} color="#00F0FF" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      <strong style={{ color: '#00F0FF' }}>Pro-Tipp:</strong> {lastOutcome.proTip}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              ref={nextBtnRef}
              type="button"
              onClick={handleAdvance}
              className={lastOutcome.isCorrect ? 'vice-btn-cyan' : 'vice-btn-primary'}
              style={{
                padding: '0.68rem 1.15rem',
                fontSize: '0.9rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              {qIndex + 1 >= questions.length ? (
                <>
                  <Trophy size={16} />
                  Auswertung [Enter]
                </>
              ) : (
                <>
                  Weiter [Enter]
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
