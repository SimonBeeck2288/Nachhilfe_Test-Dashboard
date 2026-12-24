import React, { useEffect, useState } from 'react';
import { Bot, CalendarClock, CheckCircle2, Coins, KeyRound, Lock, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { ALL_VICE_STEP_IDS, getMissionTitle } from '../../pythagoras/viceCityTiers';
import { VICE_DISTRICTS } from '../../pythagoras/viceCityData';
import { getDailyRecallSummary } from '../../pythagoras/viceCityDailyEngine';
import {
  getSavedGeminiApiKey,
  getSavedGeminiModel,
  saveGeminiApiKey,
  saveGeminiModel,
  type GeminiCoachModel,
} from '../../pythagoras/viceCityGeminiClient';
import { hasCoachPin, setCoachPin, verifyCoachPin } from '../../pythagoras/viceCityStorage';
import {
  getDistrictAccessStatus,
  getMissionTier,
  getWeeklyCurveLabel,
  getWeeklyEarnedMinutes,
  WEEKLY_HOMEWORK_BASE_MINUTES,
  WEEKLY_TARGET_BUDGET_MINUTES,
} from '../../pythagoras/viceCityEngine';
import type { ViceCityGameState, ViceDistrictId } from '../../pythagoras/viceCityTypes';

interface CoachVaultDrawerProps {
  isOpen: boolean;
  gameState: ViceCityGameState;
  onClose: () => void;
  onRedeemMinutes: (minutes: number, note?: string) => void;
  onAdjustVault: (deltaMinutes: number, note: string) => void;
  onToggleMission: (stepId: string) => void;
  onToggleDistrictUnlock?: (districtId: ViceDistrictId) => void;
  onShiftDebugDays?: (deltaDays: number) => void;
  onResetDebugDays?: () => void;
  onResetGame: () => void;
}

export const CoachVaultDrawer: React.FC<CoachVaultDrawerProps> = ({
  isOpen,
  gameState,
  onClose,
  onRedeemMinutes,
  onAdjustVault,
  onToggleMission,
  onToggleDistrictUnlock,
  onShiftDebugDays,
  onResetDebugDays,
  onResetGame,
}) => {
  const [customMinutes, setCustomMinutes] = useState('20');
  const [confirmReset, setConfirmReset] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getSavedGeminiApiKey());
  const [geminiModel, setGeminiModel] = useState<GeminiCoachModel>(() => getSavedGeminiModel());
  const [apiKeySavedMsg, setApiKeySavedMsg] = useState<string | null>(null);

  // Coach PIN Lock State (auto-locks every time the drawer closes)
  const [pinConfigured, setPinConfigured] = useState(() => hasCoachPin());
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isChangingPin, setIsChangingPin] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsUnlocked(false);
      setPinInput('');
      setPinConfirm('');
      setPinError(null);
      setIsChangingPin(false);
    } else {
      setPinConfigured(hasCoachPin());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSetupPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().length < 3) {
      setPinError('Bitte mindestens 3 Zeichen wählen.');
      return;
    }
    if (pinInput.trim() !== pinConfirm.trim()) {
      setPinError('Die beiden Eingaben stimmen nicht überein.');
      return;
    }
    setCoachPin(pinInput);
    setPinConfigured(true);
    setIsUnlocked(true);
    setIsChangingPin(false);
    setPinInput('');
    setPinConfirm('');
    setPinError(null);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyCoachPin(pinInput)) {
      setIsUnlocked(true);
      setPinInput('');
      setPinError(null);
    } else {
      setPinError('Falsches Coach-Passwort.');
    }
  };

  const weeklyEarned = getWeeklyEarnedMinutes(gameState);
  const weeklyTotalWithHomework = WEEKLY_HOMEWORK_BASE_MINUTES + weeklyEarned;
  const budgetPct = Math.min(
    100,
    Math.round((weeklyTotalWithHomework / WEEKLY_TARGET_BUDGET_MINUTES) * 100)
  );
  const curveLabel = getWeeklyCurveLabel(weeklyEarned);
  const dailySummary = getDailyRecallSummary(gameState);

  return (
    <div
      role="dialog"
      aria-label="Coach Tresor Verwaltung"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        backgroundColor: 'rgba(2, 6, 23, 0.72)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(440px, 100vw)',
          height: '100%',
          backgroundColor: '#0C0F22',
          borderLeft: '1.5px solid rgba(0, 240, 255, 0.35)',
          color: '#F8FAFC',
          padding: '1.25rem',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isUnlocked ? <ShieldCheck size={20} color="#00E676" /> : <Lock size={20} color="#FFB800" />}
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#FFFFFF' }}>
              Coach-Tresor & Budget
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Drawer schließen"
            style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        {/* LOCK GATE: First-time PIN setup OR Password Unlock */}
        {!isUnlocked ? (
          <div
            data-testid="coach-pin-gate"
            style={{
              padding: '1.15rem',
              borderRadius: '14px',
              backgroundColor: 'rgba(18, 22, 48, 0.92)',
              border: '1.5px solid rgba(255, 184, 0, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#FFB800', fontWeight: 900, fontSize: '0.9rem' }}>
              <KeyRound size={17} />
              {pinConfigured ? 'Coach-Bereich gesperrt' : 'Einmalig Coach-Passwort festlegen'}
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#CBD5E1', lineHeight: 1.45 }}>
              {pinConfigured
                ? 'Bitte Coach-Passwort eingeben, um Minuten auszuzahlen, Missionen freizuschalten oder Einstellungen zu ändern.'
                : 'Lege eine PIN oder ein kurzes Passwort fest (mind. 3 Zeichen), damit niemand versehentlich GTA-Minuten oder Missionen schummelt.'}
            </p>

            {!pinConfigured ? (
              <form onSubmit={handleSetupPin} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <input
                  type="password"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="Neues Passwort / PIN (mind. 3 Zeichen)"
                  aria-label="Neues Coach-Passwort"
                  style={{
                    padding: '0.65rem 0.8rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(0, 240, 255, 0.4)',
                    backgroundColor: '#070916',
                    color: '#FFFFFF',
                    fontSize: '0.95rem',
                  }}
                />
                <input
                  type="password"
                  value={pinConfirm}
                  onChange={(e) => {
                    setPinConfirm(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="Passwort wiederholen"
                  aria-label="Coach-Passwort wiederholen"
                  style={{
                    padding: '0.65rem 0.8rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(0, 240, 255, 0.4)',
                    backgroundColor: '#070916',
                    color: '#FFFFFF',
                    fontSize: '0.95rem',
                  }}
                />
                {pinError && <div style={{ fontSize: '0.8rem', color: '#FDA4AF', fontWeight: 700 }}>{pinError}</div>}
                <button type="submit" className="vice-btn-primary" style={{ padding: '0.68rem', fontSize: '0.9rem' }}>
                  Passwort speichern & entsperren
                </button>
              </form>
            ) : (
              <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <input
                  type="password"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="Coach-Passwort eingeben..."
                  aria-label="Coach-Passwort eingeben"
                  style={{
                    padding: '0.65rem 0.8rem',
                    borderRadius: '10px',
                    border: '1px solid rgba(255, 184, 0, 0.5)',
                    backgroundColor: '#070916',
                    color: '#FFFFFF',
                    fontSize: '0.95rem',
                  }}
                />
                {pinError && <div style={{ fontSize: '0.8rem', color: '#FDA4AF', fontWeight: 700 }}>{pinError}</div>}
                <button type="submit" className="vice-btn-cyan" style={{ padding: '0.68rem', fontSize: '0.9rem' }}>
                  Entsperren
                </button>
              </form>
            )}
          </div>
        ) : (
          <>

        {/* Vault Balance & Quick Redeem */}
        <div
          style={{
            padding: '1rem',
            borderRadius: '14px',
            backgroundColor: 'rgba(255, 184, 0, 0.1)',
            border: '1px solid rgba(255, 184, 0, 0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#FDE68A' }}>
              VERFÜGBARER GTA-6-TRESOR
            </span>
            <span style={{ fontSize: '1.5rem', fontWeight: 900, color: '#FFB800' }}>
              {gameState.vaultMinutes} Min
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {[15, 30, 60].map((min) => (
              <button
                key={min}
                type="button"
                disabled={gameState.vaultMinutes <= 0}
                onClick={() => onRedeemMinutes(min, `GTA 6 Session (${min} Min)`)}
                className="vice-btn-ghost"
                style={{
                  flex: '1 1 80px',
                  padding: '0.5rem 0.65rem',
                  fontSize: '0.82rem',
                  color: '#FFB800',
                  borderColor: 'rgba(255, 184, 0, 0.4)',
                }}
              >
                −{min} Min
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(customMinutes);
              if (Number.isFinite(parsed) && parsed > 0) {
                onRedeemMinutes(parsed, `GTA 6 Auszahlung (${parsed} Min)`);
              }
            }}
            style={{ display: 'flex', gap: '0.45rem' }}
          >
            <input
              type="number"
              min={1}
              max={600}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              aria-label="Minuten auszahlen"
              style={{
                width: 90,
                padding: '0.45rem 0.6rem',
                borderRadius: '8px',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                backgroundColor: '#070916',
                color: '#FFFFFF',
                fontWeight: 700,
              }}
            />
            <button
              type="submit"
              disabled={gameState.vaultMinutes <= 0}
              className="vice-btn-cyan"
              style={{ flex: 1, padding: '0.45rem 0.75rem', fontSize: '0.82rem' }}
            >
              Als gespielt abbuchen
            </button>
          </form>

          <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'space-between', fontSize: '0.75rem', color: '#CBD5E1' }}>
            <span>Gesamt erspielt: {gameState.totalEarnedMinutes} Min</span>
            <span>Eingelöst: {gameState.totalRedeemedMinutes} Min</span>
          </div>
        </div>

        {/* Weekly Budget Tracker */}
        <div
          style={{
            padding: '0.95rem',
            borderRadius: '14px',
            backgroundColor: 'rgba(18, 22, 48, 0.85)',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 800 }}>
            <span style={{ color: '#00F0FF' }}>WOCHEN-REALITÄT</span>
            <span style={{ color: '#94A3B8' }}>{curveLabel}</span>
          </div>
          <div style={{ fontSize: '0.84rem', color: '#E2E8F0' }}>
            Hausaufgaben ({WEEKLY_HOMEWORK_BASE_MINUTES} Min) + Pythagoras (<strong>+{weeklyEarned} Min</strong>) ={' '}
            <strong>{weeklyTotalWithHomework} Min</strong> / ~{WEEKLY_TARGET_BUDGET_MINUTES} Min Richtwert
          </div>
          <div style={{ height: 10, borderRadius: '999px', backgroundColor: '#1E293B', overflow: 'hidden' }}>
            <div
              style={{
                width: `${budgetPct}%`,
                height: '100%',
                backgroundColor: weeklyTotalWithHomework > WEEKLY_TARGET_BUDGET_MINUTES ? '#FFB800' : '#00E676',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
            <button
              type="button"
              onClick={() => onAdjustVault(10, 'Coach Bonus (+10 Min)')}
              className="vice-btn-ghost"
              style={{ flex: 1, padding: '0.38rem', fontSize: '0.76rem' }}
            >
              <Coins size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              Coach +10 Min
            </button>
          </div>
        </div>

        {/* Daily Mission Time-Travel / Testing Controls */}
        {(onShiftDebugDays || onResetDebugDays) && (
          <div
            data-testid="coach-daily-debug-panel"
            style={{
              padding: '0.95rem',
              borderRadius: '14px',
              backgroundColor: 'rgba(18, 22, 48, 0.85)',
              border: '1px solid rgba(255, 184, 0, 0.42)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', fontWeight: 800 }}>
              <span style={{ color: '#FFB800', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CalendarClock size={15} />
                TAGESMISSION & ZEITREISE (TEST)
              </span>
              <span style={{ color: '#00F0FF', fontSize: '0.72rem' }}>
                {dailySummary.todayKey}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>
              Offset: <strong style={{ color: '#FFFFFF' }}>{gameState.debugDayOffset ?? 0} Tag(e)</strong> · Fällig:{' '}
              <strong style={{ color: '#FFB800' }}>{dailySummary.dueTopics.length}</strong> / {dailySummary.totalTrackedCount} Themen
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              {onShiftDebugDays && (
                <>
                  <button
                    type="button"
                    data-testid="coach-shift-day-1"
                    onClick={() => onShiftDebugDays(1)}
                    className="vice-btn-ghost"
                    style={{ flex: '1 1 80px', padding: '0.42rem', fontSize: '0.78rem', color: '#FFB800', borderColor: 'rgba(255, 184, 0, 0.45)' }}
                  >
                    +1 Tag
                  </button>
                  <button
                    type="button"
                    data-testid="coach-shift-day-3"
                    onClick={() => onShiftDebugDays(3)}
                    className="vice-btn-ghost"
                    style={{ flex: '1 1 80px', padding: '0.42rem', fontSize: '0.78rem', color: '#FF7AC6', borderColor: 'rgba(255, 46, 147, 0.45)' }}
                  >
                    +3 Tage
                  </button>
                </>
              )}
              {onResetDebugDays && (
                <button
                  type="button"
                  data-testid="coach-reset-day"
                  onClick={onResetDebugDays}
                  className="vice-btn-ghost"
                  style={{ flex: '1 1 90px', padding: '0.42rem', fontSize: '0.78rem' }}
                >
                  Heute (Reset)
                </button>
              )}
            </div>
          </div>
        )}

        {/* In-Game KI-Coach (Gemini API) Settings */}
        <div
          style={{
            padding: '0.95rem',
            borderRadius: '14px',
            backgroundColor: 'rgba(18, 22, 48, 0.85)',
            border: '1px solid rgba(129, 140, 248, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 800, color: '#C7D2FE' }}>
            <Bot size={15} color="#818CF8" />
            IN-GAME KI-COACH (GEMINI API)
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
            Optionaler kostenloser Key aus Google AI Studio — bleibt nur lokal in diesem Browser.
          </div>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <input
              type="password"
              value={apiKeyDraft}
              onChange={(e) => {
                setApiKeyDraft(e.target.value);
                setApiKeySavedMsg(null);
              }}
              placeholder="AIza..."
              aria-label="Gemini API-Key im Coach-Drawer"
              style={{
                flex: 1,
                padding: '0.42rem 0.6rem',
                borderRadius: '8px',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                backgroundColor: '#070916',
                color: '#FFFFFF',
                fontSize: '0.8rem',
              }}
            />
            <button
              type="button"
              onClick={() => {
                saveGeminiApiKey(apiKeyDraft);
                setApiKeySavedMsg(apiKeyDraft.trim() ? 'Key lokal gespeichert ✓' : 'Key entfernt');
              }}
              className="vice-btn-cyan"
              style={{ padding: '0.42rem 0.7rem', fontSize: '0.76rem' }}
            >
              Speichern
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.75rem' }}>
            <label style={{ color: '#94A3B8' }}>
              Modell:{' '}
              <select
                value={geminiModel}
                onChange={(e) => {
                  const m = e.target.value as GeminiCoachModel;
                  setGeminiModel(m);
                  saveGeminiModel(m);
                }}
                style={{
                  backgroundColor: '#070916',
                  color: '#E2E8F0',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  borderRadius: '6px',
                  padding: '0.2rem 0.4rem',
                  fontSize: '0.75rem',
                }}
              >
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Empfohlen · Free Tier)</option>
                <option value="gemini-helium">gemini-helium</option>
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              </select>
            </label>
            {apiKeySavedMsg && <span style={{ color: '#00E676', fontWeight: 700 }}>{apiKeySavedMsg}</span>}
          </div>
        </div>

        {/* Recent Transactions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.04em' }}>
            LETZTE BUCHUNGEN
          </div>
          {gameState.transactions.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: '#64748B' }}>Noch keine Buchungen vorhanden.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: 170, overflowY: 'auto' }}>
              {gameState.transactions.slice(0, 12).map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    fontSize: '0.78rem',
                    padding: '0.4rem 0.55rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(15, 23, 42, 0.7)',
                  }}
                >
                  <span style={{ color: '#CBD5E1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {tx.label}
                  </span>
                  <strong style={{ color: tx.minutes >= 0 ? '#00E676' : '#FFB800', flexShrink: 0 }}>
                    {tx.minutes >= 0 ? `+${tx.minutes}` : tx.minutes} Min
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Coach District Override */}
        {onToggleDistrictUnlock && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.04em' }}>
              COACH OVERRIDE (BEZIRKE FREISCHALTEN)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              {VICE_DISTRICTS.filter((d) => d.order >= 2).map((district) => {
                const isCoachUnlocked = Boolean(gameState.coachUnlockedDistricts?.[district.id]);
                const access = getDistrictAccessStatus(gameState, district.id);
                const statusLabel = isCoachUnlocked
                  ? 'Coach-Freigabe'
                  : access === 'open'
                    ? 'Offen'
                    : access === 'recap_required'
                      ? 'Recap offen'
                      : 'Gesperrt';
                const statusColor = isCoachUnlocked
                  ? '#00F0FF'
                  : access === 'open'
                    ? '#00E676'
                    : access === 'recap_required'
                      ? '#FFB800'
                      : '#94A3B8';

                return (
                  <button
                    key={district.id}
                    type="button"
                    data-testid={`coach-toggle-district-${district.id}`}
                    onClick={() => onToggleDistrictUnlock(district.id)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.42rem 0.65rem',
                      borderRadius: '8px',
                      backgroundColor: isCoachUnlocked
                        ? 'rgba(0, 240, 255, 0.12)'
                        : access === 'open'
                          ? 'rgba(0, 230, 118, 0.08)'
                          : 'rgba(15, 23, 42, 0.6)',
                      border: `1px solid ${isCoachUnlocked ? 'rgba(0, 240, 255, 0.45)' : 'rgba(148, 163, 184, 0.18)'}`,
                      color: '#E2E8F0',
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>
                      Bezirk {district.order}: {district.name}
                    </span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: statusColor }}>
                      {statusLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Coach Mission Override */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.04em' }}>
            COACH OVERRIDE (MISSIONEN FREISCHALTEN)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: 200, overflowY: 'auto' }}>
            {ALL_VICE_STEP_IDS.map((stepId, idx) => {
              const isCleared = Boolean(gameState.clearedMissions[stepId]);
              const tier = getMissionTier(gameState, stepId);
              return (
                <button
                  key={stepId}
                  type="button"
                  onClick={() => onToggleMission(stepId)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.4rem 0.6rem',
                    borderRadius: '8px',
                    backgroundColor: isCleared ? 'rgba(0, 230, 118, 0.12)' : 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid rgba(148, 163, 184, 0.18)',
                    color: '#E2E8F0',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span>
                    #{idx + 1} {getMissionTitle(stepId)} (T{tier})
                  </span>
                  <CheckCircle2 size={14} color={isCleared ? '#00E676' : '#475569'} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Change Coach PIN & Reset */}
        <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.2)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {!isChangingPin ? (
            <button
              type="button"
              onClick={() => {
                setIsChangingPin(true);
                setPinInput('');
                setPinConfirm('');
                setPinError(null);
              }}
              className="vice-btn-ghost"
              style={{
                width: '100%',
                padding: '0.45rem',
                fontSize: '0.78rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
              }}
            >
              <KeyRound size={13} />
              Coach-Passwort ändern
            </button>
          ) : (
            <form onSubmit={handleSetupPin} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Neues Passwort (mind. 3 Zeichen)"
                style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid rgba(0, 240, 255, 0.4)', backgroundColor: '#070916', color: '#FFFFFF', fontSize: '0.82rem' }}
              />
              <input
                type="password"
                value={pinConfirm}
                onChange={(e) => setPinConfirm(e.target.value)}
                placeholder="Wiederholen"
                style={{ padding: '0.45rem 0.65rem', borderRadius: '8px', border: '1px solid rgba(0, 240, 255, 0.4)', backgroundColor: '#070916', color: '#FFFFFF', fontSize: '0.82rem' }}
              />
              {pinError && <div style={{ fontSize: '0.76rem', color: '#FDA4AF' }}>{pinError}</div>}
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button type="submit" className="vice-btn-cyan" style={{ flex: 1, padding: '0.42rem', fontSize: '0.78rem' }}>
                  Speichern
                </button>
                <button type="button" onClick={() => setIsChangingPin(false)} className="vice-btn-ghost" style={{ padding: '0.42rem 0.7rem', fontSize: '0.78rem' }}>
                  Abbruch
                </button>
              </div>
            </form>
          )}

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="vice-btn-ghost"
              style={{
                width: '100%',
                padding: '0.5rem',
                fontSize: '0.8rem',
                color: '#FDA4AF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
              }}
            >
              <RotateCcw size={13} />
              Vice-City-Fortschritt zurücksetzen
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => {
                  onResetGame();
                  setConfirmReset(false);
                }}
                className="vice-btn-primary"
                style={{ flex: 1, padding: '0.5rem', fontSize: '0.8rem' }}
              >
                Ja, komplett zurücksetzen
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="vice-btn-ghost"
                style={{ padding: '0.5rem 0.8rem', fontSize: '0.8rem' }}
              >
                Abbruch
              </button>
            </div>
          )}
        </div>
          </>
        )}
      </aside>
    </div>
  );
};
