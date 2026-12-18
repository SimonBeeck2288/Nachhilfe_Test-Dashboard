import React, { useState } from 'react';
import { CheckCircle2, Coins, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { PYTHAGORAS_STEPS } from '../../microsteps/pythagorasCurriculum';
import {
  getWeeklyCurveLabel,
  getWeeklyEarnedMinutes,
  WEEKLY_HOMEWORK_BASE_MINUTES,
  WEEKLY_TARGET_BUDGET_MINUTES,
} from '../../pythagoras/viceCityEngine';
import type { ViceCityGameState } from '../../pythagoras/viceCityTypes';

interface CoachVaultDrawerProps {
  isOpen: boolean;
  gameState: ViceCityGameState;
  onClose: () => void;
  onRedeemMinutes: (minutes: number, note?: string) => void;
  onAdjustVault: (deltaMinutes: number, note: string) => void;
  onToggleMission: (stepId: string) => void;
  onResetGame: () => void;
}

export const CoachVaultDrawer: React.FC<CoachVaultDrawerProps> = ({
  isOpen,
  gameState,
  onClose,
  onRedeemMinutes,
  onAdjustVault,
  onToggleMission,
  onResetGame,
}) => {
  const [customMinutes, setCustomMinutes] = useState('20');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const weeklyEarned = getWeeklyEarnedMinutes(gameState);
  const weeklyTotalWithHomework = WEEKLY_HOMEWORK_BASE_MINUTES + weeklyEarned;
  const budgetPct = Math.min(
    100,
    Math.round((weeklyTotalWithHomework / WEEKLY_TARGET_BUDGET_MINUTES) * 100)
  );
  const curveLabel = getWeeklyCurveLabel(weeklyEarned);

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
            <ShieldCheck size={20} color="#00E676" />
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

        {/* Coach Mission Override */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.04em' }}>
            COACH OVERRIDE (MISSIONEN FREISCHALTEN)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: 200, overflowY: 'auto' }}>
            {PYTHAGORAS_STEPS.map((step) => {
              const isCleared = Boolean(gameState.clearedMissions[step.id]);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onToggleMission(step.id)}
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
                    #{step.order} {step.title}
                  </span>
                  <CheckCircle2 size={14} color={isCleared ? '#00E676' : '#475569'} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Reset */}
        <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.2)', paddingTop: '0.75rem' }}>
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
      </aside>
    </div>
  );
};
