import React from 'react';
import type { VisualAid } from '../../microsteps/types';

interface VisualAidRendererProps {
  aid: VisualAid;
  theme?: 'light' | 'vice';
  abstractMode?: boolean;
}

export const VisualAidRenderer: React.FC<VisualAidRendererProps> = ({
  aid,
  theme = 'light',
  abstractMode = false,
}) => {
  const isVice = theme === 'vice';
  const cardBg = isVice ? '#0D1024' : '#F8FAFC';
  const cardBorder = isVice ? '1px solid rgba(0, 240, 255, 0.28)' : '1px solid #E2E8F0';
  const surfaceInner = isVice ? '#151936' : '#FFFFFF';
  const textPrimary = isVice ? '#F8FAFC' : '#0F172A';
  const textSecondary = isVice ? '#CBD5E1' : '#475569';
  const strokeMain = isVice ? '#94A3B8' : '#334155';
  const cyanAccent = isVice ? '#00F0FF' : '#0284C7';
  const pinkAccent = isVice ? '#FF2E93' : '#EC4899';
  const greenAccent = isVice ? '#00E676' : '#10B981';
  const goldAccent = isVice ? '#FFB800' : '#D97706';

  switch (aid.type) {
    case 'dots': {
      const groupSize = aid.groupSize ?? 5;
      const topRow = Math.min(aid.count, groupSize);
      const bottomRow = Math.max(0, aid.count - groupSize);
      return (
        <div
          aria-label={`${aid.count} Punkte`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '1rem 1.25rem',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            {Array.from({ length: topRow }).map((_, idx) => (
              <span
                key={`t-${idx}`}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  backgroundColor: '#0EA5E9',
                  display: 'inline-block',
                }}
              />
            ))}
          </div>
          {bottomRow > 0 && (
            <div style={{ display: 'flex', gap: '0.65rem' }}>
              {Array.from({ length: bottomRow }).map((_, idx) => (
                <span
                  key={`b-${idx}`}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    backgroundColor: '#38BDF8',
                    display: 'inline-block',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'dot_addition': {
      return (
        <div
          aria-label={`${aid.left} Punkte plus ${aid.right} Punkte`}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            padding: '1rem 1.25rem',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', maxWidth: 180 }}>
            {Array.from({ length: aid.left }).map((_, idx) => (
              <span
                key={`l-${idx}`}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  backgroundColor: '#0EA5E9',
                  display: 'inline-block',
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: '1.6rem', fontWeight: 700, color: '#64748B' }}>+</span>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', maxWidth: 180 }}>
            {Array.from({ length: aid.right }).map((_, idx) => (
              <span
                key={`r-${idx}`}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  backgroundColor: '#10B981',
                  display: 'inline-block',
                }}
              />
            ))}
          </div>
        </div>
      );
    }

    case 'dot_subtraction': {
      return (
        <div
          aria-label={`${aid.total} Punkte, davon ${aid.remove} durchgestrichen`}
          style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem',
            padding: '1rem 1.25rem',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
          }}
        >
          {Array.from({ length: aid.total }).map((_, idx) => {
            const isRemoved = idx >= aid.total - aid.remove;
            return (
              <span
                key={`s-${idx}`}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  backgroundColor: isRemoved ? '#E2E8F0' : '#0EA5E9',
                  border: isRemoved ? '2px dashed #94A3B8' : '2px solid #0284C7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748B',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                {isRemoved ? '×' : ''}
              </span>
            );
          })}
        </div>
      );
    }

    case 'ten_frame': {
      return (
        <div
          aria-label={`Zehnerfeld mit ${aid.filled} ausgefüllten Feldern`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 42px)',
            gap: '6px',
            padding: '0.9rem',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
            width: 'fit-content',
            margin: '0 auto',
          }}
        >
          {Array.from({ length: 10 }).map((_, idx) => {
            const filled = idx < aid.filled;
            return (
              <div
                key={`tf-${idx}`}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '8px',
                  border: '2px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {filled && (
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      );
    }

    case 'place_value': {
      return (
        <div
          aria-label={`${aid.tens} Zehnerstangen und ${aid.ones} Einerwürfel`}
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: '1.75rem',
            flexWrap: 'wrap',
            padding: '1rem 1.5rem',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'flex-end' }}>
              {Array.from({ length: aid.tens }).map((_, idx) => (
                <div
                  key={`ten-${idx}`}
                  style={{
                    width: 18,
                    height: 80,
                    borderRadius: '4px',
                    backgroundColor: '#0EA5E9',
                    border: '1px solid #0284C7',
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
              {aid.tens} Zehner
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 18px)',
                gap: '5px',
                minHeight: 80,
                alignContent: 'end',
              }}
            >
              {Array.from({ length: aid.ones }).map((_, idx) => (
                <div
                  key={`one-${idx}`}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '4px',
                    backgroundColor: '#F59E0B',
                    border: '1px solid #D97706',
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
              {aid.ones} Einer
            </span>
          </div>
        </div>
      );
    }

    case 'number_line': {
      const span = Math.max(1, aid.max - aid.min);
      const width = 460;
      const padX = 28;
      const innerW = width - padX * 2;
      const toX = (val: number) => padX + ((val - aid.min) / span) * innerW;
      const tickStep = span <= 16 ? 1 : 2;
      const ticks: number[] = [];
      for (let v = aid.min; v <= aid.max; v += tickStep) {
        ticks.push(v);
      }

      const startX = aid.jumpFrom !== undefined ? toX(aid.jumpFrom) : null;
      const dir = (aid.jumpBy ?? 0) >= 0 ? 1 : -1;
      const arrowLen = 38;
      const arrowEndX =
        startX !== null
          ? Math.max(padX + 8, Math.min(width - padX - 8, startX + dir * arrowLen))
          : null;

      return (
        <div
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
            overflowX: 'auto',
          }}
        >
          <svg
            viewBox={`0 0 ${width} 92`}
            style={{ width: '100%', maxWidth: 480, height: 'auto', display: 'block', margin: '0 auto' }}
            role="img"
            aria-label={`Zahlenstrahl von ${aid.min} bis ${aid.max}`}
          >
            {/* Base line */}
            <line x1={padX} y1={56} x2={width - padX} y2={56} stroke={strokeMain} strokeWidth={2.5} />

            {/* Ticks */}
            {ticks.map((v) => {
              const x = toX(v);
              const isZero = v === 0;
              const isHighlighted = aid.highlight === v || aid.jumpFrom === v;
              return (
                <g key={v}>
                  <line
                    x1={x}
                    y1={isZero ? 46 : 50}
                    x2={x}
                    y2={isZero ? 66 : 62}
                    stroke={isHighlighted ? cyanAccent : isZero ? textPrimary : '#64748B'}
                    strokeWidth={isHighlighted || isZero ? 2.5 : 1.5}
                  />
                  <text
                    x={x}
                    y={80}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={isHighlighted || isZero ? 700 : 500}
                    fill={isHighlighted ? cyanAccent : textSecondary}
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {/* Highlight dot */}
            {aid.highlight !== undefined && (
              <circle cx={toX(aid.highlight)} cy={56} r={6} fill={cyanAccent} />
            )}

            {/* Direction arrow only (never lands on the destination tick so the answer cannot be read off) */}
            {startX !== null && arrowEndX !== null && aid.jumpBy !== undefined && (
              <g data-testid="number-line-direction">
                <circle cx={startX} cy={56} r={5.5} fill={cyanAccent} />
                <line
                  x1={startX}
                  y1={30}
                  x2={arrowEndX}
                  y2={30}
                  stroke={aid.jumpBy >= 0 ? greenAccent : goldAccent}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <polygon
                  points={
                    dir > 0
                      ? `${arrowEndX + 2},30 ${arrowEndX - 6},25 ${arrowEndX - 6},35`
                      : `${arrowEndX - 2},30 ${arrowEndX + 6},25 ${arrowEndX + 6},35`
                  }
                  fill={aid.jumpBy >= 0 ? greenAccent : goldAccent}
                />
                <text
                  x={(startX + arrowEndX) / 2}
                  y={18}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={700}
                  fill={aid.jumpBy >= 0 ? greenAccent : goldAccent}
                >
                  {aid.jumpBy >= 0 ? `+${aid.jumpBy}` : `${aid.jumpBy}`}
                  {aid.unit ? ` ${aid.unit}` : ''}
                </text>
              </g>
            )}
          </svg>
        </div>
      );
    }

    case 'dot_grid': {
      if (abstractMode) {
        return (
          <div
            data-testid="dot-grid-abstract"
            aria-label={`Punktefeld: ${aid.rows} Reihen mal ${aid.cols} Punkte`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.1rem 1.35rem',
              backgroundColor: cardBg,
              borderRadius: '14px',
              border: cardBorder,
            }}
          >
            <div
              style={{
                padding: '0.75rem 1.15rem',
                borderRadius: '10px',
                backgroundColor: surfaceInner,
                border: `2px dashed ${cyanAccent}`,
                color: textPrimary,
                fontSize: '0.96rem',
                fontWeight: 800,
              }}
            >
              {aid.rows} Reihen × {aid.cols} Punkte = ?
            </div>
          </div>
        );
      }
      return (
        <div
          data-testid="dot-grid-cells"
          aria-label={`Punktefeld: ${aid.rows} Reihen mit je ${aid.cols} Punkten`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '1rem 1.25rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
          }}
        >
          {Array.from({ length: aid.rows }).map((_, r) => (
            <div key={`row-${r}`} style={{ display: 'flex', gap: '0.5rem' }}>
              {Array.from({ length: aid.cols }).map((__, c) => (
                <span
                  key={`cell-${r}-${c}`}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    backgroundColor: isVice ? (r % 2 === 0 ? cyanAccent : pinkAccent) : (r % 2 === 0 ? '#6366F1' : '#818CF8'),
                    display: 'inline-block',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      );
    }

    case 'fraction_bar': {
      return (
        <div
          aria-label={`Bruchbalken mit ${aid.numerator} von ${aid.denominator} markierten Teilen`}
          style={{
            display: 'flex',
            width: '100%',
            maxWidth: 380,
            height: 46,
            margin: '0 auto',
            borderRadius: '10px',
            overflow: 'hidden',
            border: '2px solid #334155',
            backgroundColor: '#FFFFFF',
          }}
        >
          {Array.from({ length: aid.denominator }).map((_, idx) => (
            <div
              key={`frac-${idx}`}
              style={{
                flex: 1,
                backgroundColor: idx < aid.numerator ? '#EC4899' : '#F8FAFC',
                borderRight: idx < aid.denominator - 1 ? '2px solid #334155' : 'none',
              }}
            />
          ))}
        </div>
      );
    }

    case 'rectangle': {
      const boxW = Math.min(220, Math.max(110, aid.width * 24));
      const boxH = Math.min(130, Math.max(66, aid.height * 22));
      return (
        <div
          aria-label={`Rechteck ${aid.width} ${aid.unit} mal ${aid.height} ${aid.unit}`}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '1rem',
            backgroundColor: '#F8FAFC',
            borderRadius: '14px',
            border: '1px solid #E2E8F0',
          }}
        >
          <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1E293B' }}>
            {aid.width} {aid.unit}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: boxW,
                height: boxH,
                backgroundColor: aid.ask === 'area' ? '#DBEAFE' : '#FFFFFF',
                border: aid.ask === 'perimeter' ? '4px solid #EF4444' : '2.5px solid #2563EB',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#1E3A8A',
                fontWeight: 700,
                fontSize: '0.95rem',
              }}
            >
              {aid.ask === 'area' ? 'Fläche A = ?' : 'Umfang u = ?'}
            </div>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1E293B' }}>
              {aid.height} {aid.unit}
            </span>
          </div>
        </div>
      );
    }

    case 'square_grid': {
      const cellSize = aid.side <= 5 ? 24 : 18;
      const ariaText =
        aid.ask === 'side'
          ? `Quadrat mit Fläche ${aid.side * aid.side}`
          : `Quadrat mit Seitenlänge ${aid.side}`;
      if (abstractMode) {
        return (
          <div
            aria-label={ariaText}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '1rem 1.25rem',
              backgroundColor: cardBg,
              borderRadius: '14px',
              border: cardBorder,
            }}
          >
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: cyanAccent }}>
              {aid.ask === 'area'
                ? `Seitenlänge: ${aid.side} · ${aid.side}`
                : `Fläche: ${aid.side * aid.side} Kästchen (Seite = ?)`}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: aid.ask === 'side' ? goldAccent : cyanAccent }}>
                {aid.ask === 'side' ? '?' : aid.side}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div
                  data-testid="square-grid-abstract"
                  style={{
                    width: 112,
                    height: 112,
                    backgroundColor: surfaceInner,
                    border: `2px solid ${aid.ask === 'side' ? pinkAccent : cyanAccent}`,
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.15rem',
                    fontWeight: 900,
                    color: textPrimary,
                  }}
                >
                  <span style={{ fontSize: '0.7rem', letterSpacing: '0.06em', color: textSecondary }}>
                    FLÄCHE
                  </span>
                  <span style={{ fontSize: '1.3rem', color: aid.ask === 'side' ? cyanAccent : goldAccent }}>
                    {aid.ask === 'side' ? aid.side * aid.side : '?'}
                  </span>
                </div>
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: aid.ask === 'side' ? goldAccent : cyanAccent }}>
                  {aid.ask === 'side' ? '?' : aid.side}
                </span>
              </div>
            </div>
          </div>
        );
      }
      return (
        <div
          aria-label={ariaText}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '1rem 1.25rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
          }}
        >
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: cyanAccent }}>
            {aid.ask === 'area' ? `Seitenlänge: ${aid.side} · ${aid.side}` : `Fläche: ${aid.side * aid.side} Kästchen (Seite = ?)`}
          </div>
          <div
            data-testid="square-grid-cells"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${aid.side}, ${cellSize}px)`,
              gap: '3px',
              padding: '6px',
              backgroundColor: surfaceInner,
              border: `2px solid ${cyanAccent}`,
              borderRadius: '8px',
            }}
          >
            {Array.from({ length: aid.side * aid.side }).map((_, idx) => (
              <div
                key={`sq-${idx}`}
                style={{
                  width: cellSize,
                  height: cellSize,
                  backgroundColor: isVice
                    ? aid.ask === 'side'
                      ? 'rgba(255, 46, 147, 0.45)'
                      : 'rgba(0, 240, 255, 0.35)'
                    : aid.ask === 'side'
                      ? '#DBEAFE'
                      : '#BAE6FD',
                  borderRadius: '3px',
                }}
              />
            ))}
          </div>
        </div>
      );
    }

    case 'angle_check': {
      const cx = 75;
      const cy = 110;
      const len = 85;
      const rad = (aid.degrees * Math.PI) / 180;
      const x2 = cx + len * Math.cos(rad);
      const y2 = cy - len * Math.sin(rad);
      const isRight = aid.degrees === 90;
      return (
        <div
          aria-label={`Winkel mit ${aid.degrees} Grad`}
          style={{
            padding: '0.85rem 1.25rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <svg viewBox="0 0 200 135" style={{ width: 210, height: 140 }} role="img" aria-label="Winkel-Skizze">
            {/* Horizontal base ray */}
            <line x1={cx} y1={cy} x2={cx + len} y2={cy} stroke={textPrimary} strokeWidth={3} strokeLinecap="round" />
            {/* Second ray */}
            <line x1={cx} y1={cy} x2={x2} y2={y2} stroke={textPrimary} strokeWidth={3} strokeLinecap="round" />
            {abstractMode ? (
              <path
                data-testid="angle-check-abstract"
                d={`M ${cx + 26} ${cy} A 26 26 0 0 0 ${cx + 26 * Math.cos(rad)} ${cy - 26 * Math.sin(rad)}`}
                fill="none"
                stroke={strokeMain}
                strokeWidth={2}
              />
            ) : isRight ? (
              <g>
                <path
                  d={`M ${cx + 26} ${cy} A 26 26 0 0 0 ${cx} ${cy - 26}`}
                  fill={isVice ? 'rgba(0, 240, 255, 0.22)' : '#DBEAFE'}
                  fillOpacity={0.85}
                  stroke={cyanAccent}
                  strokeWidth={2}
                />
                <circle cx={cx + 10} cy={cy - 10} r={2.8} fill={cyanAccent} />
              </g>
            ) : (
              <path
                d={`M ${cx + 26} ${cy} A 26 26 0 0 0 ${cx + 26 * Math.cos(rad)} ${cy - 26 * Math.sin(rad)}`}
                fill="none"
                stroke={goldAccent}
                strokeWidth={2}
              />
            )}
            <circle cx={cx} cy={cy} r={3.5} fill={textPrimary} />
          </svg>
        </div>
      );
    }

    case 'right_triangle': {
      // Base right triangle with right angle at bottom-left (40, 125)
      // Top: (40, 35) -> vertical side = a
      // Right: (170, 125) -> horizontal side = b
      // Hypotenuse: (40, 35) to (170, 125) -> c
      const isRight = aid.isRight ?? true;
      const rot = aid.rotation ?? 0;
      const ax = 45;
      const ay = 35;
      const bx = isRight ? 45 : 85;
      const by = 125;
      const cx = 175;
      const cy = 125;

      // Rotated wrapper for SVG shape while keeping labels upright by positioning them cleanly
      const rad = (rot * Math.PI) / 180;
      const center = { x: 110, y: 82 };
      const rotatePt = (x: number, y: number) => {
        const dx = x - center.x;
        const dy = y - center.y;
        return {
          x: center.x + dx * Math.cos(rad) - dy * Math.sin(rad),
          y: center.y + dx * Math.sin(rad) + dy * Math.cos(rad),
        };
      };

      const pTop = rotatePt(ax, ay);
      const pCorner = rotatePt(bx, by);
      const pRight = rotatePt(cx, cy);

      const mid = (p1: { x: number; y: number }, p2: { x: number; y: number }, offset = 16) => {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        // Push label away from triangle centroid
        const gx = (pTop.x + pCorner.x + pRight.x) / 3;
        const gy = (pTop.y + pCorner.y + pRight.y) / 3;
        const vx = mx - gx;
        const vy = my - gy;
        const len = Math.hypot(vx, vy) || 1;
        return { x: mx + (vx / len) * offset, y: my + (vy / len) * offset };
      };

      const lblA = mid(pTop, pCorner, 18);
      const lblB = mid(pCorner, pRight, 18);
      const lblC = mid(pTop, pRight, 18);

      // Right angle marker direction vectors
      const u1 = { x: pTop.x - pCorner.x, y: pTop.y - pCorner.y };
      const u1Len = Math.hypot(u1.x, u1.y) || 1;
      const v1 = { x: (u1.x / u1Len) * 18, y: (u1.y / u1Len) * 18 };
      const u2 = { x: pRight.x - pCorner.x, y: pRight.y - pCorner.y };
      const u2Len = Math.hypot(u2.x, u2.y) || 1;
      const v2 = { x: (u2.x / u2Len) * 18, y: (u2.y / u2Len) * 18 };

      return (
        <div
          aria-label="Dreiecks-Skizze"
          style={{
            padding: '0.85rem 1.25rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <svg viewBox="0 0 230 165" style={{ width: 250, height: 175 }} role="img" aria-label="Rechtwinkliges Dreieck">
            <polygon
              points={`${pTop.x},${pTop.y} ${pCorner.x},${pCorner.y} ${pRight.x},${pRight.y}`}
              fill={surfaceInner}
              stroke={strokeMain}
              strokeWidth={2}
            />
            {/* Highlight individual sides if requested */}
            {aid.highlight === 'a' && (
              <line x1={pTop.x} y1={pTop.y} x2={pCorner.x} y2={pCorner.y} stroke={isVice ? pinkAccent : '#2563EB'} strokeWidth={4.5} />
            )}
            {aid.highlight === 'b' && (
              <line x1={pCorner.x} y1={pCorner.y} x2={pRight.x} y2={pRight.y} stroke={isVice ? pinkAccent : '#2563EB'} strokeWidth={4.5} />
            )}
            {aid.highlight === 'c' && (
              <line x1={pTop.x} y1={pTop.y} x2={pRight.x} y2={pRight.y} stroke={greenAccent} strokeWidth={4.5} />
            )}

            {/* Right angle symbol */}
            {isRight && (
              <g>
                <path
                  d={`M ${pCorner.x + v2.x} ${pCorner.y + v2.y} L ${pCorner.x + v1.x + v2.x} ${
                    pCorner.y + v1.y + v2.y
                  } L ${pCorner.x + v1.x} ${pCorner.y + v1.y}`}
                  fill={isVice ? 'rgba(0, 240, 255, 0.2)' : '#DBEAFE'}
                  fillOpacity={0.85}
                  stroke={cyanAccent}
                  strokeWidth={2}
                />
                <circle
                  cx={pCorner.x + (v1.x + v2.x) * 0.45}
                  cy={pCorner.y + (v1.y + v2.y) * 0.45}
                  r={2.5}
                  fill={cyanAccent}
                />
              </g>
            )}

            {/* Labels */}
            <text
              x={lblA.x}
              y={lblA.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={13}
              fontWeight={700}
              fill={aid.highlight === 'a' ? (isVice ? pinkAccent : '#1D4ED8') : textPrimary}
            >
              {aid.aLabel}
            </text>
            <text
              x={lblB.x}
              y={lblB.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={13}
              fontWeight={700}
              fill={aid.highlight === 'b' ? (isVice ? pinkAccent : '#1D4ED8') : textPrimary}
            >
              {aid.bLabel}
            </text>
            <text
              x={lblC.x}
              y={lblC.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={13}
              fontWeight={700}
              fill={aid.highlight === 'c' ? greenAccent : textPrimary}
            >
              {aid.cLabel}
            </text>
          </svg>
        </div>
      );
    }

    case 'pythagoras_squares': {
      const a2 = aid.a * aid.a;
      const b2 = aid.b * aid.b;
      const c2 = aid.c * aid.c;
      return (
        <div
          aria-label={`Pythagoras-Quadrate ${aid.hide === 'a2' ? '?' : a2} plus ${aid.hide === 'b2' ? '?' : b2} gleich ${aid.hide === 'c2' ? '?' : c2}`}
          style={{
            padding: '1rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: '10px',
              backgroundColor: isVice ? 'rgba(255, 46, 147, 0.16)' : '#FEE2E2',
              border: `2px solid ${isVice ? pinkAccent : '#EF4444'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: isVice ? '#FDA4AF' : '#991B1B',
              fontWeight: 800,
            }}
          >
            <span style={{ fontSize: '0.75rem' }}>a²</span>
            <span style={{ fontSize: '1.15rem' }}>{aid.hide === 'a2' ? '?' : a2}</span>
          </div>

          <span style={{ fontSize: '1.4rem', fontWeight: 800, color: textSecondary }}>+</span>

          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: '10px',
              backgroundColor: isVice ? 'rgba(0, 240, 255, 0.16)' : '#DBEAFE',
              border: `2px solid ${isVice ? cyanAccent : '#3B82F6'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: isVice ? '#A5F3FC' : '#1E40AF',
              fontWeight: 800,
            }}
          >
            <span style={{ fontSize: '0.75rem' }}>b²</span>
            <span style={{ fontSize: '1.15rem' }}>{aid.hide === 'b2' ? '?' : b2}</span>
          </div>

          <span style={{ fontSize: '1.4rem', fontWeight: 800, color: textSecondary }}>=</span>

          <div
            style={{
              width: 100,
              height: 100,
              borderRadius: '10px',
              backgroundColor: isVice ? 'rgba(0, 230, 118, 0.16)' : '#D1FAE5',
              border: `2px solid ${greenAccent}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: isVice ? '#6EE7B7' : '#065F46',
              fontWeight: 800,
            }}
          >
            <span style={{ fontSize: '0.75rem' }}>c²</span>
            <span style={{ fontSize: '1.25rem' }}>{aid.hide === 'c2' ? '?' : c2}</span>
          </div>
        </div>
      );
    }

    case 'ladder_wall': {
      return (
        <div
          aria-label="Skizze Leiter an Wand"
          style={{
            padding: '0.85rem 1.25rem',
            backgroundColor: cardBg,
            borderRadius: '14px',
            border: cardBorder,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <svg viewBox="0 0 240 155" style={{ width: 250, height: 165 }} role="img" aria-label="Wand, Boden und Leiter">
            {/* Wall */}
            <rect x={42} y={20} width={10} height={105} fill={isVice ? '#334155' : '#CBD5E1'} stroke={strokeMain} strokeWidth={1.5} />
            {/* Ground */}
            <line x1={25} y1={125} x2={215} y2={125} stroke={strokeMain} strokeWidth={3} />
            {/* Right angle at wall & ground */}
            <path d="M 52 109 L 68 109 L 68 125" fill={isVice ? 'rgba(0, 240, 255, 0.2)' : '#DBEAFE'} stroke={cyanAccent} strokeWidth={1.8} />
            {/* Ladder (hypotenuse) */}
            <line x1={52} y1={32} x2={175} y2={125} stroke={goldAccent} strokeWidth={4.5} strokeLinecap="round" />

            {/* Labels */}
            <text x={24} y={78} textAnchor="middle" fontSize={12} fontWeight={700} fill={textPrimary}>
              {aid.wallLabel}
            </text>
            <text x={115} y={144} textAnchor="middle" fontSize={12} fontWeight={700} fill={textPrimary}>
              {aid.groundLabel}
            </text>
            <text x={134} y={66} textAnchor="middle" fontSize={12} fontWeight={700} fill={goldAccent}>
              {aid.ladderLabel}
            </text>
          </svg>
        </div>
      );
    }
  }
};
