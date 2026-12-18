import React, { useState, useMemo } from 'react';
import { Sparkles, RefreshCw, CheckCircle2, XCircle, Eye, EyeOff, Plus, Minus, HelpCircle, Award } from 'lucide-react';
import type { AbacusRowConfig, AbacusQuizState } from '../../types/conceptLab';

const DEFAULT_PALETTE = [
  { color: '#EF4444', label: 'Einer (1er)', placeValue: 1, power: 0 },
  { color: '#3B82F6', label: 'Zehner (10er)', placeValue: 10, power: 1 },
  { color: '#10B981', label: 'Hunderter (100er)', placeValue: 100, power: 2 },
  { color: '#F59E0B', label: 'Tausender (1.000er)', placeValue: 1000, power: 3 },
  { color: '#8B5CF6', label: 'Zehntausender (10.000er)', placeValue: 10000, power: 4 },
  { color: '#EC4899', label: 'Hunderttausender (100.000er)', placeValue: 100000, power: 5 },
];

export const VirtualAbacusLab: React.FC = () => {
  const [rowCount, setRowCount] = useState<number>(3); // Default 3 rows (Einer, Zehner, Hunderter)
  const [rows, setRows] = useState<AbacusRowConfig[]>([
    { id: 'row-0', placeValue: 1, power: 0, label: 'Einer (1er)', color: '#EF4444', activeCount: 4, totalBeads: 10 },
    { id: 'row-1', placeValue: 10, power: 1, label: 'Zehner (10er)', color: '#3B82F6', activeCount: 2, totalBeads: 10 },
    { id: 'row-2', placeValue: 100, power: 2, label: 'Hunderter (100er)', color: '#10B981', activeCount: 1, totalBeads: 10 },
  ]);

  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [showLiveValue, setShowLiveValue] = useState<boolean>(true);
  const [quizState, setQuizState] = useState<AbacusQuizState>({
    rowAnswers: {},
    totalAnswer: '',
    isSubmitted: false,
    rowResults: {},
    totalResult: null,
  });

  // Keep rows synchronized when row count changes
  const handleRowCountChange = (newCount: number) => {
    const clamped = Math.max(1, Math.min(6, newCount));
    setRowCount(clamped);

    setRows(prev => {
      const nextRows: AbacusRowConfig[] = [];
      for (let i = 0; i < clamped; i++) {
        const existing = prev[i];
        if (existing) {
          nextRows.push(existing);
        } else {
          const preset = DEFAULT_PALETTE[i] || {
            color: '#6366F1',
            label: `Stufe ${i + 1} (10^${i})`,
            placeValue: Math.pow(10, i),
            power: i,
          };
          nextRows.push({
            id: `row-${i}`,
            placeValue: preset.placeValue,
            power: preset.power,
            label: preset.label,
            color: preset.color,
            activeCount: 0,
            totalBeads: 10,
          });
        }
      }
      return nextRows;
    });

    // Reset quiz answers
    setQuizState({
      rowAnswers: {},
      totalAnswer: '',
      isSubmitted: false,
      rowResults: {},
      totalResult: null,
    });
  };

  const handleRowLabelChange = (index: number, newLabel: string) => {
    setRows(prev => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], label: newLabel };
      }
      return copy;
    });
  };

  const handleRowColorChange = (index: number, newColor: string) => {
    setRows(prev => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], color: newColor };
      }
      return copy;
    });
  };

  const handleBeadClick = (rowIndex: number, beadIndex: number) => {
    setRows(prev => {
      const copy = [...prev];
      const row = copy[rowIndex];
      if (!row) return prev;

      // beadIndex is 0 to totalBeads - 1
      // If clicking bead `k`:
      // If clicked bead was inactive (>= activeCount), make all beads up to beadIndex active: new activeCount = beadIndex + 1
      // If clicked bead was active (< activeCount), reduce active beads to beadIndex
      const newActive = beadIndex < row.activeCount ? beadIndex : beadIndex + 1;
      copy[rowIndex] = { ...row, activeCount: newActive };
      return copy;
    });

    if (mode === 'quiz') {
      setQuizState(q => ({ ...q, isSubmitted: false, rowResults: {}, totalResult: null }));
    }
  };

  const handleResetBeads = () => {
    setRows(prev => prev.map(r => ({ ...r, activeCount: 0 })));
    setQuizState({
      rowAnswers: {},
      totalAnswer: '',
      isSubmitted: false,
      rowResults: {},
      totalResult: null,
    });
  };

  const handleRandomizeChallenge = () => {
    setRows(prev =>
      prev.map(r => ({
        ...r,
        activeCount: Math.floor(Math.random() * 10),
      }))
    );
    setQuizState({
      rowAnswers: {},
      totalAnswer: '',
      isSubmitted: false,
      rowResults: {},
      totalResult: null,
    });
  };

  // Calculate totals
  const rowCalculations = useMemo(() => {
    return rows.map(r => ({
      ...r,
      rowSum: r.activeCount * r.placeValue,
    }));
  }, [rows]);

  const totalSum = useMemo(() => {
    return rowCalculations.reduce((acc, r) => acc + r.rowSum, 0);
  }, [rowCalculations]);

  // Quiz submission & validation
  const handleCheckQuiz = () => {
    const rowResults: Record<string, boolean> = {};
    let allRowsCorrect = true;

    rows.forEach(r => {
      const expected = r.activeCount * r.placeValue;
      const userVal = parseInt(quizState.rowAnswers[r.id]?.trim() || '', 10);
      const isCorrect = userVal === expected;
      rowResults[r.id] = isCorrect;
      if (!isCorrect) allRowsCorrect = false;
    });

    const expectedTotal = totalSum;
    const userTotalVal = parseInt(quizState.totalAnswer.trim() || '', 10);
    const isTotalCorrect = userTotalVal === expectedTotal;

    setQuizState(prev => ({
      ...prev,
      isSubmitted: true,
      rowResults,
      totalResult: isTotalCorrect && allRowsCorrect,
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Control Header & Config */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🧮</span> Interaktiver Abakus (Stellenwert-Tafel)
            </h3>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Kugeln pro Reihe anklicken, um Zahlen aufzubauen, Stellenwerte zu begreifen und Rätsel zu lösen.
            </p>
          </div>

          {/* Mode Switcher */}
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn ${mode === 'explore' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('explore')}
              style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
            >
              <Eye size={16} />
              Erkunden & Aufdecken
            </button>
            <button
              type="button"
              className={`btn ${mode === 'quiz' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setMode('quiz');
                setShowLiveValue(false);
              }}
              style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
            >
              <Award size={16} />
              Prüfen & Rätsel
            </button>
          </div>
        </div>

        {/* Row count & Quick Actions */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '1.25rem',
          paddingTop: '1rem',
          borderTop: '1px solid var(--border)',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Anzahl Reihen:</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleRowCountChange(rowCount - 1)}
                disabled={rowCount <= 1}
                style={{ padding: '0.3rem 0.6rem' }}
                title="Reihe entfernen"
              >
                <Minus size={14} />
              </button>
              <span style={{ fontWeight: 700, minWidth: '1.5rem', textAlign: 'center' }}>{rowCount}</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleRowCountChange(rowCount + 1)}
                disabled={rowCount >= 6}
                style={{ padding: '0.3rem 0.6rem' }}
                title="Reihe hinzufügen (bis zu 6 Stellen)"
              >
                <Plus size={14} />
              </button>
            </div>

            {mode === 'explore' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowLiveValue(!showLiveValue)}
                style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
              >
                {showLiveValue ? <EyeOff size={15} /> : <Eye size={15} />}
                {showLiveValue ? 'Werte verbergen' : 'Werte aufdecken'}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRandomizeChallenge}
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            >
              <Sparkles size={15} color="#D97706" />
              Zufallszahl stellen
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetBeads}
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            >
              <RefreshCw size={15} />
              Kugeln zurücksetzen
            </button>
          </div>
        </div>
      </div>

      {/* Color Code Legend & Row Setup (Displayed in Advance) */}
      <div className="card" style={{ padding: '1.25rem', backgroundColor: 'var(--surface)' }}>
        <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <HelpCircle size={16} color="var(--primary)" />
          Farb-Code & Stellenwert-Legende
        </h4>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.75rem'
        }}>
          {rows.map((row, idx) => (
            <div
              key={row.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                backgroundColor: 'var(--bg-color)',
                padding: '0.5rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                borderLeft: `5px solid ${row.color}`,
              }}
            >
              <input
                type="color"
                value={row.color}
                onChange={(e) => handleRowColorChange(idx, e.target.value)}
                style={{
                  width: '24px',
                  height: '24px',
                  border: 'none',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  padding: 0,
                  backgroundColor: 'transparent',
                }}
                title="Farbe ändern"
              />
              <div style={{ flex: 1 }}>
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => handleRowLabelChange(idx, e.target.value)}
                  style={{
                    width: '100%',
                    border: '1px solid transparent',
                    background: 'transparent',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    color: 'var(--text-main)',
                    borderRadius: '4px',
                    padding: '0.1rem 0.3rem',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = 'var(--border)')}
                  onBlur={(e) => (e.target.style.borderColor = 'transparent')}
                  title="Klicke um Bezeichnung zu bearbeiten"
                />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Wert pro Kugel: <strong>{row.placeValue.toLocaleString('de-DE')}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Physical / Visual Abacus Frame */}
      <div
        className="card"
        style={{
          padding: '2rem 1.5rem',
          backgroundColor: '#451A03', // Deep wood frame
          backgroundImage: 'linear-gradient(180deg, #78350F 0%, #451A03 100%)',
          borderRadius: '16px',
          boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.5), 0 10px 25px -5px rgba(0,0,0,0.3)',
          border: '4px solid #92400E',
          color: '#FEF3C7',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', padding: '0 0.5rem', opacity: 0.85, fontSize: '0.85rem' }}>
          <span>⬅️ Inaktive Seite (Ruheposition)</span>
          <span style={{ fontWeight: 700, letterSpacing: '0.05em' }}>ABAKUS-ZÄHLRAHMEN</span>
          <span>Aktive Seite (Gezählt) ➡️</span>
        </div>

        {/* Abacus Rows (Rendered top-to-bottom: highest place value at top, or bottom? Standard is highest on top) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {[...rows].reverse().map((row) => {
            const originalIndex = rows.findIndex(r => r.id === row.id);
            return (
              <div
                key={row.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  position: 'relative',
                }}
              >
                {/* Row Header Label */}
                <div style={{
                  minWidth: '130px',
                  backgroundColor: 'rgba(0, 0, 0, 0.4)',
                  padding: '0.4rem 0.6rem',
                  borderRadius: '6px',
                  borderLeft: `4px solid ${row.color}`,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#FFFFFF',
                }}>
                  {row.label}
                </div>

                {/* Metallic Rod & Sliding Beads */}
                <div
                  style={{
                    flex: 1,
                    position: 'relative',
                    height: '52px',
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: 'rgba(0, 0, 0, 0.25)',
                    borderRadius: '8px',
                    padding: '0 10px',
                  }}
                >
                  {/* Metal Wire Rod */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '8px',
                      right: '8px',
                      height: '6px',
                      backgroundColor: '#94A3B8',
                      backgroundImage: 'linear-gradient(180deg, #CBD5E1 0%, #64748B 100%)',
                      borderRadius: '3px',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
                      zIndex: 1,
                    }}
                  />

                  {/* Beads Area (10 Beads) */}
                  <div style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    width: '100%',
                  }}>
                    {/* Inactive Beads (Left) */}
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {Array.from({ length: row.totalBeads - row.activeCount }).map((_, idx) => {
                        const beadIdx = row.activeCount + idx;
                        return (
                          <button
                            key={`inactive-${idx}`}
                            type="button"
                            onClick={() => handleBeadClick(originalIndex, beadIdx)}
                            aria-label={`${row.label} Kugel ${beadIdx + 1} aktivieren`}
                            style={{
                              width: '32px',
                              height: '42px',
                              borderRadius: '50% / 35%',
                              backgroundColor: row.color,
                              backgroundImage: `radial-gradient(circle at 30% 30%, #FFFFFF 0%, ${row.color} 60%, rgba(0,0,0,0.5) 100%)`,
                              border: '1px solid rgba(0,0,0,0.3)',
                              boxShadow: '2px 4px 6px rgba(0,0,0,0.4)',
                              cursor: 'pointer',
                              opacity: 0.65,
                              transform: 'scale(0.96)',
                              transition: 'transform 0.15s ease, opacity 0.15s ease',
                              padding: 0,
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.opacity = '1';
                              e.currentTarget.style.transform = 'scale(1.05)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.opacity = '0.65';
                              e.currentTarget.style.transform = 'scale(0.96)';
                            }}
                          />
                        );
                      })}
                    </div>

                    {/* Active Beads (Right) */}
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {Array.from({ length: row.activeCount }).map((_, idx) => {
                        return (
                          <button
                            key={`active-${idx}`}
                            type="button"
                            onClick={() => handleBeadClick(originalIndex, idx)}
                            aria-label={`${row.label} Kugel ${idx + 1} zurückschieben`}
                            style={{
                              width: '32px',
                              height: '42px',
                              borderRadius: '50% / 35%',
                              backgroundColor: row.color,
                              backgroundImage: `radial-gradient(circle at 30% 30%, #FFFFFF 0%, ${row.color} 55%, rgba(0,0,0,0.6) 100%)`,
                              border: '1.5px solid rgba(255,255,255,0.4)',
                              boxShadow: '0 0 10px rgba(255,255,255,0.3), 2px 4px 8px rgba(0,0,0,0.5)',
                              cursor: 'pointer',
                              opacity: 1,
                              transform: 'scale(1.02)',
                              transition: 'transform 0.15s ease',
                              padding: 0,
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'scale(1.1)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'scale(1.02)';
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row Active Bead Count Badge */}
                <div style={{
                  minWidth: '70px',
                  textAlign: 'center',
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  padding: '0.4rem 0.6rem',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}>
                  {row.activeCount} <span style={{ fontSize: '0.75rem', opacity: 0.75 }}>/ 10</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Exploration & Live Value Breakdown */}
      {mode === 'explore' && showLiveValue && (
        <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
          <h4 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>📊</span> Dargestellter Wert (Zehnersystem)
          </h4>

          {/* Row By Row calculation */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
            {rowCalculations.map((row) => (
              <div
                key={row.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem 0.75rem',
                  backgroundColor: 'var(--bg-color)',
                  borderRadius: 'var(--radius-md)',
                  borderLeft: `4px solid ${row.color}`,
                  fontSize: '0.95rem',
                }}
              >
                <div style={{ fontWeight: 600 }}>
                  {row.label}:
                </div>
                <div style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                  {row.activeCount} × {row.placeValue.toLocaleString('de-DE')} = <span style={{ color: 'var(--primary)' }}>{row.rowSum.toLocaleString('de-DE')}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Total Sum Display */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.25rem',
            backgroundColor: '#EEF2FF',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid #C7D2FE',
          }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#4338CA', textTransform: 'uppercase' }}>
                Gesamtsumme (Arabische / Dezimale Zahl)
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#312E81' }}>
                {totalSum.toLocaleString('de-DE')}
              </div>
            </div>

            <div style={{ textAlign: 'right', fontSize: '0.9rem', color: '#4F46E5' }}>
              {rowCalculations.map(r => r.rowSum.toLocaleString('de-DE')).filter(s => s !== '0').join(' + ') || '0'}
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Quiz & Validation Challenge */}
      {mode === 'quiz' && (
        <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🎯</span> Abakus-Rätsel: Welche Zahl ist eingestellt?
            </h4>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Trage den Wert jeder Reihe und die Gesamtsumme ein!
            </span>
          </div>

          {/* Row Answer Inputs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
            {rows.map((row) => {
              const isCorrect = quizState.isSubmitted ? quizState.rowResults[row.id] : null;
              return (
                <div
                  key={row.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.6rem 0.9rem',
                    backgroundColor: 'var(--bg-color)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: `4px solid ${row.color}`,
                  }}
                >
                  <label htmlFor={`quiz-${row.id}`} style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                    Wert der Reihe ({row.label}):
                  </label>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      id={`quiz-${row.id}`}
                      type="number"
                      placeholder={`z.B. ${row.placeValue}`}
                      value={quizState.rowAnswers[row.id] || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQuizState(prev => ({
                          ...prev,
                          rowAnswers: { ...prev.rowAnswers, [row.id]: val },
                          isSubmitted: false,
                        }));
                      }}
                      style={{
                        padding: '0.4rem 0.6rem',
                        width: '120px',
                        borderRadius: 'var(--radius-md)',
                        border: isCorrect === true
                          ? '2px solid #10B981'
                          : isCorrect === false
                            ? '2px solid #EF4444'
                            : '1px solid var(--border)',
                        backgroundColor: isCorrect === true ? '#ECFDF5' : isCorrect === false ? '#FEF2F2' : 'var(--surface)',
                        fontWeight: 700,
                        fontSize: '0.95rem',
                      }}
                    />

                    {isCorrect === true && <CheckCircle2 size={20} color="#10B981" title="Richtig!" />}
                    {isCorrect === false && <XCircle size={20} color="#EF4444" title={`Falsch! Richtig wäre: ${row.activeCount * row.placeValue}`} />}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Grand Total Input */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1rem',
            backgroundColor: '#F8FAFC',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid var(--border)',
            marginBottom: '1.25rem',
          }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1rem' }}>Gesamte Zahl (Summe):</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Alle Stellenwerte zusammengezählt</div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="number"
                placeholder="Gesamtsumme"
                value={quizState.totalAnswer}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuizState(prev => ({
                    ...prev,
                    totalAnswer: val,
                    isSubmitted: false,
                  }));
                }}
                style={{
                  padding: '0.5rem 0.75rem',
                  width: '150px',
                  borderRadius: 'var(--radius-md)',
                  border: quizState.isSubmitted
                    ? (quizState.totalResult ? '2px solid #10B981' : '2px solid #EF4444')
                    : '1px solid var(--border)',
                  backgroundColor: quizState.isSubmitted
                    ? (quizState.totalResult ? '#ECFDF5' : '#FEF2F2')
                    : 'var(--surface)',
                  fontWeight: 800,
                  fontSize: '1.1rem',
                }}
              />

              {quizState.isSubmitted && (
                quizState.totalResult ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#10B981', fontWeight: 700 }}>
                    <CheckCircle2 size={24} color="#10B981" />
                    <span>Hervorragend!</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#EF4444', fontWeight: 700 }}>
                    <XCircle size={24} color="#EF4444" />
                    <span>Prüfen!</span>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                // Auto-fill solution
                const autoRows: Record<string, string> = {};
                rows.forEach(r => {
                  autoRows[r.id] = (r.activeCount * r.placeValue).toString();
                });
                setQuizState({
                  rowAnswers: autoRows,
                  totalAnswer: totalSum.toString(),
                  isSubmitted: true,
                  rowResults: rows.reduce((acc, r) => ({ ...acc, [r.id]: true }), {}),
                  totalResult: true,
                });
              }}
            >
              <Eye size={16} />
              Lösung anzeigen
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCheckQuiz}
            >
              <CheckCircle2 size={18} />
              Antworten überprüfen
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VirtualAbacusLab;
