import React, { useEffect, useCallback } from 'react';
import type { VisualLogicQuestion, VisualPatternCell } from '../../data/visualLogicQuestions';
import { VisualCellRenderer } from './VisualCellRenderer';
import { ArrowRight, HelpCircle } from 'lucide-react';

interface VisualPatternBoardProps {
  question: VisualLogicQuestion;
  selectedOptionIndex: number | null;
  onSelectOption: (index: number) => void;
  disabled?: boolean;
}

export const VisualPatternBoard: React.FC<VisualPatternBoardProps> = ({
  question,
  selectedOptionIndex,
  onSelectOption,
  disabled = false,
}) => {
  const { layout, cells, options } = question;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx >= 0 && idx < options.length) {
          e.preventDefault();
          onSelectOption(idx);
        }
      }
    },
    [disabled, options.length, onSelectOption]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const renderSequence = (cellList: VisualPatternCell[]) => {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          padding: '1.5rem',
          backgroundColor: '#F8FAFC',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
        }}
      >
        {cellList.map((cell, idx) => (
          <React.Fragment key={idx}>
            <VisualCellRenderer cell={cell} sizePx={90} />
            {idx < cellList.length - 1 && (
              <ArrowRight size={22} color="#94A3B8" style={{ flexShrink: 0 }} />
            )}
          </React.Fragment>
        ))}
      </div>
    );
  };

  const renderMatrix = (grid: VisualPatternCell[][], sizePx: number) => {
    const numCols = grid[0]?.length || 2;
    return (
      <div
        style={{
          display: 'inline-grid',
          gridTemplateColumns: `repeat(${numCols}, ${sizePx}px)`,
          gap: '12px',
          padding: '1.5rem',
          backgroundColor: '#F8FAFC',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          margin: '0 auto',
        }}
      >
        {grid.map((row, rIdx) =>
          row.map((cell, cIdx) => (
            <VisualCellRenderer key={`${rIdx}-${cIdx}`} cell={cell} sizePx={sizePx} />
          ))
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', width: '100%' }}>
      {/* Stimulus Area */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {layout === 'sequence' && renderSequence(cells as VisualPatternCell[])}
        {layout === 'matrix-2x2' && renderMatrix(cells as VisualPatternCell[][], 100)}
        {layout === 'matrix-3x3' && renderMatrix(cells as VisualPatternCell[][], 82)}
      </div>

      {/* Answer Prompt */}
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 1rem',
            borderRadius: '9999px',
            backgroundColor: '#EFF6FF',
            color: '#1D4ED8',
            fontSize: '0.95rem',
            fontWeight: 700,
          }}
        >
          <HelpCircle size={18} />
          <span>Welches Bild gehört an die Stelle des Fragezeichens?</span>
        </div>
      </div>

      {/* Options Grid (4 Choices) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '1rem',
          maxWidth: '560px',
          margin: '0 auto',
          width: '100%',
        }}
      >
        {options.map((optionCell, idx) => {
          const isSelected = selectedOptionIndex === idx;
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <VisualCellRenderer
                cell={optionCell}
                sizePx={100}
                interactive={!disabled}
                selected={isSelected}
                disabled={disabled}
                onClick={() => onSelectOption(idx)}
                keyboardBadge={`${idx + 1}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
