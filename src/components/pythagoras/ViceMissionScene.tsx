import React from 'react';
import type { MicroQuestion } from '../../microsteps/types';
import { getViceMissionMeta } from '../../pythagoras/viceCityData';
import type { MissionTier } from '../../pythagoras/viceCityTypes';
import { VisualAidRenderer } from '../microsteps/VisualAidRenderer';

interface ViceMissionSceneProps {
  question: MicroQuestion;
  stepId: string;
  tier?: MissionTier;
  isSolved?: boolean;
  isCorrect?: boolean;
}

function extractNumbers(prompt: string): number[] {
  // Strip superscript ² so "a² + 16 = 25" doesn't treat ² as the number 2
  const cleaned = prompt.replace(/²/g, '');
  const matches = cleaned.match(/\d+(?:[.,]\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => Number(m.replace(',', '.'))).filter((n) => Number.isFinite(n));
}

/**
 * Renders a crisp stacked bundle of dollar bills as SVG for Cash Stacker / Cut & Drop.
 */
const CashStackSvg: React.FC<{
  amount: number;
  accent: 'green' | 'gold' | 'pink' | 'dim';
  label?: string;
  crossed?: boolean;
}> = ({ amount, accent, label, crossed }) => {
  const stackCount = Math.max(2, Math.min(7, Math.round(amount / 12) + 1));
  const fillColor =
    accent === 'gold'
      ? '#FFB800'
      : accent === 'pink'
        ? '#FF2E93'
        : accent === 'dim'
          ? '#334155'
          : '#00E676';
  const bodyColor =
    accent === 'gold'
      ? '#3F2E07'
      : accent === 'pink'
        ? '#3E0D28'
        : accent === 'dim'
          ? '#1E293B'
          : '#063B22';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
      <svg width="96" height="76" viewBox="0 0 96 76" role="img" aria-label={`Geldbündel ${amount}`}>
        {Array.from({ length: stackCount }).map((_, idx) => {
          const y = 50 - idx * 6.5;
          return (
            <g key={idx} opacity={crossed ? 0.5 : 1}>
              <rect
                x={10}
                y={y}
                width={76}
                height={16}
                rx={4}
                fill={bodyColor}
                stroke={fillColor}
                strokeWidth={1.8}
              />
              {/* Cash band */}
              <rect x={40} y={y + 1} width={16} height={14} fill={fillColor} fillOpacity={0.28} />
              <text
                x={48}
                y={y + 11.5}
                textAnchor="middle"
                fontSize={10}
                fontWeight={900}
                fill={fillColor}
              >
                $
              </text>
            </g>
          );
        })}
        {crossed && (
          <line x1={12} y1={14} x2={84} y2={62} stroke="#FF2E93" strokeWidth={3} strokeLinecap="round" />
        )}
      </svg>
      <div
        style={{
          fontSize: '1.05rem',
          fontWeight: 900,
          color: fillColor,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {label ?? `$${amount}`}
      </div>
    </div>
  );
};

export const ViceMissionScene: React.FC<ViceMissionSceneProps> = ({
  question,
  stepId,
  tier = 1,
  isSolved = false,
  isCorrect = false,
}) => {
  const effectiveStepId = question.stepId || stepId;
  const meta = getViceMissionMeta(effectiveStepId);
  const nums = extractNumbers(question.prompt);
  const revealSolution = isSolved && isCorrect;
  const isAbstract = tier >= 2 && !revealSolution;

  const renderSceneBody = () => {
    // 1. If the question already carries a rich geometry/grid visualAid, wrap it in our HUD frame
    if (question.visualAid) {
      return <VisualAidRenderer aid={question.visualAid} theme="vice" abstractMode={isAbstract} />;
    }

    switch (effectiveStepId) {
      // py-01: Peak Spotter — 3 glowing signal strength towers
      case 'py-01': {
        const vals = nums.slice(0, 3);
        const maxVal = Math.max(1, ...vals);
        return (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '1.5rem', minHeight: 118, paddingTop: '0.5rem' }}>
            {vals.map((val, idx) => {
              const heightPx = isAbstract ? 56 : Math.max(28, Math.round((val / maxVal) * 86));
              const isPeak = val === maxVal;
              const barColor = revealSolution && isPeak ? '#FFB800' : '#00F0FF';
              return (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 900, color: barColor }}>{val}</span>
                  <div
                    style={{
                      width: 44,
                      height: heightPx,
                      borderRadius: '8px 8px 4px 4px',
                      background: `linear-gradient(180deg, ${barColor}55, ${barColor}18)`,
                      border: `2px solid ${barColor}`,
                    }}
                  />
                  <span style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 700 }}>CH {idx + 1}</span>
                </div>
              );
            })}
          </div>
        );
      }

      // py-02: Cash Stacker (+) — Real stacked cash bundles merging into Vice Vault!
      case 'py-02': {
        const a = nums[0] ?? 25;
        const b = nums[1] ?? 15;
        const sum = a + b;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <CashStackSvg amount={a} accent="green" label={`$${a}`} />
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#00F0FF' }}>+</span>
            <CashStackSvg amount={b} accent="green" label={`$${b}`} />
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#94A3B8' }}>=</span>
            <CashStackSvg
              amount={revealSolution ? sum : Math.max(a, b) + 10}
              accent={revealSolution ? 'gold' : 'dim'}
              label={revealSolution ? `$${sum}` : 'TRESOR: ?'}
            />
          </div>
        );
      }

      // py-03: Cut & Drop (−) — Cash stack minus getaway cut
      case 'py-03': {
        const a = nums[0] ?? 64;
        const b = nums[1] ?? 28;
        const rem = Math.max(0, a - b);
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <CashStackSvg amount={a} accent="gold" label={`$${a}`} />
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#FF2E93' }}>−</span>
            <CashStackSvg amount={b} accent="pink" label={`-$${b} Cut`} crossed />
            <span style={{ fontSize: '1.75rem', fontWeight: 900, color: '#94A3B8' }}>=</span>
            <CashStackSvg
              amount={revealSolution ? rem : 36}
              accent={revealSolution ? 'green' : 'dim'}
              label={revealSolution ? `$${rem}` : 'REST: ?'}
            />
          </div>
        );
      }

      // vc-mix-1: Street Mix (+ & −) — switches between Cash Stacker and Cut & Drop!
      case 'vc-mix-1': {
        const a = nums[0] ?? 24;
        const b = nums[1] ?? 13;
        const isPlus = question.prompt.includes('+');
        const res = isPlus ? a + b : Math.max(0, a - b);
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <CashStackSvg amount={a} accent={isPlus ? 'green' : 'gold'} label={`$${a}`} />
            <span style={{ fontSize: '1.85rem', fontWeight: 900, color: isPlus ? '#00E676' : '#FF2E93' }}>
              {isPlus ? '+' : '−'}
            </span>
            <CashStackSvg amount={b} accent={isPlus ? 'green' : 'pink'} label={isPlus ? `$${b}` : `-$${b}`} crossed={!isPlus} />
            <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#94A3B8' }}>=</span>
            <CashStackSvg
              amount={revealSolution ? res : 36}
              accent={revealSolution ? 'gold' : 'dim'}
              label={revealSolution ? `$${res}` : '?'}
            />
          </div>
        );
      }

      // vc-dec-1 & vc-dec-2: Euro & 10-Cent Coins Stack
      case 'vc-dec-1':
      case 'vc-dec-2': {
        const isPlus = question.prompt.includes('+');
        const a = nums[0] ?? 0.4;
        const b = nums[1] ?? 0.3;
        const res = Math.round((isPlus ? a + b : a - b) * 10) / 10;
        const fmtEur = (v: number) => `${v.toFixed(2).replace('.', ',')} €`;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
            <div style={{ padding: '0.6rem 0.95rem', borderRadius: '12px', backgroundColor: 'rgba(56, 189, 248, 0.14)', border: '1.5px solid #38BDF8', fontWeight: 900, color: '#E0F2FE' }}>
              {fmtEur(a)}
            </div>
            <span style={{ fontSize: '1.6rem', fontWeight: 900, color: isPlus ? '#00E676' : '#FF2E93' }}>
              {isPlus ? '+' : '−'}
            </span>
            <div style={{ padding: '0.6rem 0.95rem', borderRadius: '12px', backgroundColor: 'rgba(56, 189, 248, 0.14)', border: '1.5px solid #38BDF8', fontWeight: 900, color: '#E0F2FE' }}>
              {fmtEur(b)}
            </div>
            <span style={{ fontSize: '1.5rem', fontWeight: 900, color: '#94A3B8' }}>=</span>
            <div style={{ padding: '0.6rem 1rem', borderRadius: '12px', backgroundColor: revealSolution ? 'rgba(0, 230, 118, 0.18)' : 'rgba(15, 23, 42, 0.9)', border: `2px solid ${revealSolution ? '#00E676' : '#FFB800'}`, fontWeight: 900, color: revealSolution ? '#00E676' : '#FFB800' }}>
              {revealSolution ? fmtEur(res) : '?,? €'}
            </div>
          </div>
        );
      }

      // vc-neg-1, vc-neg-2, vc-mix-2: Neon Thermometer / Sub-Zero Gauge
      case 'vc-neg-1':
      case 'vc-neg-2':
      case 'vc-mix-2': {
        const signedMatches = question.prompt.match(/-?\d+(?:,\d+)?/g) ?? [];
        const startVal = Number((signedMatches[0] ?? '0').replace(',', '.'));
        const endVal = revealSolution ? Number(question.correctAnswer.replace(',', '.')) : null;
        const marks = [-12, -8, -4, 0, 4, 8];
        const toX = (v: number) => {
          const clamped = Math.max(-14, Math.min(10, v));
          return 24 + ((clamped + 14) / 24) * 352;
        };
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
            <svg viewBox="0 0 400 74" style={{ width: '100%', maxWidth: 420, height: 'auto' }} role="img" aria-label="Thermometer Skala">
              <line x1={24} y1={38} x2={376} y2={38} stroke="#475569" strokeWidth={3} />
              {/* Zero line */}
              <line x1={toX(0)} y1={18} x2={toX(0)} y2={54} stroke="#FFB800" strokeWidth={2.5} />
              {marks.map((m) => (
                <g key={m}>
                  <line x1={toX(m)} y1={32} x2={toX(m)} y2={44} stroke={m === 0 ? '#FFB800' : '#94A3B8'} strokeWidth={1.8} />
                  <text x={toX(m)} y={64} textAnchor="middle" fontSize={11} fontWeight={700} fill={m < 0 ? '#38BDF8' : m === 0 ? '#FFB800' : '#00E676'}>
                    {m}
                  </text>
                </g>
              ))}
              {Number.isFinite(startVal) && (
                <circle cx={toX(startVal)} cy={38} r={6.5} fill="#00F0FF" stroke="#080914" strokeWidth={2} />
              )}
              {endVal !== null && Number.isFinite(endVal) && (
                <circle cx={toX(endVal)} cy={38} r={6.5} fill="#00E676" stroke="#080914" strokeWidth={2} />
              )}
            </svg>
            <div style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 700 }}>
              Links = kälter / Schulden (−) · Gelb = 0 · Rechts = wärmer / Plus (+)
            </div>
          </div>
        );
      }

      // py-04: Turbo Multiplier — Nitro canisters grid (Tier 1) or schematic crate (Tier 2+)
      case 'py-04': {
        const rows = Math.min(8, Math.max(1, nums[0] ?? 6));
        const cols = Math.min(8, Math.max(1, nums[1] ?? 4));
        if (isAbstract) {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem' }}>
              <div
                data-testid="nitro-schematic"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.65rem',
                  flexWrap: 'wrap',
                  padding: '0.9rem 1.25rem',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  border: '2px dashed rgba(0, 240, 255, 0.55)',
                  color: '#F8FAFC',
                  fontWeight: 900,
                  fontSize: '0.95rem',
                }}
              >
                <span style={{ color: '#00F0FF' }}>{nums[0]} Reihen</span>
                <span style={{ color: '#94A3B8' }}>×</span>
                <span style={{ color: '#FF7AC6' }}>{nums[1]} Flaschen</span>
                <span style={{ color: '#94A3B8' }}>=</span>
                <span style={{ color: '#FFB800' }}>?</span>
              </div>
            </div>
          );
        }
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#00F0FF' }}>
              {nums[0]} Reihen × {nums[1]} Nitro-Flaschen = {revealSolution ? nums[0] * nums[1] : '?'}
            </div>
            <div data-testid="nitro-grid" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {Array.from({ length: rows }).map((_, r) => (
                <div key={r} style={{ display: 'flex', gap: '6px' }}>
                  {Array.from({ length: cols }).map((__, c) => (
                    <div
                      key={c}
                      style={{
                        width: 16,
                        height: 24,
                        borderRadius: '5px 5px 3px 3px',
                        backgroundColor: r % 2 === 0 ? 'rgba(0, 240, 255, 0.28)' : 'rgba(255, 46, 147, 0.28)',
                        border: `1.5px solid ${r % 2 === 0 ? '#00F0FF' : '#FF2E93'}`,
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        );
      }

      // py-05: Clean Split (÷) — Loot crate split into crew duffel bags
      case 'py-05': {
        const total = nums[0] ?? 24;
        const bags = Math.min(9, Math.max(2, nums[1] ?? 4));
        const each = Math.round(total / bags);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                padding: '0.4rem 0.9rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 184, 0, 0.16)',
                border: '1.5px solid #FFB800',
                color: '#FFB800',
                fontWeight: 900,
              }}
            >
              BEUTE-KISTE: ${total} → auf {bags} Crew-Bags
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {Array.from({ length: bags }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    minWidth: 50,
                    padding: '0.45rem 0.55rem',
                    borderRadius: '10px',
                    backgroundColor: revealSolution ? 'rgba(0, 230, 118, 0.18)' : 'rgba(15, 23, 42, 0.85)',
                    border: `1.5px solid ${revealSolution ? '#00E676' : '#00F0FF'}`,
                    textAlign: 'center',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    color: revealSolution ? '#00E676' : '#E2E8F0',
                  }}
                >
                  {revealSolution ? `$${each}` : '?'}
                </div>
              ))}
            </div>
          </div>
        );
      }

      // py-07 & py-08: Street / Heavy Squares (b² = ?)
      case 'py-07':
      case 'py-08': {
        const side = nums[0] ?? 5;
        const area = side * side;
        const sizePx = Math.min(118, Math.max(66, side * 8));
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#00F0FF' }}>{side}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <div
                  style={{
                    width: sizePx,
                    height: sizePx,
                    borderRadius: '10px',
                    background: 'repeating-linear-gradient(45deg, rgba(0,240,255,0.12), rgba(0,240,255,0.12) 8px, rgba(255,46,147,0.12) 8px, rgba(255,46,147,0.12) 16px)',
                    border: '2px solid #00E676',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    color: '#FFFFFF',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{side} · {side}</span>
                  <span style={{ fontSize: '1.25rem', color: revealSolution ? '#00E676' : '#FFB800' }}>
                    {revealSolution ? area : '?'}
                  </span>
                </div>
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#00F0FF' }}>{side}</span>
              </div>
            </div>
          </div>
        );
      }

      // py-09: Dual Boost (a² + b² = ?)
      case 'py-09': {
        const a = nums[0] ?? 3;
        const b = nums[1] ?? 4;
        const sum = a * a + b * b;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <div
              style={{
                width: 74,
                height: 74,
                borderRadius: '10px',
                backgroundColor: 'rgba(255, 46, 147, 0.16)',
                border: '2px solid #FF2E93',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
              }}
            >
              <span style={{ fontSize: '0.75rem', color: '#FDA4AF' }}>{a}²</span>
              <span style={{ fontSize: '1.05rem', color: '#FFFFFF' }}>{revealSolution ? a * a : '?'}</span>
            </div>
            <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#00F0FF' }}>+</span>
            <div
              style={{
                width: 82,
                height: 82,
                borderRadius: '10px',
                backgroundColor: 'rgba(0, 240, 255, 0.16)',
                border: '2px solid #00F0FF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
              }}
            >
              <span style={{ fontSize: '0.75rem', color: '#A5F3FC' }}>{b}²</span>
              <span style={{ fontSize: '1.05rem', color: '#FFFFFF' }}>{revealSolution ? b * b : '?'}</span>
            </div>
            <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#94A3B8' }}>=</span>
            <div
              style={{
                width: 92,
                height: 92,
                borderRadius: '12px',
                backgroundColor: revealSolution ? 'rgba(0, 230, 118, 0.2)' : 'rgba(15, 23, 42, 0.9)',
                border: `2px solid ${revealSolution ? '#00E676' : '#FFB800'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
              }}
            >
              <span style={{ fontSize: '0.7rem', color: '#94A3B8' }}>GESAMT</span>
              <span style={{ fontSize: '1.25rem', color: revealSolution ? '#00E676' : '#FFB800' }}>
                {revealSolution ? sum : '?'}
              </span>
            </div>
          </div>
        );
      }

      // py-10: Drop the Block (c² − a² = ?)
      case 'py-10': {
        const c = nums[0] ?? 5;
        const a = nums[1] ?? 3;
        const diff = c * c - a * a;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.1rem', flexWrap: 'wrap' }}>
            <div
              style={{
                position: 'relative',
                width: 108,
                height: 108,
                borderRadius: '12px',
                backgroundColor: 'rgba(0, 240, 255, 0.14)',
                border: '2px solid #00F0FF',
                padding: '0.45rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 900, color: '#00F0FF' }}>
                {c}² {revealSolution ? `(${c * c})` : ''}
              </span>
              <div
                style={{
                  alignSelf: 'flex-end',
                  width: 54,
                  height: 54,
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 46, 147, 0.2)',
                  border: '2px dashed #FF2E93',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.78rem',
                  fontWeight: 900,
                  color: '#FF7AC6',
                }}
              >
                −{a}²
              </div>
            </div>
            <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#94A3B8' }}>=</span>
            <div
              style={{
                padding: '0.75rem 1.15rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: `2px solid ${revealSolution ? '#00E676' : '#FFB800'}`,
                fontSize: '1.2rem',
                fontWeight: 900,
                color: revealSolution ? '#00E676' : '#FFB800',
              }}
            >
              Rest: {revealSolution ? diff : '?'}
            </div>
          </div>
        );
      }

      // py-12: Root Radar (√N = ?)
      case 'py-12': {
        const area = nums[0] ?? 144;
        const root = Math.round(Math.sqrt(area));
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.1rem' }}>
            <svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label={`Wurzel Scanner für ${area}`}>
              <circle cx={60} cy={60} r={54} fill="rgba(0, 240, 255, 0.05)" stroke="rgba(0, 240, 255, 0.3)" strokeWidth={1.5} />
              <circle cx={60} cy={60} r={38} fill="none" stroke="rgba(0, 240, 255, 0.2)" strokeDasharray="4 3" />
              <rect x={26} y={26} width={68} height={68} rx={8} fill="rgba(45, 212, 191, 0.16)" stroke="#2DD4BF" strokeWidth={2} />
              <text x={60} y={56} textAnchor="middle" fontSize={11} fontWeight={800} fill="#94A3B8">
                FLÄCHE
              </text>
              <text x={60} y={74} textAnchor="middle" fontSize={17} fontWeight={900} fill="#FFFFFF">
                {area}
              </text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#2DD4BF' }}>KANTENLÄNGE</span>
              <span style={{ fontSize: '1.45rem', fontWeight: 900, color: revealSolution ? '#00E676' : '#FFB800' }}>
                {revealSolution ? root : '?'}
              </span>
            </div>
          </div>
        );
      }

      // py-13: Signal Isolation (x + known = total)
      case 'py-13': {
        const known = nums[0] ?? 9;
        const total = nums[1] ?? 25;
        const ans = total - known;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <div
              style={{
                padding: '0.55rem 0.9rem',
                borderRadius: '10px',
                border: `2px solid ${revealSolution ? '#00E676' : '#818CF8'}`,
                backgroundColor: 'rgba(129, 140, 248, 0.16)',
                fontWeight: 900,
                color: revealSolution ? '#00E676' : '#FFFFFF',
              }}
            >
              x = {revealSolution ? ans : '?'}
            </div>
            <span style={{ fontWeight: 900, color: '#94A3B8' }}>+</span>
            <div
              style={{
                padding: '0.55rem 0.9rem',
                borderRadius: '10px',
                border: '1.5px solid rgba(148, 163, 184, 0.4)',
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                fontWeight: 800,
                color: '#CBD5E1',
              }}
            >
              {known}
            </div>
            <span style={{ fontWeight: 900, color: '#94A3B8' }}>=</span>
            <div
              style={{
                padding: '0.55rem 0.9rem',
                borderRadius: '10px',
                border: '1.5px solid #00F0FF',
                backgroundColor: 'rgba(0, 240, 255, 0.14)',
                fontWeight: 900,
                color: '#00F0FF',
              }}
            >
              {total}
            </div>
          </div>
        );
      }

      // py-14: Two-Step Unlock (a² + b² = c²)
      case 'py-14': {
        const b2 = nums[0] ?? 16;
        const c2 = nums[1] ?? 25;
        const a2 = Math.max(0, c2 - b2);
        const a = Math.round(Math.sqrt(a2));
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div
              style={{
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: '1.5px solid #818CF8',
                fontSize: '0.84rem',
                fontWeight: 800,
                color: '#C7D2FE',
              }}
            >
              1. {c2} − {b2} = {revealSolution ? a2 : '?'}
            </div>
            <span style={{ color: '#00F0FF', fontWeight: 900 }}>→</span>
            <div
              style={{
                padding: '0.55rem 0.85rem',
                borderRadius: '10px',
                backgroundColor: revealSolution ? 'rgba(0, 230, 118, 0.16)' : 'rgba(15, 23, 42, 0.9)',
                border: `1.5px solid ${revealSolution ? '#00E676' : '#FFB800'}`,
                fontSize: '0.84rem',
                fontWeight: 900,
                color: revealSolution ? '#00E676' : '#FFB800',
              }}
            >
              2. √{revealSolution ? a2 : '?'} = {revealSolution ? a : '?'}
            </div>
          </div>
        );
      }

      // py-23: 90°-Alibi-Test (a, b, c sides)
      case 'py-23': {
        const a = nums[0] ?? 3;
        const b = nums[1] ?? 4;
        const c = nums[2] ?? 5;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            <svg width="160" height="110" viewBox="0 0 160 110" role="img" aria-label="Dreieck Prüfer">
              <polygon points="28,88 28,20 132,88" fill="rgba(255, 46, 147, 0.12)" stroke="#FF2E93" strokeWidth={2.2} />
              <text x={16} y={56} fontSize={12} fontWeight={800} fill="#00F0FF">{a}</text>
              <text x={78} y={103} fontSize={12} fontWeight={800} fill="#00F0FF">{b}</text>
              <text x={90} y={46} fontSize={12} fontWeight={800} fill="#FFB800">{c}</text>
            </svg>
            <div
              style={{
                padding: '0.55rem 0.9rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: '1.5px solid #FF2E93',
                fontSize: '0.85rem',
                fontWeight: 800,
                color: '#F8FAFC',
              }}
            >
              {a}² + {b}² ≟ {c}²
            </div>
          </div>
        );
      }

      // py-25: Heist-Phone Precision (√n rounded to 1 decimal)
      case 'py-25': {
        const n = nums[0] ?? 10;
        const rounded = (Math.round(Math.sqrt(n) * 10) / 10).toFixed(1).replace('.', ',');
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
            <div
              style={{
                padding: '0.75rem 1.2rem',
                borderRadius: '14px',
                backgroundColor: '#060814',
                border: '2px solid #FFB800',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.06em' }}>
                SIGNAL DECODER (1 NACHKOMMASTELLE)
              </span>
              <span style={{ fontSize: '1.5rem', fontWeight: 900, color: revealSolution ? '#00E676' : '#00F0FF' }}>
                √{n} ≈ {revealSolution ? rounded : '?,?'}
              </span>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const body = renderSceneBody();
  if (!body) return null;

  return (
    <div className="vice-scene-frame" data-testid={`vice-scene-${effectiveStepId}`}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.55rem',
          fontSize: '0.7rem',
          fontWeight: 900,
          letterSpacing: '0.07em',
          color: isSolved ? (isCorrect ? '#00E676' : '#FFB800') : '#00F0FF',
        }}
      >
        <span>{meta.sceneBadge}</span>
        <span>{isSolved ? (isCorrect ? 'LOCKED IN ✓' : 'RECALIBRATED') : 'LIVE HUD'}</span>
      </div>
      {body}
    </div>
  );
};
