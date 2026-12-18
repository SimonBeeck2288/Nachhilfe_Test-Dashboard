import React, { useState } from 'react';
import { Calculator, Delete, X } from 'lucide-react';

interface MiniPythagorasCalculatorProps {
  onUseResult?: (formatted: string) => void;
  theme?: 'light' | 'vice';
}

export const MiniPythagorasCalculator: React.FC<MiniPythagorasCalculatorProps> = ({
  onUseResult,
  theme = 'light',
}) => {
  const isVice = theme === 'vice';
  const [isOpen, setIsOpen] = useState(false);
  const [display, setDisplay] = useState('0');
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [op, setOp] = useState<'+' | '-' | '*' | '/' | null>(null);
  const [waitingNext, setWaitingNext] = useState(false);

  const parseNum = (str: string) => Number(str.replace(',', '.')) || 0;
  const formatNum = (n: number) => {
    if (!Number.isFinite(n)) return 'Fehler';
    const rounded = Math.round(n * 10000) / 10000;
    return String(rounded).replace('.', ',');
  };

  const handleDigit = (d: string) => {
    if (display === 'Fehler' || waitingNext) {
      setDisplay(d);
      setWaitingNext(false);
    } else {
      setDisplay(display === '0' ? d : display + d);
    }
  };

  const handleComma = () => {
    if (display === 'Fehler' || waitingNext) {
      setDisplay('0,');
      setWaitingNext(false);
    } else if (!display.includes(',')) {
      setDisplay(display + ',');
    }
  };

  const compute = (a: number, b: number, operator: '+' | '-' | '*' | '/'): number => {
    switch (operator) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        return b === 0 ? NaN : a / b;
    }
  };

  const handleOperator = (nextOp: '+' | '-' | '*' | '/') => {
    const current = parseNum(display);
    if (prevVal !== null && op && !waitingNext) {
      const res = compute(prevVal, current, op);
      setDisplay(formatNum(res));
      setPrevVal(res);
    } else {
      setPrevVal(current);
    }
    setOp(nextOp);
    setWaitingNext(true);
  };

  const handleEquals = () => {
    if (prevVal === null || !op) return;
    const current = parseNum(display);
    const res = compute(prevVal, current, op);
    setDisplay(formatNum(res));
    setPrevVal(null);
    setOp(null);
    setWaitingNext(true);
  };

  const handleSquare = () => {
    const current = parseNum(display);
    setDisplay(formatNum(current * current));
    setWaitingNext(true);
  };

  const handleSqrt = () => {
    const current = parseNum(display);
    if (current < 0) {
      setDisplay('Fehler');
    } else {
      setDisplay(formatNum(Math.sqrt(current)));
    }
    setWaitingNext(true);
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevVal(null);
    setOp(null);
    setWaitingNext(false);
  };

  const handleBackspace = () => {
    if (waitingNext || display === 'Fehler') {
      setDisplay('0');
      setWaitingNext(false);
      return;
    }
    const sliced = display.slice(0, -1);
    setDisplay(sliced || '0');
  };

  if (!isOpen) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.55rem 1.05rem',
            borderRadius: '999px',
            border: isVice ? '1px solid rgba(0, 240, 255, 0.5)' : '1px solid #CBD5E1',
            backgroundColor: isVice ? '#10142D' : '#F8FAFC',
            color: isVice ? '#00F0FF' : '#334155',
            fontWeight: 700,
            fontSize: '0.88rem',
            cursor: 'pointer',
          }}
        >
          <Calculator size={16} color={isVice ? '#00F0FF' : '#4F46E5'} />
          {isVice ? 'Heist-Phone öffnen (x² & √)' : 'Mini-Taschenrechner öffnen (x² & √)'}
        </button>
      </div>
    );
  }

  const keyBtnStyle: React.CSSProperties = {
    padding: '0.6rem',
    borderRadius: '8px',
    border: isVice ? '1px solid rgba(148, 163, 184, 0.25)' : '1px solid #CBD5E1',
    backgroundColor: isVice ? '#181C3A' : '#FFFFFF',
    color: isVice ? '#F8FAFC' : '#0F172A',
    fontWeight: 700,
    fontSize: '1rem',
    cursor: 'pointer',
  };

  const opBtnStyle: React.CSSProperties = {
    ...keyBtnStyle,
    backgroundColor: isVice ? '#22284E' : '#F1F5F9',
    color: isVice ? '#00F0FF' : '#0F172A',
  };

  return (
    <div
      style={{
        maxWidth: 295,
        margin: '0 auto',
        width: '100%',
        backgroundColor: isVice ? '#0B0E22' : '#F8FAFC',
        border: isVice ? '1.5px solid rgba(0, 240, 255, 0.45)' : '1px solid #CBD5E1',
        borderRadius: isVice ? '18px' : '14px',
        padding: '0.85rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            fontSize: '0.8rem',
            fontWeight: 800,
            color: isVice ? '#00F0FF' : '#475569',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            letterSpacing: isVice ? '0.04em' : 'normal',
          }}
        >
          <Calculator size={14} color={isVice ? '#00F0FF' : '#4F46E5'} />
          {isVice ? 'HEIST-PHONE' : 'Rechner'}
        </span>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Rechner schließen"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: isVice ? '#94A3B8' : '#64748B',
            padding: 2,
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div
        aria-live="polite"
        style={{
          backgroundColor: isVice ? '#060814' : '#FFFFFF',
          border: isVice ? '1px solid rgba(0, 240, 255, 0.35)' : '1px solid #CBD5E1',
          borderRadius: '10px',
          padding: '0.55rem 0.75rem',
          textAlign: 'right',
          fontSize: '1.35rem',
          fontWeight: 800,
          color: isVice ? '#00F0FF' : '#0F172A',
          overflowX: 'auto',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {display}
      </div>

      {/* Special Pythagoras row: x², √, C, Backspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
        <button
          type="button"
          onClick={handleSquare}
          style={{
            ...keyBtnStyle,
            backgroundColor: isVice ? 'rgba(255, 46, 147, 0.2)' : '#EEF2FF',
            color: isVice ? '#FF7AC6' : '#4338CA',
          }}
        >
          x²
        </button>
        <button
          type="button"
          onClick={handleSqrt}
          style={{
            ...keyBtnStyle,
            backgroundColor: isVice ? 'rgba(0, 230, 118, 0.18)' : '#ECFDF5',
            color: isVice ? '#00E676' : '#065F46',
          }}
        >
          √
        </button>
        <button
          type="button"
          onClick={handleClear}
          style={{
            ...keyBtnStyle,
            backgroundColor: isVice ? 'rgba(244, 63, 94, 0.18)' : '#FEF2F2',
            color: isVice ? '#FDA4AF' : '#B91C1C',
          }}
        >
          C
        </button>
        <button type="button" onClick={handleBackspace} aria-label="Löschen" style={keyBtnStyle}>
          <Delete size={16} style={{ margin: '0 auto', display: 'block' }} />
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
        {['7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => handleDigit(d)} style={keyBtnStyle}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => handleOperator('/')} style={opBtnStyle}>
          ÷
        </button>

        {['4', '5', '6'].map((d) => (
          <button key={d} type="button" onClick={() => handleDigit(d)} style={keyBtnStyle}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => handleOperator('*')} style={opBtnStyle}>
          ×
        </button>

        {['1', '2', '3'].map((d) => (
          <button key={d} type="button" onClick={() => handleDigit(d)} style={keyBtnStyle}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => handleOperator('-')} style={opBtnStyle}>
          −
        </button>

        <button type="button" onClick={() => handleDigit('0')} style={keyBtnStyle}>
          0
        </button>
        <button type="button" onClick={handleComma} style={keyBtnStyle}>
          ,
        </button>
        <button
          type="button"
          onClick={handleEquals}
          style={{
            ...keyBtnStyle,
            backgroundColor: isVice ? '#FF2E93' : '#4F46E5',
            color: '#FFFFFF',
            borderColor: 'transparent',
          }}
        >
          =
        </button>
        <button type="button" onClick={() => handleOperator('+')} style={opBtnStyle}>
          +
        </button>
      </div>

      {onUseResult && display !== 'Fehler' && (
        <button
          type="button"
          onClick={() => {
            const num = parseNum(display);
            const roundedOne = (Math.round(num * 10) / 10).toString().replace('.', ',');
            onUseResult(roundedOne);
          }}
          style={{
            padding: '0.5rem 0.7rem',
            borderRadius: '8px',
            border: isVice ? '1px solid rgba(0, 230, 118, 0.45)' : '1px solid #A7F3D0',
            backgroundColor: isVice ? 'rgba(0, 230, 118, 0.16)' : '#ECFDF5',
            color: isVice ? '#00E676' : '#065F46',
            fontWeight: 700,
            fontSize: '0.82rem',
            cursor: 'pointer',
          }}
        >
          Auf 1 Nachkommastelle gerundet übernehmen
        </button>
      )}
    </div>
  );
};
