import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  Crosshair,
  FastForward,
  TimerOff,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  GripHorizontal,
  X,
  Sparkles,
} from 'lucide-react';
import { useDevKeyboardShortcut } from '../../hooks/useDevKeyboardShortcut';
import { useDevDomInspector, type InspectedElementInfo } from '../../hooks/useDevDomInspector';
import { DevNoteModal } from './DevNoteModal';
import type { DevNote } from '../../types/dev';

export interface DevWidgetProps {
  initialExpanded?: boolean;
  onNavigateToWorkbench?: () => void;
}

export const DevWidget: React.FC<DevWidgetProps> = ({
  initialExpanded = false,
  onNavigateToWorkbench,
}) => {
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [modalInitialNote, setModalInitialNote] = useState<Partial<DevNote> | null>(null);
  const [timerFeedback, setTimerFeedback] = useState<string | null>(null);

  // Position state (bottom-left default)
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 24, y: 600 });
  const [isDragging, setIsDragging] = useState(false);

  const widgetRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number }>({
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
  });
  const hasMovedRef = useRef<boolean>(false);

  // Set default position at bottom-left on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const defaultY = Math.max(24, window.innerHeight - 90);
      setPosition({ x: 24, y: defaultY });
    }
  }, []);

  // Global Keyboard Shortcut: Ctrl+Shift+D / Cmd+Shift+D
  useDevKeyboardShortcut(
    useCallback(() => {
      setIsExpanded((prev) => !prev);
    }, [])
  );

  // DOM Inspector integration
  const handleElementSelected = useCallback((info: InspectedElementInfo) => {
    const route = typeof window !== 'undefined' ? window.location.pathname || '/' : '/';
    const notePrefill: Partial<DevNote> = {
      title: `Inspect: <${info.tag}> ${info.selector}`,
      description: info.textSnippet
        ? `Inspected Element: \`<${info.tag}>\`\nSelector: \`${info.selector}\`\n\nText content:\n> ${info.textSnippet}\n`
        : `Inspected Element: \`<${info.tag}>\`\nSelector: \`${info.selector}\``,
      category: info.questionMetadata ? 'question_content' : 'bug',
      priority: 'medium',
      route,
      component: info.component,
      domSelector: info.selector,
      questionMetadata: info.questionMetadata,
    };
    setModalInitialNote(notePrefill);
    setIsNoteModalOpen(true);
  }, []);

  const { isInspecting, startInspect, stopInspect } = useDevDomInspector({
    onElementSelect: handleElementSelected,
  });

  // Drag Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    // Only left mouse button or touch
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: position.x,
      initialY: position.y,
    };
    hasMovedRef.current = false;
    setIsDragging(true);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - dragStartRef.current.startX;
      const dy = moveEvent.clientY - dragStartRef.current.startY;

      if (Math.hypot(dx, dy) > 5) {
        hasMovedRef.current = true;
      }

      const widgetWidth = widgetRef.current ? widgetRef.current.offsetWidth : 160;
      const widgetHeight = widgetRef.current ? widgetRef.current.offsetHeight : 50;

      const maxX = typeof window !== 'undefined' ? window.innerWidth - widgetWidth - 8 : 1000;
      const maxY = typeof window !== 'undefined' ? window.innerHeight - widgetHeight - 8 : 1000;

      const clampedX = Math.max(8, Math.min(dragStartRef.current.initialX + dx, maxX));
      const clampedY = Math.max(8, Math.min(dragStartRef.current.initialY + dy, maxY));

      setPosition({ x: clampedX, y: clampedY });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handlePillClick = () => {
    if (!hasMovedRef.current) {
      setIsExpanded((prev) => !prev);
    }
  };

  // Quick Action Handlers
  const handleOpenNoteModal = () => {
    setModalInitialNote(null);
    setIsNoteModalOpen(true);
  };

  const handleStartInspector = () => {
    startInspect();
  };

  const handleFastForwardTimer = () => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('dev:timer-fast-forward', {
        bubbles: true,
        detail: { seconds: 60 },
      });
      window.dispatchEvent(event);
    }
    setTimerFeedback('+60s forwarded');
    setTimeout(() => setTimerFeedback(null), 1500);
  };

  const handleExpireTimer = () => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('dev:timer-expire', {
        bubbles: true,
        detail: { expire: true },
      });
      window.dispatchEvent(event);
    }
    setTimerFeedback('Timer expired');
    setTimeout(() => setTimerFeedback(null), 1500);
  };

  const handleNavigate = () => {
    if (onNavigateToWorkbench) {
      onNavigateToWorkbench();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/dev';
    }
  };

  return (
    <>
      {/* Inspector Active Floating Banner */}
      {isInspecting && (
        <div
          data-dev-ignore="true"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[999999] bg-indigo-950/95 text-white px-5 py-2.5 rounded-full shadow-2xl border border-indigo-500/50 flex items-center gap-3 backdrop-blur-md animate-bounce"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-xs font-semibold tracking-wide">
            🎯 Click any element on screen to log a note &middot; Press <kbd className="bg-indigo-900 px-1.5 py-0.5 rounded border border-indigo-700 text-indigo-200">Esc</kbd> to cancel
          </span>
          <button
            type="button"
            onClick={stopInspect}
            data-testid="dev-inspector-stop-btn"
            className="p-1 text-slate-300 hover:text-white rounded-full hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Draggable Dev Widget */}
      <div
        ref={widgetRef}
        id="dev-widget"
        data-dev-tool="true"
        data-dev-ignore="true"
        data-testid="dev-widget"
        style={{
          position: 'fixed',
          left: `${position.x}px`,
          top: `${position.y}px`,
          zIndex: 99999,
        }}
        className={`select-none touch-none transition-shadow duration-200 ${
          isDragging ? 'opacity-90 scale-95 shadow-2xl' : 'opacity-100 shadow-xl'
        }`}
      >
        {!isExpanded ? (
          /* Collapsed Badge Pill */
          <div
            data-testid="dev-widget-pill"
            onPointerDown={handlePointerDown}
            onClick={handlePillClick}
            className="group flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 text-white rounded-full border border-indigo-500/40 shadow-lg cursor-grab active:cursor-grabbing hover:scale-105 transition-transform"
            title="Developer Mode (Ctrl+Shift+D) — Drag to move or click to expand"
          >
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 text-xs">
              🛠️
            </span>
            <span className="text-xs font-bold tracking-wider text-slate-100 uppercase">Dev</span>
            <span className="hidden group-hover:inline-block text-[10px] text-indigo-300 font-mono">
              Ctrl+Shift+D
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-indigo-400 group-hover:translate-y-[-1px] transition-transform" />
          </div>
        ) : (
          /* Expanded Menu Card */
          <div
            data-testid="dev-widget-menu"
            className="w-72 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl border border-indigo-500/30 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Draggable Header */}
            <div
              onPointerDown={handlePointerDown}
              className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950 border-b border-indigo-950 cursor-grab active:cursor-grabbing"
            >
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-indigo-200">
                <GripHorizontal className="w-4 h-4 text-slate-500" />
                <span className="text-sm">🛠️</span>
                <span>Developer Mode</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-slate-400 font-mono mr-1">Ctrl+Shift+D</span>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  data-testid="dev-widget-collapse-btn"
                  aria-label="Collapse dev widget"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Actions List */}
            <div className="p-2 space-y-1 text-xs">
              {timerFeedback && (
                <div className="mx-1 mb-1 px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-lg text-[11px] font-medium flex items-center justify-between animate-pulse">
                  <span>⏱️ {timerFeedback}</span>
                </div>
              )}

              {/* Action 1: Note & Snapshot */}
              <button
                type="button"
                onClick={handleOpenNoteModal}
                data-testid="dev-widget-action-note"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium text-slate-200 hover:text-white hover:bg-indigo-600/30 border border-transparent hover:border-indigo-500/30 transition-colors"
              >
                <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-slate-100">Log Note & Snapshot</div>
                  <div className="text-[10px] text-slate-400">Capture visual issue with DOM context</div>
                </div>
              </button>

              {/* Action 2: Inspect Element */}
              <button
                type="button"
                onClick={handleStartInspector}
                data-testid="dev-widget-action-inspect"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium text-slate-200 hover:text-white hover:bg-indigo-600/30 border border-transparent hover:border-indigo-500/30 transition-colors"
              >
                <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <Crosshair className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-semibold text-slate-100">Inspect Element</div>
                  <div className="text-[10px] text-slate-400">Click any DOM element to target issue</div>
                </div>
              </button>

              {/* Timer Controls Row */}
              <div className="grid grid-cols-2 gap-1 pt-1">
                <button
                  type="button"
                  onClick={handleFastForwardTimer}
                  data-testid="dev-widget-action-timer-ff"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-colors text-[11px] font-medium"
                  title="Forward active countdown timer by 60 seconds"
                >
                  <FastForward className="w-3.5 h-3.5 text-amber-400" />
                  <span>+60s Forward</span>
                </button>

                <button
                  type="button"
                  onClick={handleExpireTimer}
                  data-testid="dev-widget-action-timer-expire"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-colors text-[11px] font-medium"
                  title="Immediately expire active countdown timer"
                >
                  <TimerOff className="w-3.5 h-3.5 text-rose-400" />
                  <span>Expire Timer</span>
                </button>
              </div>

              {/* Action 4: Workbench (/dev) Link */}
              <div className="pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleNavigate}
                  data-testid="dev-widget-action-workbench"
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold shadow-md shadow-indigo-950/50 transition-all text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                    <span>Open Workbench (/dev)</span>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-200" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* DevNoteModal */}
      <DevNoteModal
        isOpen={isNoteModalOpen}
        onClose={() => {
          setIsNoteModalOpen(false);
          setModalInitialNote(null);
        }}
        initialNote={modalInitialNote}
      />
    </>
  );
};

export default DevWidget;
