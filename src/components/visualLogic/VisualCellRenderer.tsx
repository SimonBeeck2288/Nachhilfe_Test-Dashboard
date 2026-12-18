import React from 'react';
import type { VisualPatternCell, VisualColor, VisualShape } from '../../data/visualLogicQuestions';

const COLOR_MAP: Record<VisualColor, { fill: string; stroke: string; lightBg: string }> = {
  blue: { fill: '#3B82F6', stroke: '#1D4ED8', lightBg: '#EFF6FF' },
  red: { fill: '#EF4444', stroke: '#B91C1C', lightBg: '#FEF2F2' },
  green: { fill: '#10B981', stroke: '#047857', lightBg: '#ECFDF5' },
  amber: { fill: '#F59E0B', stroke: '#B45309', lightBg: '#FFFBEB' },
  purple: { fill: '#8B5CF6', stroke: '#6D28D9', lightBg: '#F5F3FF' },
  neutral: { fill: '#6B7280', stroke: '#374151', lightBg: '#F3F4F6' },
};

interface VisualCellRendererProps {
  cell: VisualPatternCell;
  sizePx?: number;
  interactive?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  keyboardBadge?: string;
}

function renderSvgShape(
  shape: VisualShape,
  color: VisualColor,
  fillType: 'solid' | 'outline' | 'striped' = 'solid',
  rotation = 0,
  count = 1,
  sizeScale = 1
): React.ReactElement {
  const col = COLOR_MAP[color] || COLOR_MAP.blue;
  const isOutline = fillType === 'outline';
  const fillColor = isOutline ? 'none' : col.fill;
  const strokeColor = col.stroke;
  const strokeWidth = isOutline ? 6 : 3;

  const transform = `rotate(${rotation} 50 50) scale(${sizeScale}) translate(${50 * (1 - sizeScale) / sizeScale} ${50 * (1 - sizeScale) / sizeScale})`;

  if (shape === 'dots') {
    const dotsCount = Math.max(1, Math.min(count, 5));
    const dotPositions: Record<number, [number, number][]> = {
      1: [[50, 50]],
      2: [[32, 50], [68, 50]],
      3: [[50, 30], [32, 68], [68, 68]],
      4: [[32, 32], [68, 32], [32, 68], [68, 68]],
      5: [[32, 32], [68, 32], [50, 50], [32, 68], [68, 68]],
    };
    const positions = dotPositions[dotsCount] || dotPositions[1];
    return (
      <g transform={transform}>
        {positions.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={8} fill={col.fill} stroke={col.stroke} strokeWidth={2} />
        ))}
      </g>
    );
  }

  let shapeElement: React.ReactElement | null = null;

  switch (shape) {
    case 'circle':
      shapeElement = <circle cx="50" cy="50" r="32" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />;
      break;
    case 'square':
      shapeElement = (
        <rect
          x="20"
          y="20"
          width="60"
          height="60"
          rx="6"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />
      );
      break;
    case 'triangle':
      shapeElement = (
        <polygon
          points="50,18 84,80 16,80"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
      break;
    case 'star':
      shapeElement = (
        <polygon
          points="50,12 61,38 88,38 66,54 75,80 50,64 25,80 34,54 12,38 39,38"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
      break;
    case 'diamond':
      shapeElement = (
        <polygon
          points="50,14 86,50 50,86 14,50"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
      break;
    case 'cross':
      shapeElement = (
        <path
          d="M40,16 H60 V40 H84 V60 H60 V84 H40 V60 H16 V40 H40 Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
      break;
    case 'arrow':
      shapeElement = (
        <path
          d="M50,15 L78,45 H60 V85 H40 V45 H22 Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
      break;
    case 'hexagon':
      shapeElement = (
        <polygon
          points="50,14 84,32 84,68 50,86 16,68 16,32"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
      break;
    default:
      shapeElement = <circle cx="50" cy="50" r="30" fill={fillColor} stroke={strokeColor} strokeWidth={strokeWidth} />;
  }

  return <g transform={transform}>{shapeElement}</g>;
}

export const VisualCellRenderer: React.FC<VisualCellRendererProps> = ({
  cell,
  sizePx = 96,
  interactive = false,
  selected = false,
  disabled = false,
  onClick,
  keyboardBadge,
}) => {
  const isMissing = cell.isMissing;

  const sizeScale = cell.size === 'sm' ? 0.75 : cell.size === 'lg' ? 1.2 : 0.95;

  return (
    <div
      onClick={!disabled && interactive ? onClick : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive && !disabled && onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        borderRadius: '12px',
        backgroundColor: selected ? '#EFF6FF' : '#FFFFFF',
        border: isMissing
          ? '3px dashed #94A3B8'
          : selected
          ? '3px solid #2563EB'
          : '2px solid #E2E8F0',
        boxShadow: selected
          ? '0 0 0 3px rgba(37, 99, 235, 0.25)'
          : interactive
          ? '0 2px 6px rgba(0, 0, 0, 0.06)'
          : 'none',
        cursor: interactive && !disabled ? 'pointer' : 'default',
        transition: 'all 0.15s ease',
        userSelect: 'none',
      }}
    >
      {keyboardBadge && (
        <span
          style={{
            position: 'absolute',
            top: '4px',
            left: '4px',
            fontSize: '0.7rem',
            fontWeight: 800,
            padding: '2px 5px',
            borderRadius: '4px',
            backgroundColor: '#F1F5F9',
            color: '#475569',
            border: '1px solid #CBD5E1',
            lineHeight: 1,
            zIndex: 2,
          }}
        >
          {keyboardBadge}
        </span>
      )}

      {isMissing ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontSize: `${Math.round(sizePx * 0.45)}px`,
              fontWeight: 900,
              color: '#3B82F6',
              lineHeight: 1,
            }}
          >
            ?
          </span>
        </div>
      ) : (
        <svg
          viewBox="0 0 100 100"
          width={Math.round(sizePx * 0.85)}
          height={Math.round(sizePx * 0.85)}
          style={{ overflow: 'visible' }}
        >
          {/* Main outer shape */}
          {renderSvgShape(
            cell.shape,
            cell.color,
            cell.fill || 'solid',
            cell.rotation || 0,
            cell.count || 1,
            sizeScale
          )}

          {/* Inner shape (for overlay / nested patterns) */}
          {cell.innerShape && (
            <g transform="translate(25, 25) scale(0.5)">
              {renderSvgShape(
                cell.innerShape.shape,
                cell.innerShape.color,
                'solid',
                0,
                1,
                1
              )}
            </g>
          )}
        </svg>
      )}
    </div>
  );
};
