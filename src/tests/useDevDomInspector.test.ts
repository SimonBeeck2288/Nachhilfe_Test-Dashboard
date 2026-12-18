import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import {
  useDevDomInspector,
  generateCssSelector,
  inferComponentName,
  extractQuestionMetadataFromElement,
} from '../hooks/useDevDomInspector';

describe('useDevDomInspector Hook & Utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('1. Selector Generation & Metadata Inference', () => {
    it('generates ID selector when id is present', () => {
      const el = document.createElement('button');
      el.id = 'submit-button';
      expect(generateCssSelector(el)).toBe('#submit-button');
    });

    it('generates data-testid selector when data-testid is present', () => {
      const el = document.createElement('div');
      el.setAttribute('data-testid', 'question-renderer');
      expect(generateCssSelector(el)).toBe('[data-testid="question-renderer"]');
    });

    it('generates data-component selector when data-component is present', () => {
      const el = document.createElement('div');
      el.setAttribute('data-component', 'AbTestCard');
      expect(generateCssSelector(el)).toBe('[data-component="AbTestCard"]');
    });

    it('generates tag + class selector when id or testid is not present', () => {
      const el = document.createElement('span');
      el.className = 'badge active';
      expect(generateCssSelector(el)).toBe('span.badge.active');
    });

    it('infers component name from data-component attribute', () => {
      const container = document.createElement('div');
      container.setAttribute('data-component', 'CognitionTrendChart');
      const child = document.createElement('svg');
      container.appendChild(child);

      expect(inferComponentName(child)).toBe('CognitionTrendChart');
    });

    it('infers PascalCase component name from kebab-case data-testid', () => {
      const el = document.createElement('div');
      el.setAttribute('data-testid', 'student-avatar-card');

      expect(inferComponentName(el)).toBe('StudentAvatarCard');
    });

    it('extracts question metadata from DOM attributes', () => {
      const qDiv = document.createElement('div');
      qDiv.setAttribute('data-question-id', 'math_l3_042');
      qDiv.setAttribute('data-question-topic', 'Multiplikation');
      qDiv.setAttribute('data-question-level', '3');
      qDiv.setAttribute('data-question-subject', 'math');
      qDiv.setAttribute('data-question-text', 'Berechne 6 * 7');
      document.body.appendChild(qDiv);

      const targetChild = document.createElement('button');
      qDiv.appendChild(targetChild);

      const meta = extractQuestionMetadataFromElement(targetChild);
      expect(meta).toEqual({
        questionId: 'math_l3_042',
        topic: 'Multiplikation',
        level: 3,
        subject: 'math',
        questionText: 'Berechne 6 * 7',
      });
    });
  });

  describe('2. Hook Lifecycle, Hover & Overlay', () => {
    it('initializes with isInspecting = false and hoveredInfo = null', () => {
      const { result } = renderHook(() => useDevDomInspector());

      expect(result.current.isInspecting).toBe(false);
      expect(result.current.hoveredInfo).toBeNull();
    });

    it('toggles inspection mode and creates overlay element in DOM', () => {
      const { result } = renderHook(() => useDevDomInspector());

      act(() => {
        result.current.startInspect();
      });
      expect(result.current.isInspecting).toBe(true);

      const overlay = document.getElementById('dev-dom-inspector-overlay');
      expect(overlay).not.toBeNull();

      act(() => {
        result.current.stopInspect();
      });
      expect(result.current.isInspecting).toBe(false);
      expect(document.getElementById('dev-dom-inspector-overlay')).toBeNull();
    });

    it('updates hoveredInfo on mousemove', () => {
      const target = document.createElement('button');
      target.id = 'test-btn';
      target.textContent = 'Click Me';
      document.body.appendChild(target);

      // Mock elementFromPoint and getBoundingClientRect
      vi.spyOn(document, 'elementFromPoint').mockReturnValue(target);
      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
        top: 100,
        left: 50,
        width: 120,
        height: 40,
        bottom: 140,
        right: 170,
        x: 50,
        y: 100,
        toJSON: () => {},
      });

      const { result } = renderHook(() => useDevDomInspector());

      act(() => {
        result.current.startInspect();
      });

      act(() => {
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 60, clientY: 110 }));
      });

      expect(result.current.hoveredInfo).not.toBeNull();
      expect(result.current.hoveredInfo?.selector).toBe('#test-btn');
      expect(result.current.hoveredInfo?.tag).toBe('button');
      expect(result.current.hoveredInfo?.textSnippet).toBe('Click Me');
      expect(result.current.hoveredInfo?.rect?.width).toBe(120);
    });
  });

  describe('3. Element Click Selection & Escape Cancel', () => {
    it('captures element selection on click and calls onElementSelect callback', () => {
      const onElementSelect = vi.fn();
      const target = document.createElement('div');
      target.setAttribute('data-testid', 'score-card');
      target.textContent = 'Score: 95%';
      document.body.appendChild(target);

      const { result } = renderHook(() => useDevDomInspector({ onElementSelect }));

      act(() => {
        result.current.startInspect();
      });

      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });

      act(() => {
        target.dispatchEvent(clickEvent);
      });

      expect(onElementSelect).toHaveBeenCalledTimes(1);
      expect(onElementSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          selector: '[data-testid="score-card"]',
          tag: 'div',
          testId: 'score-card',
          textSnippet: 'Score: 95%',
        })
      );
      expect(result.current.isInspecting).toBe(false);
      expect(clickEvent.defaultPrevented).toBe(true);
    });

    it('cancels inspection on Escape key and invokes onCancel', () => {
      const onCancel = vi.fn();
      const { result } = renderHook(() => useDevDomInspector({ onCancel }));

      act(() => {
        result.current.startInspect();
      });
      expect(result.current.isInspecting).toBe(true);

      const escEvent = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });

      act(() => {
        window.dispatchEvent(escEvent);
      });

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(result.current.isInspecting).toBe(false);
      expect(escEvent.defaultPrevented).toBe(true);
    });

    it('cleans up all overlays on unmount', () => {
      const { result, unmount } = renderHook(() => useDevDomInspector());

      act(() => {
        result.current.startInspect();
      });
      expect(document.getElementById('dev-dom-inspector-overlay')).not.toBeNull();

      unmount();
      expect(document.getElementById('dev-dom-inspector-overlay')).toBeNull();
    });
  });
});
