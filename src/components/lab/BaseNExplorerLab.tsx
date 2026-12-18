import React, { useState } from 'react';
import { Sparkles, Layers, Box, Cpu } from 'lucide-react';
import type { SupportedRadix } from '../../types/conceptLab';
import { getAllRadixInfos, getBinaryBits, getDuodecimalBreakdown } from '../../utils/baseConverter';

const PRESET_NUMBERS = [
  { val: 0, label: '0 (Null)' },
  { val: 7, label: '7 (Wochentage)' },
  { val: 10, label: '10 (Dezimal-Basis)' },
  { val: 11, label: '11 (Elf / B₁₂)' },
  { val: 12, label: '12 (Dutzend)' },
  { val: 24, label: '24 (Stunden/Tag)' },
  { val: 60, label: '60 (Minuten/Sexagesimal)' },
  { val: 100, label: '100 (Hundert)' },
  { val: 144, label: '144 (Gros = 12²)' },
  { val: 255, label: '255 (Max 8-Bit = 2⁸-1)' },
];

export const BaseNExplorerLab: React.FC = () => {
  const [masterValue, setMasterValue] = useState<number>(24);
  const [activeRadixTab, setActiveRadixTab] = useState<SupportedRadix>(10);

  const radixInfos = getAllRadixInfos(masterValue);
  const binaryBits = getBinaryBits(masterValue, 8);
  const duodecimalBox = getDuodecimalBreakdown(masterValue);

  const handleBitToggle = (weight: number, currentBit: number) => {
    let nextVal = masterValue;
    if (currentBit === 1) {
      nextVal -= weight;
    } else {
      nextVal += weight;
    }
    setMasterValue(Math.max(0, Math.min(255, nextVal)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header & Master Counter */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>🔢</span> Zahlensysteme & Stellenwert-Entdecker (Base-N)
            </h3>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Vergleiche Dezimal (10), Binär (2), Duodezimal (12 - Dutzend), Hexadezimal (16) und Oktal (8) in Echtzeit.
            </p>
          </div>

          {/* Master Numeric Stepper */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor: 'var(--bg-color)',
            padding: '0.5rem 1rem',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid var(--border)',
          }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Wert:</span>
            <input
              type="number"
              min={0}
              max={10000}
              value={masterValue}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val)) {
                  setMasterValue(Math.max(0, Math.min(10000, val)));
                } else if (e.target.value === '') {
                  setMasterValue(0);
                }
              }}
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                width: '100px',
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

        {/* Master Slider */}
        <div style={{ marginTop: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
            <span>0</span>
            <span>Schieberegler (0 - 255 Schnellbereich)</span>
            <span>255</span>
          </div>
          <input
            type="range"
            min={0}
            max={255}
            value={Math.min(255, masterValue)}
            onChange={(e) => setMasterValue(parseInt(e.target.value, 10))}
            style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />
        </div>

        {/* Quick Jump Preset Buttons */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Sparkles size={14} color="#F59E0B" />
            Beispielwerte:
          </span>
          {PRESET_NUMBERS.map(p => (
            <button
              key={p.val}
              type="button"
              className="btn btn-secondary"
              onClick={() => setMasterValue(p.val)}
              style={{
                padding: '0.25rem 0.6rem',
                fontSize: '0.8rem',
                backgroundColor: masterValue === p.val ? 'var(--primary)' : 'var(--bg-color)',
                color: masterValue === p.val ? '#FFFFFF' : 'var(--text-main)',
                fontWeight: masterValue === p.val ? 700 : 500,
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Synchronized Side-by-Side Radix Overview Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem'
      }}>
        {([10, 2, 12, 16, 8] as SupportedRadix[]).map((radix) => {
          const info = radixInfos[radix];
          const isSelected = activeRadixTab === radix;
          return (
            <div
              key={radix}
              className="card"
              onClick={() => setActiveRadixTab(radix)}
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                backgroundColor: isSelected ? '#F5F3FF' : 'var(--surface)',
                boxShadow: isSelected ? '0 0 0 3px rgba(79, 70, 229, 0.2)' : 'var(--shadow-sm)',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Basis {radix}
                </span>
                <span style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  padding: '0.1rem 0.4rem',
                  borderRadius: '4px',
                  backgroundColor: radix === 12 ? '#FEF3C7' : radix === 2 ? '#E0F2FE' : '#F3F4F6',
                  color: radix === 12 ? '#92400E' : radix === 2 ? '#0369A1' : 'inherit',
                }}>
                  {info.shortName}
                </span>
              </div>

              <div style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                fontFamily: 'monospace',
                color: isSelected ? 'var(--primary)' : 'var(--text-main)',
                wordBreak: 'break-all',
                margin: '0.25rem 0',
              }}>
                {info.digitsStr}
                <sub style={{ fontSize: '0.9rem', fontWeight: 600, opacity: 0.6, marginLeft: '2px' }}>{radix}</sub>
              </div>

              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: '1.3' }}>
                {info.realWorldMetaphor}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive 8-Bit Binary Switchboard */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: '#0F172A', color: '#F8FAFC' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#38BDF8' }}>
            <Cpu size={20} />
            Interaktives 8-Bit Schalter-Panel (Dualsystem / Binär)
          </h4>
          <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>
            Klicke auf die Schalter (Bits 0 oder 1), um ihren Wert zu addieren!
          </span>
        </div>

        {/* 8 Bits row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 1fr)',
          gap: '0.6rem',
          backgroundColor: '#1E293B',
          padding: '1.25rem',
          borderRadius: '12px',
          border: '1px solid #334155',
        }}>
          {binaryBits.map((bitObj) => {
            const isOn = bitObj.bit === 1;
            return (
              <div
                key={bitObj.index}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {/* Weight badge */}
                <div style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: isOn ? '#38BDF8' : '#64748B',
                  textAlign: 'center',
                }}>
                  2^{bitObj.power}
                  <div style={{ fontSize: '0.9rem', fontWeight: 800 }}>+{bitObj.weight}</div>
                </div>

                {/* Switch Button */}
                <button
                  type="button"
                  onClick={() => handleBitToggle(bitObj.weight, bitObj.bit)}
                  aria-label={`Bit 2^${bitObj.power} (${bitObj.weight}) umschalten`}
                  style={{
                    width: '100%',
                    maxWidth: '65px',
                    height: '75px',
                    borderRadius: '8px',
                    backgroundColor: isOn ? '#0284C7' : '#334155',
                    border: isOn ? '2px solid #38BDF8' : '2px solid #475569',
                    boxShadow: isOn ? '0 0 15px rgba(56, 189, 248, 0.6), inset 0 2px 4px rgba(255,255,255,0.3)' : 'inset 0 3px 6px rgba(0,0,0,0.5)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    color: '#FFFFFF',
                    transition: 'all 0.15s ease',
                    padding: '0.25rem',
                  }}
                >
                  <div style={{
                    width: '14px',
                    height: '14px',
                    borderRadius: '50%',
                    backgroundColor: isOn ? '#4ADE80' : '#64748B',
                    boxShadow: isOn ? '0 0 8px #4ADE80' : 'none',
                  }} />
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'monospace' }}>
                    {bitObj.bit}
                  </div>
                  <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', opacity: 0.8 }}>
                    {isOn ? 'AN' : 'AUS'}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Binary Formula readout */}
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem 1rem',
          backgroundColor: '#1E293B',
          borderRadius: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
          fontSize: '0.9rem',
        }}>
          <div>
            <span style={{ color: '#94A3B8' }}>Aktive Gewichte: </span>
            <span style={{ color: '#38BDF8', fontWeight: 700 }}>
              {binaryBits.filter(b => b.bit === 1).map(b => b.weight).join(' + ') || '0'}
            </span>
          </div>
          <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#4ADE80', fontSize: '1.05rem' }}>
            = {masterValue}₍₁₀₎
          </div>
        </div>
      </div>

      {/* Base-12 Duodecimal Dozen / Gross Container Metaphor */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#B45309' }}>
            <Box size={20} />
            Duodezimal-Anschauung: Kisten (Gros), Kartons (Dutzend) & Einzelstücke
          </h4>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            1 Gros = 12 Dutzend = 144 Stück (12²)
          </span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
        }}>
          {/* Gross Box */}
          <div style={{
            padding: '1.25rem',
            backgroundColor: '#FEF3C7',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid #FCD34D',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#92400E', fontSize: '0.9rem' }}>
              <span>📦 Gros (144er Großkiste)</span>
              <span>12²</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#78350F', margin: '0.5rem 0' }}>
              {duodecimalBox.gross} <span style={{ fontSize: '1rem', fontWeight: 500 }}>Kiste(n)</span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#B45309' }}>
              = {duodecimalBox.grossTotal} Stück ({duodecimalBox.gross} × 144)
            </div>
          </div>

          {/* Dozen Carton */}
          <div style={{
            padding: '1.25rem',
            backgroundColor: '#E0F2FE',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid #BAE6FD',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#0369A1', fontSize: '0.9rem' }}>
              <span>🥚 Dutzend (12er Eierkarton)</span>
              <span>12¹</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#075985', margin: '0.5rem 0' }}>
              {duodecimalBox.dozens} <span style={{ fontSize: '1rem', fontWeight: 500 }}>Karton(s)</span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#0284C7' }}>
              = {duodecimalBox.dozensTotal} Stück ({duodecimalBox.dozens} × 12)
            </div>
          </div>

          {/* Single Units */}
          <div style={{
            padding: '1.25rem',
            backgroundColor: '#DCFCE7',
            borderRadius: 'var(--radius-lg)',
            border: '2px solid #BBF7D0',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#15803D', fontSize: '0.9rem' }}>
              <span>🟢 Einzelne Stücke</span>
              <span>12⁰</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#166534', margin: '0.5rem 0' }}>
              {duodecimalBox.units} <span style={{ fontSize: '1rem', fontWeight: 500 }}>Stück</span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#16A34A' }}>
              = {duodecimalBox.unitsTotal} Stück ({duodecimalBox.units} × 1)
            </div>
          </div>
        </div>

        {/* Duodecimal Summary Note */}
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem 1rem',
          backgroundColor: 'var(--bg-color)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.9rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}>
          <div>
            <strong>Duodezimale Schreibweise: </strong>
            <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#B45309', fontSize: '1.1rem' }}>
              {duodecimalBox.symbolicStr}
            </span>
            <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem', fontSize: '0.85rem' }}>
              (A = 10, B = 11)
            </span>
          </div>
          <div style={{ fontWeight: 600 }}>
            {duodecimalBox.grossTotal} + {duodecimalBox.dozensTotal} + {duodecimalBox.unitsTotal} = {masterValue} Dezimal
          </div>
        </div>
      </div>

      {/* Place Value Power Columns Breakdown for Selected Radix */}
      <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--surface)' }}>
        <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Layers size={18} color="var(--primary)" />
          Stellenwert-Tafel & Potenzen für {radixInfos[activeRadixTab].name}
        </h4>

        {/* Power columns visual grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${radixInfos[activeRadixTab].columns.length}, 1fr)`,
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}>
          {radixInfos[activeRadixTab].columns.map((col) => (
            <div
              key={col.power}
              style={{
                backgroundColor: 'var(--bg-color)',
                padding: '1rem 0.5rem',
                borderRadius: 'var(--radius-md)',
                textAlign: 'center',
                border: '1px solid var(--border)',
                borderTop: '4px solid var(--primary)',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                {activeRadixTab}^{col.power}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                Wert: {col.weight.toLocaleString('de-DE')}
              </div>
              <div style={{
                fontSize: '2rem',
                fontWeight: 800,
                fontFamily: 'monospace',
                color: 'var(--primary)',
                backgroundColor: 'var(--surface)',
                borderRadius: '6px',
                padding: '0.2rem 0',
                margin: '0.25rem 0',
                border: '1px solid var(--border)',
              }}>
                {col.digitGlyph}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {col.digitVal} × {col.weight} = <strong style={{ color: 'var(--text-main)' }}>{col.subtotal}</strong>
              </div>
            </div>
          ))}
        </div>

        {/* Formula breakdown */}
        <div style={{
          padding: '1rem',
          backgroundColor: '#F0FDF4',
          borderRadius: 'var(--radius-md)',
          border: '1px solid #BBF7D0',
          fontFamily: 'monospace',
          fontSize: '0.95rem',
          color: '#166534',
        }}>
          <strong>Zerlegungs-Formel: </strong>
          {radixInfos[activeRadixTab].formula}
        </div>
      </div>
    </div>
  );
};

export default BaseNExplorerLab;
