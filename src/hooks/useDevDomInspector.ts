import { useState, useEffect, useCallback, useRef } from 'react';
import type { DevQuestionMetadata } from '../types/dev';

export interface InspectedElementInfo {
  selector: string;
  tag: string;
  id?: string;
  className?: string;
  testId?: string;
  component?: string;
  textSnippet?: string;
  rect?: {
    top: number;
    left: number;
    width: number;
    height: number;
  };
  questionMetadata?: DevQuestionMetadata;
}

export interface UseDevDomInspectorOptions {
  onElementSelect?: (info: InspectedElementInfo) => void;
  onCancel?: () => void;
}

export interface UseDevDomInspectorReturn {
  isInspecting: boolean;
  startInspect: () => void;
  stopInspect: () => void;
  toggleInspect: () => void;
  hoveredInfo: InspectedElementInfo | null;
}

const OVERLAY_ID = 'dev-dom-inspector-overlay';
const TOOLTIP_ID = 'dev-dom-inspector-tooltip';

/**
 * Generate a clean, readable CSS selector for a given DOM element.
 */
export function generateCssSelector(el: Element): string {
  if (el.id) {
    return `#${el.id}`;
  }

  const testId = el.getAttribute('data-testid');
  if (testId) {
    return `[data-testid="${testId}"]`;
  }

  const dataComponent = el.getAttribute('data-component');
  if (dataComponent) {
    return `[data-component="${dataComponent}"]`;
  }

  const tag = el.tagName.toLowerCase();
  let classSelector = '';
  if (typeof el.className === 'string' && el.className.trim()) {
    const validClasses = el.className
      .trim()
      .split(/\s+/)
      .filter((c) => c && !c.includes(':') && !c.includes('/') && !c.includes('[') && !c.includes(']'))
      .slice(0, 2);
    if (validClasses.length > 0) {
      classSelector = '.' + validClasses.join('.');
    }
  }

  if (el.parentElement && el.parentElement !== document.body) {
    const parentTag = el.parentElement.tagName.toLowerCase();
    const parentId = el.parentElement.id ? `#${el.parentElement.id}` : '';
    const parentTestId = el.parentElement.getAttribute('data-testid')
      ? `[data-testid="${el.parentElement.getAttribute('data-testid')}"]`
      : '';
    const parentIdentifier = parentId || parentTestId || parentTag;
    return `${parentIdentifier} > ${tag}${classSelector}`;
  }

  return `${tag}${classSelector}`;
}

/**
 * Infer component name from element attributes or nearby ancestor markers.
 */
export function inferComponentName(el: Element): string | undefined {
  // Check element or ancestors for data-component attribute
  const componentEl = el.closest('[data-component]');
  if (componentEl) {
    return componentEl.getAttribute('data-component') || undefined;
  }

  // Check element or ancestors for data-testid
  const testIdEl = el.closest('[data-testid]');
  if (testIdEl) {
    const testId = testIdEl.getAttribute('data-testid') || '';
    if (testId) {
      // Convert kebab-case or snake_case to PascalCase (e.g. question-renderer -> QuestionRenderer)
      const parts = testId.split(/[-_]/).filter(Boolean);
      const pascal = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
      return pascal;
    }
  }

  // Check for question container
  const questionEl = el.closest('[data-question-id]');
  if (questionEl) {
    return 'QuestionRenderer';
  }

  return undefined;
}

/**
 * Extract question metadata if the element or any container holds question attributes.
 */
export function extractQuestionMetadataFromElement(el: Element): DevQuestionMetadata | undefined {
  const qEl = el.closest('[data-question-id]') || document.querySelector('[data-question-id]');
  if (!qEl) return undefined;

  const qId = qEl.getAttribute('data-question-id') || undefined;
  const topic = qEl.getAttribute('data-question-topic') || undefined;
  const levelRaw = qEl.getAttribute('data-question-level');
  const level = levelRaw ? parseInt(levelRaw, 10) : undefined;
  const subjectRaw = qEl.getAttribute('data-question-subject');
  const subject = subjectRaw === 'math' || subjectRaw === 'english' ? subjectRaw : undefined;
  const text = qEl.getAttribute('data-question-text') || undefined;

  if (!qId && !topic && !level && !text) return undefined;

  return {
    questionId: qId,
    topic,
    level: isNaN(level as number) ? undefined : level,
    subject,
    questionText: text,
  };
}

/**
 * Custom hook managing interactive DOM element inspection mode.
 */
export function useDevDomInspector(options: UseDevDomInspectorOptions = {}): UseDevDomInspectorReturn {
  const [isInspecting, setIsInspecting] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<InspectedElementInfo | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const hoveredInfoRef = useRef<InspectedElementInfo | null>(null);
  hoveredInfoRef.current = hoveredInfo;

  const cleanupOverlay = useCallback(() => {
    if (typeof document === 'undefined') return;
    const overlay = document.getElementById(OVERLAY_ID);
    if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
    const tooltip = document.getElementById(TOOLTIP_ID);
    if (tooltip && tooltip.parentNode) {
      tooltip.parentNode.removeChild(tooltip);
    }
  }, []);

  const stopInspect = useCallback(() => {
    setIsInspecting(false);
    setHoveredInfo(null);
    cleanupOverlay();
  }, [cleanupOverlay]);

  const startInspect = useCallback(() => {
    setIsInspecting(true);
  }, []);

  const toggleInspect = useCallback(() => {
    if (isInspecting) {
      stopInspect();
    } else {
      startInspect();
    }
  }, [isInspecting, startInspect, stopInspect]);

  useEffect(() => {
    if (!isInspecting || typeof window === 'undefined' || typeof document === 'undefined') {
      cleanupOverlay();
      return;
    }

    // Create or get overlay element
    let overlay = document.getElementById(OVERLAY_ID) as HTMLDivElement | null;
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = OVERLAY_ID;
      overlay.setAttribute('data-dev-ignore', 'true');
      overlay.style.cssText = `
        position: fixed;
        pointer-events: none;
        border: 2px solid #6366f1;
        background: rgba(99, 102, 241, 0.16);
        z-index: 999998;
        box-sizing: border-box;
        border-radius: 4px;
        transition: top 0.05s ease-out, left 0.05s ease-out, width 0.05s ease-out, height 0.05s ease-out;
        display: none;
      `;
      document.body.appendChild(overlay);
    }

    // Create or get tooltip element
    let tooltip = document.getElementById(TOOLTIP_ID) as HTMLDivElement | null;
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = TOOLTIP_ID;
      tooltip.setAttribute('data-dev-ignore', 'true');
      tooltip.style.cssText = `
        position: fixed;
        pointer-events: none;
        background: #1e1b4b;
        color: #e0e7ff;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 11px;
        line-height: 1.3;
        padding: 4px 8px;
        border-radius: 4px;
        border: 1px solid #4338ca;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
        z-index: 999999;
        display: none;
        white-space: nowrap;
      `;
      document.body.appendChild(tooltip);
    }

    const isDevToolElement = (el: Element | null): boolean => {
      if (!el) return true;
      if (el.id === OVERLAY_ID || el.id === TOOLTIP_ID) return true;
      if (el.closest('[data-dev-ignore="true"]') || el.closest('[data-dev-tool="true"]')) return true;
      return false;
    };

    const handleMouseMove = (event: MouseEvent) => {
      const target = document.elementFromPoint(event.clientX, event.clientY);
      if (!target || isDevToolElement(target)) {
        if (overlay) overlay.style.display = 'none';
        if (tooltip) tooltip.style.display = 'none';
        return;
      }

      const rect = target.getBoundingClientRect();
      const tag = target.tagName.toLowerCase();
      const id = target.id || undefined;
      const className = typeof target.className === 'string' ? target.className : undefined;
      const testId = target.getAttribute('data-testid') || undefined;
      const selector = generateCssSelector(target);
      const component = inferComponentName(target);
      const textSnippet = target.textContent?.trim().slice(0, 80) || undefined;
      const questionMetadata = extractQuestionMetadataFromElement(target);

      const info: InspectedElementInfo = {
        selector,
        tag,
        id,
        className,
        testId,
        component,
        textSnippet,
        rect: {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        },
        questionMetadata,
      };

      setHoveredInfo(info);

      if (overlay) {
        overlay.style.display = 'block';
        overlay.style.top = `${rect.top}px`;
        overlay.style.left = `${rect.left}px`;
        overlay.style.width = `${rect.width}px`;
        overlay.style.height = `${rect.height}px`;
      }

      if (tooltip) {
        tooltip.style.display = 'block';
        const tooltipTop = rect.top > 32 ? rect.top - 28 : rect.bottom + 6;
        const tooltipLeft = Math.max(8, Math.min(rect.left, window.innerWidth - 240));
        tooltip.style.top = `${tooltipTop}px`;
        tooltip.style.left = `${tooltipLeft}px`;

        const label = `<${tag}> ${selector} (${Math.round(rect.width)}×${Math.round(rect.height)})`;
        tooltip.textContent = label;
      }
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (isDevToolElement(target)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const currentInfo = hoveredInfoRef.current;
      stopInspect();

      if (currentInfo && optionsRef.current.onElementSelect) {
        optionsRef.current.onElementSelect(currentInfo);
      } else if (target) {
        const rect = target.getBoundingClientRect();
        const tag = target.tagName.toLowerCase();
        const fallbackInfo: InspectedElementInfo = {
          selector: generateCssSelector(target),
          tag,
          id: target.id || undefined,
          className: typeof target.className === 'string' ? target.className : undefined,
          testId: target.getAttribute('data-testid') || undefined,
          component: inferComponentName(target),
          textSnippet: target.textContent?.trim().slice(0, 80) || undefined,
          rect: {
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          },
          questionMetadata: extractQuestionMetadataFromElement(target),
        };
        if (optionsRef.current.onElementSelect) {
          optionsRef.current.onElementSelect(fallbackInfo);
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        stopInspect();
        if (optionsRef.current.onCancel) {
          optionsRef.current.onCancel();
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      cleanupOverlay();
    };
  }, [isInspecting, stopInspect, cleanupOverlay]);

  return {
    isInspecting,
    startInspect,
    stopInspect,
    toggleInspect,
    hoveredInfo,
  };
}

export default useDevDomInspector;
