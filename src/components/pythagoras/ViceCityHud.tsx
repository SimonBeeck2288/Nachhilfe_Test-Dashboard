import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bot, Compass, ShieldCheck, Sparkles, UserCheck, Vault, ZapOff } from 'lucide-react';
import { getNextRespectRank, getRespectRank } from '../../pythagoras/viceCityData';
import { getWeeklyEarnedMinutes } from '../../pythagoras/viceCityEngine';
import type { ViceCityGameState } from '../../pythagoras/viceCityTypes';

interface ViceCityHudProps {
  gameState: ViceCityGameState;
  studentName: string;
  onOpenStudentSwitcher: () => void;
  onToggleCalmFx: () => void;
  onStartFastTrack: () => void;
  onOpenCoachDrawer: () => void;
  onOpenKiCoachChat: () => void;
}

export const ViceCityHud: React.FC<ViceCityHudProps> = ({
  gameState,
  studentName,
  onOpenStudentSwitcher,
  onToggleCalmFx,
  onStartFastTrack,
  onOpenCoachDrawer,
  onOpenKiCoachChat,
}) => {
  const rank = getRespectRank(gameState.respectXp);
  const nextRank = getNextRespectRank(gameState.respectXp);
  const weeklyEarned = getWeeklyEarnedMinutes(gameState);

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
        padding: '0.85rem 1.1rem',
        borderRadius: '16px',
        backgroundColor: 'rgba(13, 15, 36, 0.92)',
        border: '1px solid rgba(148, 163, 184, 0.22)',
      }}
    >
      {/* Left: Brand & Rank */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link
          to="/"
          className="vice-btn-ghost"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.7rem',
            textDecoration: 'none',
            fontSize: '0.82rem',
          }}
        >
          <ArrowLeft size={15} />
          Menü
        </Link>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span
              style={{
                fontWeight: 900,
                fontSize: '1.05rem',
                letterSpacing: '0.04em',
                color: '#F8FAFC',
              }}
            >
              VICE CITY: <span style={{ color: '#00F0FF' }}>PYTHAGORAS</span>
            </span>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '0.18rem 0.55rem',
                borderRadius: '999px',
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: `1px solid ${rank.accentColor}`,
                color: rank.accentColor,
                letterSpacing: '0.03em',
              }}
            >
              {rank.title} · {gameState.respectXp} XP
              {nextRank ? ` (Next: ${nextRank.minXp})` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenStudentSwitcher}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              marginTop: '0.15rem',
              color: '#94A3B8',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
            }}
          >
            <UserCheck size={13} color="#00F0FF" />
            Player: {studentName}
          </button>
        </div>
      </div>

      {/* Center: GTA 6 Playtime Vault */}
      <div
        data-testid="gta-vault-pill"
        className="vice-vault-pill"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.7rem',
          padding: '0.5rem 0.95rem',
          borderRadius: '14px',
        }}
      >
        <Vault size={22} color="#FFB800" />
        <div>
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#FDE68A', letterSpacing: '0.06em' }}>
            GTA 6 TRESOR
          </div>
          <div
            style={{
              fontSize: '1.15rem',
              fontWeight: 900,
              color: '#FFB800',
              lineHeight: 1.1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {gameState.vaultMinutes} MIN
          </div>
        </div>
        <div
          style={{
            borderLeft: '1px solid rgba(255, 184, 0, 0.35)',
            paddingLeft: '0.65rem',
            fontSize: '0.74rem',
            color: '#FDE68A',
            fontWeight: 700,
          }}
        >
          Woche: +{weeklyEarned} Min
        </div>
      </div>

      {/* Right: Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={onOpenKiCoachChat}
          data-testid="hud-ki-coach-btn"
          className="vice-btn-ghost"
          style={{
            padding: '0.45rem 0.75rem',
            fontSize: '0.8rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            borderColor: 'rgba(129, 140, 248, 0.5)',
            color: '#C7D2FE',
          }}
          title="Direkten In-Game KI-Coach Chat öffnen"
        >
          <Bot size={14} color="#818CF8" />
          KI-Coach
        </button>

        <button
          type="button"
          onClick={onStartFastTrack}
          className="vice-btn-ghost"
          style={{
            padding: '0.45rem 0.75rem',
            fontSize: '0.8rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
          title="Schnell-Check: Was du schon blind kannst, direkt überspringen"
        >
          <Compass size={14} color="#00F0FF" />
          Fast-Track
        </button>

        <button
          type="button"
          onClick={onToggleCalmFx}
          data-testid="calm-fx-toggle"
          aria-pressed={gameState.calmFx}
          className="vice-btn-ghost"
          style={{
            padding: '0.45rem 0.75rem',
            fontSize: '0.8rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            borderColor: gameState.calmFx ? '#00F0FF' : undefined,
            color: gameState.calmFx ? '#00F0FF' : '#E2E8F0',
          }}
          title="Neon-Effekte & Animationen ein-/ausschalten"
        >
          {gameState.calmFx ? <ZapOff size={14} /> : <Sparkles size={14} color="#FF2E93" />}
          {gameState.calmFx ? 'FX: Ruhig' : 'FX: Neon'}
        </button>

        <button
          type="button"
          onClick={onOpenCoachDrawer}
          data-testid="coach-vault-btn"
          className="vice-btn-ghost"
          style={{
            padding: '0.45rem 0.75rem',
            fontSize: '0.8rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
          title="Coach-Tresor: GTA-6-Minuten auszahlen & Missions-Overrides"
        >
          <ShieldCheck size={15} color="#00E676" />
          Coach
        </button>
      </div>
    </header>
  );
};
