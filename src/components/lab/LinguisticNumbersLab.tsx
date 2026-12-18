import React, { useState } from 'react';
import { Sparkles, Calendar, Languages, ArrowRightLeft, Compass, RotateCw } from 'lucide-react';
import { deconstructNumber, DAYS_OF_WEEK, calculateDayModulo, BASE12_RELICS } from '../../utils/numberLinguistics';

const QUICK_NUMBERS = [
  { val: 11, label: '11 (Elf / Eleven)' },
  { val: 12, label: '12 (Zwölf / Twelve)' },
  { val: 21, label: '21 (Einundzwanzig)' },
  { val: 24, label: '24 (Vierundzwanzig)' },
  { val: 60, label: '60 (Sechzig / Babylon)' },
  { val: 77, label: '77 (Siebenundsiebzig)' },
  { val: 144, label: '144 (Gros / 12²)' },
  { val: 365, label: '365 (Jahrestage)' },
  { val: 1024, label: '1024 (2¹⁰)' },
];

export const LinguisticNumbersLab: React.FC = () => {
  const [selectedNumber, setSelectedNumber] = useState<number>(24);
  const [startDayIndex, setStartDayIndex] = useState<number>(0); // 0 = Montag
  const [dayOffset, setDayOffset] = useState<number>(23); // +23 days example

  const deconstruction = deconstructNumber(selectedNumber);
  const dayModuloInfo = calculateDayModulo(startDayIndex, dayOffset);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Module 1: Live Number Deconstruction & Inversion Explorer */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Languages size={22} color="var(--primary)" />
              Zahlen-Wortbau & Inversions-Labor (Deutsch vs. Englisch)
            </h3>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Entdecke, warum wir im Deutschen <em>„vier-und-zwanzig“</em> (Einer zuerst!) sagen, während das Englische <em>„twenty-four“</em> (Zehner zuerst) nutzt.
            </p>
          </div>

          {/* Number Selector Input */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor: 'var(--bg-color)',
            padding: '0.5rem 1rem',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid var(--border)',
          }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Zahl (0-9999):</span>
            <input
              type="number"
              min={0}
              max={9999}
              value={selectedNumber}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) {
                  setSelectedNumber(Math.max(0, Math.min(9999, val)));
                } else if (e.target.value === '') {
                  setSelectedNumber(0);
                }
              }}
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                width: '110px',
                textAlign: 'center',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: '0.2rem 0.4rem',
                backgroundColor: 'var(--surface)',
                color: 'var(--primary)',
              }}
            />
          </div>
        </div>

        {/* Slider */}
        <div style={{ marginTop: '1.25rem' }}>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.min(100, selectedNumber)}
            onChange={(e) => setSelectedNumber(parseInt(e.target.value, 10))}
            style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />
        </div>

        {/* Quick presets */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Sparkles size={14} color="#F59E0B" />
            Spannende Zahlen:
          </span>
          {QUICK_NUMBERS.map(p => (
            <button
              key={p.val}
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedNumber(p.val)}
              style={{
                padding: '0.25rem 0.6rem',
                fontSize: '0.8rem',
                backgroundColor: selectedNumber === p.val ? 'var(--primary)' : 'var(--bg-color)',
                color: selectedNumber === p.val ? '#FFFFFF' : 'var(--text-main)',
                fontWeight: selectedNumber === p.val ? 700 : 500,
              }}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Side-by-side Morphological Word Breakdown */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.25rem',
          marginTop: '1.5rem',
        }}>
          {/* German Card */}
          <div style={{
            padding: '1.5rem',
            backgroundColor: '#FEF2F2',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid #FECACA',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '1rem', color: '#991B1B' }}>
                <span>🇩🇪</span> Deutsch
              </div>
              {deconstruction.german.isInverted && (
                <span style={{
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.5rem',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}>
                  <ArrowRightLeft size={13} />
                  Inversion: Einer vor Zehner!
                </span>
              )}
            </div>

            {/* Written Word */}
            <div style={{
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#7F1D1D',
              backgroundColor: '#FFFFFF',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid #FECACA',
            }}>
              "{deconstruction.german.fullWord}"
            </div>

            {/* Token Badges */}
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#991B1B', marginBottom: '0.4rem' }}>
                Wortbausteine (Morphologie):
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {deconstruction.german.tokens.map((token, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      backgroundColor: '#FFFFFF',
                      border: `2px solid ${token.color}`,
                      borderRadius: '6px',
                      padding: '0.3rem 0.6rem',
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: '1rem', color: token.color }}>
                      {token.text}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {token.label}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#991B1B', lineHeight: '1.4' }}>
              {deconstruction.german.explanation}
            </div>
          </div>

          {/* English Card */}
          <div style={{
            padding: '1.5rem',
            backgroundColor: '#EFF6FF',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid #BFDBFE',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '1rem', color: '#1E40AF' }}>
                <span>🇬🇧</span> English
              </div>
              <span style={{
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.2rem 0.5rem',
                borderRadius: '12px',
              }}>
                Direct: Tens then Ones
              </span>
            </div>

            {/* Written Word */}
            <div style={{
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#1E3A8A',
              backgroundColor: '#FFFFFF',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid #BFDBFE',
            }}>
              "{deconstruction.english.fullWord}"
            </div>

            {/* Token Badges */}
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1E40AF', marginBottom: '0.4rem' }}>
                Word Building Blocks:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {deconstruction.english.tokens.map((token, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      backgroundColor: '#FFFFFF',
                      border: `2px solid ${token.color}`,
                      borderRadius: '6px',
                      padding: '0.3rem 0.6rem',
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: '1rem', color: token.color }}>
                      {token.text}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {token.label}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#1E40AF', lineHeight: '1.4' }}>
              {deconstruction.english.explanation}
            </div>
          </div>
        </div>

        {/* Special Etymology Note Callout */}
        {deconstruction.etymologyNote && (
          <div style={{
            marginTop: '1.25rem',
            padding: '1rem',
            backgroundColor: '#FEF3C7',
            borderRadius: 'var(--radius-md)',
            border: '1px solid #FCD34D',
            fontSize: '0.9rem',
            color: '#92400E',
            lineHeight: '1.4',
          }}>
            {deconstruction.etymologyNote}
          </div>
        )}
      </div>

      {/* Module 2: Relics of Base-12 & Ancient Counting Traditions */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <h4 style={{ margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Compass size={18} color="var(--primary)" />
          Relikte alter Zahlensysteme im Alltag (12er & 60er Spuren)
        </h4>
        <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Warum sagen wir nicht „einszehn“ und „zweizehn“, sondern „elf“ und „zwölf“? Warum hat die Stunde 60 Minuten und das Jahr 12 Monate?
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
        }}>
          {BASE12_RELICS.map((relic, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--bg-color)',
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--primary)' }}>
                {relic.term}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>
                {relic.germanWord} <span style={{ color: 'var(--text-muted)' }}>/ {relic.englishWord}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#B45309', backgroundColor: '#FEF3C7', padding: '0.3rem 0.5rem', borderRadius: '4px' }}>
                🏛️ {relic.historicalRoot}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.35' }}>
                {relic.significance}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Module 3: 7-Day Cyclical Calendar & Modulo Arithmetic Wheel */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={18} color="var(--primary)" />
              Zyklische Zeit: Die 7 Wochentage & Modulo-Rechnung
            </h4>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Wir zählen Tage nicht linear weiter, sondern in einer 7er-Schleife: Nach Sonntag kommt wieder Montag!
            </p>
          </div>
        </div>

        {/* 7 Days of the Week Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '0.6rem',
          marginBottom: '1.5rem',
        }}>
          {DAYS_OF_WEEK.map((day) => {
            const isStart = startDayIndex === day.index;
            const isTarget = dayModuloInfo.targetIndex === day.index;
            return (
              <button
                key={day.index}
                type="button"
                onClick={() => setStartDayIndex(day.index)}
                style={{
                  padding: '0.75rem 0.5rem',
                  borderRadius: 'var(--radius-md)',
                  border: isStart
                    ? '2px solid var(--primary)'
                    : isTarget
                      ? '2px solid #10B981'
                      : '1px solid var(--border)',
                  backgroundColor: isStart
                    ? '#EEF2FF'
                    : isTarget
                      ? '#ECFDF5'
                      : 'var(--bg-color)',
                  cursor: 'pointer',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                  position: 'relative',
                  transition: 'all 0.15s ease',
                }}
              >
                {isStart && (
                  <span style={{
                    position: 'absolute',
                    top: '-8px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: 'var(--primary)',
                    color: '#FFFFFF',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    padding: '0.1rem 0.4rem',
                    borderRadius: '8px',
                    whiteSpace: 'nowrap',
                  }}>
                    HEUTE
                  </span>
                )}
                {isTarget && !isStart && (
                  <span style={{
                    position: 'absolute',
                    top: '-8px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#10B981',
                    color: '#FFFFFF',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    padding: '0.1rem 0.4rem',
                    borderRadius: '8px',
                    whiteSpace: 'nowrap',
                  }}>
                    ZIELTAG
                  </span>
                )}

                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                  Tag {day.dayNumber}
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: isStart ? 'var(--primary)' : isTarget ? '#059669' : 'var(--text-main)' }}>
                  {day.germanName}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {day.englishName}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#B45309', marginTop: '0.2rem', lineHeight: '1.2' }}>
                  {day.celestialRoot}
                </div>
              </button>
            );
          })}
        </div>

        {/* Modulo Calculator Controls */}
        <div style={{
          padding: '1.25rem',
          backgroundColor: '#F8FAFC',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <RotateCw size={18} color="var(--primary)" />
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Tage-Versatz / Zukunftsrechner:</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>Versatz (in Tagen):</span>
              <input
                type="number"
                value={dayOffset}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setDayOffset(isNaN(v) ? 0 : v);
                }}
                style={{
                  padding: '0.3rem 0.5rem',
                  width: '80px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  fontWeight: 700,
                  fontSize: '1rem',
                  textAlign: 'center',
                }}
              />
            </div>
          </div>

          <input
            type="range"
            min={-30}
            max={50}
            value={dayOffset}
            onChange={(e) => setDayOffset(parseInt(e.target.value, 10))}
            style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />

          {/* Result Banner */}
          <div style={{
            padding: '1rem',
            backgroundColor: '#ECFDF5',
            borderRadius: 'var(--radius-md)',
            border: '1px solid #A7F3D0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#047857' }}>
                Modulo-Ergebnis: ({dayOffset} mod 7) = {dayModuloInfo.moduloResult}
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#065F46', marginTop: '0.2rem' }}>
                Zieltag: {dayModuloInfo.targetDay.germanName} ({dayModuloInfo.targetDay.englishName})
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#047857', maxWidth: '400px' }}>
              {dayModuloInfo.explanation}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinguisticNumbersLab;
