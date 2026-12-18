import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, renderHook, act } from '@testing-library/react';
import { useDevKeyboardShortcut } from '../hooks/useDevKeyboardShortcut';
import {
  useDevDomInspector,
  generateCssSelector,
  inferComponentName,
  extractQuestionMetadataFromElement,
  type InspectedElementInfo,
} from '../hooks/useDevDomInspector';
import {
  captureScreenSnapshot,
  extractImageFromClipboard,
  collectDomContext,
} from '../utils/devSnapshot';
import { DevWidget } from '../components/dev/DevWidget';
import { DevNoteModal, MarkdownPreview } from '../components/dev/DevNoteModal';
import { getDevNotes, clearDevNotes } from '../utils/devStorage';

// Polyfill localStorage mock
let store: Record<string, string> = {};
const mockStorage: Storage = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, value: string) => {
    store[key] = value.toString();
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    store = {};
  },
  key: (index: number) => Object.keys(store)[index] || null,
  get length() {
    return Object.keys(store).length;
  },
};

if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.clear) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

describe('Adversarial & Stress Verification Suite: Milestone M2 Dev Tools', () => {
  beforeEach(() => {
    clearDevNotes();
    document.body.innerHTML = '';
    store = {};
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearDevNotes();
    document.body.innerHTML = '';
    store = {};
  });

  // =========================================================================
  // 1. useDevKeyboardShortcut Stress & Adversarial Testing
  // =========================================================================
  describe('1. useDevKeyboardShortcut Hook Stress & Edge Cases', () => {
    it('handles 100 rapid mount and unmount cycles without dangling listeners or memory leaks', () => {
      const triggerFn = vi.fn();

      for (let i = 0; i < 100; i++) {
        const { unmount } = renderHook(() => useDevKeyboardShortcut(triggerFn));
        unmount();
      }

      // Fire shortcut after 100 unmounts — must NOT trigger callback
      fireEvent.keyDown(window, {
        key: 'd',
        code: 'KeyD',
        ctrlKey: true,
        shiftKey: true,
      });

      expect(triggerFn).not.toHaveBeenCalled();
    });

    it('processes rapid bursts of 50 simultaneous keyboard shortcut triggers cleanly', () => {
      const triggerFn = vi.fn();
      const { unmount } = renderHook(() => useDevKeyboardShortcut(triggerFn));

      // 25 Ctrl+Shift+D and 25 Cmd+Shift+D (metaKey)
      for (let i = 0; i < 25; i++) {
        fireEvent.keyDown(window, {
          key: 'd',
          code: 'KeyD',
          ctrlKey: true,
          shiftKey: true,
        });
        fireEvent.keyDown(window, {
          key: 'D',
          code: 'KeyD',
          metaKey: true,
          shiftKey: true,
        });
      }

      expect(triggerFn).toHaveBeenCalledTimes(50);
      unmount();
    });

    it('rejects incomplete modifier combinations and wrong keys (zero false triggers)', () => {
      const triggerFn = vi.fn();
      const { unmount } = renderHook(() => useDevKeyboardShortcut(triggerFn));

      // 1. Only Ctrl+D (missing Shift)
      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: false });
      // 2. Only Shift+D (missing Ctrl/Meta)
      fireEvent.keyDown(window, { key: 'd', ctrlKey: false, shiftKey: true });
      // 3. Alt+Shift+D (Alt instead of Ctrl/Meta)
      fireEvent.keyDown(window, { key: 'd', altKey: true, shiftKey: true });
      // 4. Ctrl+Shift+E (Wrong key 'e')
      fireEvent.keyDown(window, { key: 'e', ctrlKey: true, shiftKey: true });
      // 5. Ctrl+Shift without key
      fireEvent.keyDown(window, { key: 'Control', ctrlKey: true, shiftKey: true });
      // 6. Meta+Alt+D (missing Shift)
      fireEvent.keyDown(window, { key: 'd', metaKey: true, altKey: true, shiftKey: false });

      expect(triggerFn).not.toHaveBeenCalled();
      unmount();
    });

    it('supports dynamic runtime enabling/disabling via enabled parameter and options object', () => {
      const triggerFn = vi.fn();
      let enabledFlag = false;

      const { rerender } = renderHook(
        ({ enabled }) => useDevKeyboardShortcut({ onTrigger: triggerFn, enabled }),
        { initialProps: { enabled: enabledFlag } }
      );

      // Disabled: should not fire
      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: true });
      expect(triggerFn).not.toHaveBeenCalled();

      // Enable dynamically
      enabledFlag = true;
      rerender({ enabled: true });
      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: true });
      expect(triggerFn).toHaveBeenCalledTimes(1);

      // Disable dynamically again
      rerender({ enabled: false });
      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: true });
      expect(triggerFn).toHaveBeenCalledTimes(1);
    });

    it('updates callback reference across re-renders without stale closures', () => {
      let stateValue = 'initial';
      const receivedValues: string[] = [];

      const { rerender } = renderHook(() => {
        useDevKeyboardShortcut(() => {
          receivedValues.push(stateValue);
        });
      });

      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: true });
      expect(receivedValues).toEqual(['initial']);

      // Mutate state & re-render
      stateValue = 'updated-value-123';
      rerender();

      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: true });
      expect(receivedValues).toEqual(['initial', 'updated-value-123']);
    });

    it('calls preventDefault on the keyboard event when shortcut matches', () => {
      const triggerFn = vi.fn();
      const { unmount } = renderHook(() => useDevKeyboardShortcut(triggerFn));

      const event = new KeyboardEvent('keydown', {
        key: 'd',
        code: 'KeyD',
        ctrlKey: true,
        shiftKey: true,
        cancelable: true,
      });
      const preventDefaultSpy = vi.spyOn(event, 'preventDefault');

      window.dispatchEvent(event);

      expect(preventDefaultSpy).toHaveBeenCalled();
      expect(triggerFn).toHaveBeenCalledTimes(1);
      unmount();
    });
  });

  // =========================================================================
  // 2. useDevDomInspector Stress & Adversarial Testing
  // =========================================================================
  describe('2. useDevDomInspector Hook & Selector Utilities', () => {
    it('cleans up overlay and tooltip elements on 50 rapid toggle / unmount cycles with zero DOM leakage', () => {
      for (let i = 0; i < 50; i++) {
        const { result, unmount } = renderHook(() => useDevDomInspector());

        act(() => {
          result.current.startInspect();
        });

        expect(result.current.isInspecting).toBe(true);

        // Simulate move to ensure overlay/tooltip created
        fireEvent.mouseMove(window, { clientX: 100, clientY: 100 });

        act(() => {
          result.current.stopInspect();
        });
        expect(result.current.isInspecting).toBe(false);

        act(() => {
          result.current.toggleInspect();
        });
        expect(result.current.isInspecting).toBe(true);

        // Unmount while inspecting is active
        unmount();

        // Verify overlay and tooltip removed from document
        expect(document.getElementById('dev-dom-inspector-overlay')).toBeNull();
        expect(document.getElementById('dev-dom-inspector-tooltip')).toBeNull();
      }
    });

    it('ignores clicks and hovers on data-dev-ignore, data-dev-tool, overlay, and tooltip elements', () => {
      const onSelect = vi.fn();
      const { result } = renderHook(() => useDevDomInspector({ onElementSelect: onSelect }));

      // Setup DOM with dev tool and ignored elements
      const devContainer = document.createElement('div');
      devContainer.setAttribute('data-dev-tool', 'true');
      const innerIgnoredBtn = document.createElement('button');
      innerIgnoredBtn.setAttribute('data-dev-ignore', 'true');
      innerIgnoredBtn.textContent = 'Dev Action';
      devContainer.appendChild(innerIgnoredBtn);
      document.body.appendChild(devContainer);

      act(() => {
        result.current.startInspect();
      });

      // 1. Click on devContainer
      fireEvent.click(devContainer);
      expect(onSelect).not.toHaveBeenCalled();
      expect(result.current.isInspecting).toBe(true);

      // 2. Click on innerIgnoredBtn
      fireEvent.click(innerIgnoredBtn);
      expect(onSelect).not.toHaveBeenCalled();
      expect(result.current.isInspecting).toBe(true);

      // 3. Mouse move over dev tool hides overlay
      fireEvent.mouseMove(window, { clientX: 0, clientY: 0 });
      const overlay = document.getElementById('dev-dom-inspector-overlay');
      if (overlay) {
        expect(overlay.style.display).toBe('none');
      }

      act(() => {
        result.current.stopInspect();
      });
    });

    it('handles 50-level deeply nested DOM hierarchy and accurately resolves CSS selectors', () => {
      let currentParent: HTMLElement = document.body;
      const createdNodes: HTMLElement[] = [];

      for (let level = 1; level <= 50; level++) {
        const node = document.createElement(level % 2 === 0 ? 'section' : 'div');
        node.className = `level-${level} container-box`;
        if (level === 25) {
          node.setAttribute('data-testid', 'mid-level-anchor');
        }
        if (level === 50) {
          node.id = 'deepest-leaf-node';
          node.textContent = 'Deep Leaf Content';
        }
        currentParent.appendChild(node);
        createdNodes.push(node);
        currentParent = node;
      }

      const leaf = document.getElementById('deepest-leaf-node')!;
      expect(leaf).not.toBeNull();

      // generateCssSelector on element with ID
      expect(generateCssSelector(leaf)).toBe('#deepest-leaf-node');

      // generateCssSelector on element with testid
      const midAnchor = document.querySelector('[data-testid="mid-level-anchor"]')!;
      expect(generateCssSelector(midAnchor)).toBe('[data-testid="mid-level-anchor"]');

      // generateCssSelector on anonymous deep node without id/testid
      const anonymousNode = createdNodes[40];
      const selector = generateCssSelector(anonymousNode);
      expect(selector).toBeDefined();
      expect(typeof selector).toBe('string');
      expect(selector.length).toBeGreaterThan(0);
    });

    it('filters Tailwind CSS utility characters (colons, slashes, brackets) in generateCssSelector', () => {
      const weirdElement = document.createElement('button');
      weirdElement.className = 'hover:bg-indigo-500 w-1/2 p-[10px] text-xs font-bold';
      document.body.appendChild(weirdElement);

      const selector = generateCssSelector(weirdElement);
      // Colon, slash, and square brackets should be omitted from class selector
      expect(selector).not.toContain('hover:');
      expect(selector).not.toContain('1/2');
      expect(selector).not.toContain('[');
      expect(selector).toBe('button.text-xs.font-bold');
    });

    it('resolves parent selector hierarchy when element has a parent container with id, testid, or tag', () => {
      // 1. Parent with ID
      const parentWithId = document.createElement('div');
      parentWithId.id = 'practice-view-container';
      const child1 = document.createElement('span');
      child1.className = 'score-badge';
      parentWithId.appendChild(child1);
      document.body.appendChild(parentWithId);

      expect(generateCssSelector(child1)).toBe('#practice-view-container > span.score-badge');

      // 2. Parent with data-testid
      const parentWithTestId = document.createElement('main');
      parentWithTestId.setAttribute('data-testid', 'test-dashboard-view');
      const child2 = document.createElement('p');
      child2.className = 'headline-text';
      parentWithTestId.appendChild(child2);
      document.body.appendChild(parentWithTestId);

      expect(generateCssSelector(child2)).toBe('[data-testid="test-dashboard-view"] > p.headline-text');
    });

    it('accurately infers component names from data-component, data-testid, and question wrappers', () => {
      // 1. data-component attribute
      const el1 = document.createElement('div');
      el1.setAttribute('data-component', 'FractionPieCanvas');
      expect(inferComponentName(el1)).toBe('FractionPieCanvas');

      // 2. data-testid in kebab-case -> PascalCase
      const el2 = document.createElement('div');
      el2.setAttribute('data-testid', 'question-renderer-card');
      expect(inferComponentName(el2)).toBe('QuestionRendererCard');

      // 3. data-testid in snake_case -> PascalCase
      const el3 = document.createElement('div');
      el3.setAttribute('data-testid', 'avatar_customizer_modal');
      expect(inferComponentName(el3)).toBe('AvatarCustomizerModal');

      // 4. Nested child inside question container
      const qWrapper = document.createElement('div');
      qWrapper.setAttribute('data-question-id', 'math_geom_01');
      const innerSpan = document.createElement('span');
      qWrapper.appendChild(innerSpan);
      expect(inferComponentName(innerSpan)).toBe('QuestionRenderer');

      // 5. Plain element with no markers
      const plainEl = document.createElement('p');
      expect(inferComponentName(plainEl)).toBeUndefined();
    });

    it('extracts complete and partial question metadata with malformed attribute resilience', () => {
      const qDiv = document.createElement('div');
      qDiv.setAttribute('data-question-id', 'eng_l3_grammar_02');
      qDiv.setAttribute('data-question-topic', 'Simple Past');
      qDiv.setAttribute('data-question-level', '3');
      qDiv.setAttribute('data-question-subject', 'english');
      qDiv.setAttribute('data-question-text', 'Fill in the blank: Yesterday she ___ to school.');
      document.body.appendChild(qDiv);

      const meta = extractQuestionMetadataFromElement(qDiv);
      expect(meta).toBeDefined();
      expect(meta?.questionId).toBe('eng_l3_grammar_02');
      expect(meta?.topic).toBe('Simple Past');
      expect(meta?.level).toBe(3);
      expect(meta?.subject).toBe('english');
      expect(meta?.questionText).toContain('Yesterday she');

      // Malformed NaN level & unknown subject
      qDiv.setAttribute('data-question-level', 'not-a-number');
      qDiv.setAttribute('data-question-subject', 'history'); // invalid subject
      const metaMalformed = extractQuestionMetadataFromElement(qDiv);
      expect(metaMalformed?.level).toBeUndefined();
      expect(metaMalformed?.subject).toBeUndefined();
    });

    it('truncates textSnippet to maximum 80 characters', () => {
      const onSelect = vi.fn();
      const { result } = renderHook(() => useDevDomInspector({ onElementSelect: onSelect }));

      const longTextEl = document.createElement('p');
      longTextEl.id = 'long-text-paragraph';
      const longText = 'A'.repeat(200);
      longTextEl.textContent = longText;
      document.body.appendChild(longTextEl);

      act(() => {
        result.current.startInspect();
      });

      fireEvent.click(longTextEl);

      expect(onSelect).toHaveBeenCalledTimes(1);
      const inspected = onSelect.mock.calls[0][0] as InspectedElementInfo;
      expect(inspected.textSnippet).toBeDefined();
      expect(inspected.textSnippet!.length).toBe(80);
      expect(inspected.textSnippet).toBe('A'.repeat(80));
    });

    it('triggers onCancel when Escape key is pressed during inspection', () => {
      const onCancel = vi.fn();
      const { result } = renderHook(() => useDevDomInspector({ onCancel }));

      act(() => {
        result.current.startInspect();
      });
      expect(result.current.isInspecting).toBe(true);

      fireEvent.keyDown(window, { key: 'Escape' });

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(result.current.isInspecting).toBe(false);
    });

    it('selects clicked element, stops inspection, and delivers complete InspectedElementInfo', () => {
      const onSelect = vi.fn();
      const { result } = renderHook(() => useDevDomInspector({ onElementSelect: onSelect }));

      const targetBtn = document.createElement('button');
      targetBtn.id = 'submit-answer-btn';
      targetBtn.className = 'btn-primary active';
      targetBtn.textContent = 'Antwort Überprüfen';
      targetBtn.setAttribute('data-component', 'QuestionControls');
      document.body.appendChild(targetBtn);

      act(() => {
        result.current.startInspect();
      });

      // Hover over element
      fireEvent.mouseMove(window, { clientX: 50, clientY: 50 });

      // Click element
      fireEvent.click(targetBtn);

      expect(onSelect).toHaveBeenCalledTimes(1);
      const inspected: InspectedElementInfo = onSelect.mock.calls[0][0];
      expect(inspected.selector).toBe('#submit-answer-btn');
      expect(inspected.tag).toBe('button');
      expect(inspected.id).toBe('submit-answer-btn');
      expect(inspected.component).toBe('QuestionControls');
      expect(inspected.textSnippet).toBe('Antwort Überprüfen');
      expect(result.current.isInspecting).toBe(false);
    });
  });

  // =========================================================================
  // 3. devSnapshot Screen Capture & Clipboard Extraction Adversarial Testing
  // =========================================================================
  describe('3. devSnapshot Screen Capture & Clipboard Extraction', () => {
    it('gracefully handles missing navigator.mediaDevices / getDisplayMedia without crashing', async () => {
      const originalMediaDevices = navigator.mediaDevices;

      // 1. navigator.mediaDevices = undefined
      Object.defineProperty(navigator, 'mediaDevices', {
        value: undefined,
        configurable: true,
        writable: true,
      });
      const res1 = await captureScreenSnapshot();
      expect(res1).toBeNull();

      // 2. getDisplayMedia not a function
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {},
        configurable: true,
        writable: true,
      });
      const res2 = await captureScreenSnapshot();
      expect(res2).toBeNull();

      Object.defineProperty(navigator, 'mediaDevices', {
        value: originalMediaDevices,
        configurable: true,
        writable: true,
      });
    });

    it('gracefully handles user rejection (NotAllowedError, AbortError) during screen capture', async () => {
      const mockGetDisplayMedia = vi.fn().mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'));
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getDisplayMedia: mockGetDisplayMedia },
        configurable: true,
        writable: true,
      });

      const result = await captureScreenSnapshot();
      expect(result).toBeNull();
      expect(mockGetDisplayMedia).toHaveBeenCalled();
    });

    it('handles stream with 0 video tracks gracefully', async () => {
      const mockStream = {
        getVideoTracks: () => [],
        getTracks: () => [],
      };

      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getDisplayMedia: vi.fn().mockResolvedValue(mockStream) },
        configurable: true,
        writable: true,
      });

      const result = await captureScreenSnapshot();
      expect(result).toBeNull();
    });

    it('cleans up all media stream tracks even when canvas export throws', async () => {
      const stopTrack1 = vi.fn();
      const stopTrack2 = vi.fn();
      const mockStream = {
        getVideoTracks: () => [{ stop: stopTrack1 }],
        getTracks: () => [{ stop: stopTrack1 }, { stop: stopTrack2 }],
      };

      const mockGetDisplayMedia = vi.fn().mockResolvedValue(mockStream);
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getDisplayMedia: mockGetDisplayMedia },
        configurable: true,
        writable: true,
      });

      // Force canvas error
      vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => {
        throw new Error('Canvas tainted / export failure');
      });

      const result = await captureScreenSnapshot(1280, 0.7);
      expect(result).toBeNull();
      expect(stopTrack1).toHaveBeenCalled();
      expect(stopTrack2).toHaveBeenCalled();
    });

    it('accurately downsamples 4K/8K resolution video frames to maxWidth maintaining aspect ratio', async () => {
      const stopTrack = vi.fn();
      const mockStream = {
        getVideoTracks: () => [{ stop: stopTrack }],
        getTracks: () => [{ stop: stopTrack }],
      };

      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getDisplayMedia: vi.fn().mockResolvedValue(mockStream) },
        configurable: true,
        writable: true,
      });

      if (!HTMLCanvasElement.prototype.getContext) {
        HTMLCanvasElement.prototype.getContext = (() => ({})) as any;
      }

      let capturedCanvasWidth = 0;
      let capturedCanvasHeight = 0;
      const mockDrawImage = vi.fn();

      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
        capturedCanvasWidth = this.width;
        capturedCanvasHeight = this.height;
        return {
          drawImage: mockDrawImage,
        } as unknown as CanvasRenderingContext2D;
      });

      vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,downsampled_snapshot');

      // Mock video element with 4K resolution (3840x2160)
      const origCreateElement = document.createElement.bind(document);
      vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
        const el = origCreateElement(tagName);
        if (tagName === 'video') {
          Object.defineProperty(el, 'videoWidth', { value: 3840 });
          Object.defineProperty(el, 'videoHeight', { value: 2160 });
          (el as HTMLVideoElement).play = vi.fn().mockResolvedValue(undefined);
        }
        return el;
      });

      const dataUrl = await captureScreenSnapshot(1280, 0.8);

      expect(dataUrl).toBe('data:image/jpeg;base64,downsampled_snapshot');
      expect(capturedCanvasWidth).toBe(1280);
      expect(capturedCanvasHeight).toBe(720); // 2160 * (1280 / 3840) = 720
      expect(stopTrack).toHaveBeenCalled();
    });

    it('extractImageFromClipboard handles corrupted, empty, text-only, and non-image payloads', async () => {
      // 1. null / undefined
      expect(await extractImageFromClipboard(null)).toBeNull();
      expect(await extractImageFromClipboard(undefined)).toBeNull();

      // 2. Text-only ClipboardEvent
      const textItem = {
        type: 'text/plain',
        getAsFile: () => null,
      };
      const textClipboard = {
        clipboardData: {
          items: [textItem],
          files: [],
        },
      } as unknown as ClipboardEvent;
      expect(await extractImageFromClipboard(textClipboard)).toBeNull();

      // 3. Non-image Blob (e.g. application/pdf)
      const pdfBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
      expect(await extractImageFromClipboard(pdfBlob)).toBeNull();

      // 4. Valid PNG Blob
      const pngBlob = new Blob(['fake-png-content'], { type: 'image/png' });
      const pngResult = await extractImageFromClipboard(pngBlob);
      expect(pngResult).not.toBeNull();
      expect(pngResult).toContain('data:image/png;base64');
    });

    it('extractImageFromClipboard handles drag and drop with files', async () => {
      const jpegFile = new File(['fake-jpeg'], 'photo.jpg', { type: 'image/jpeg' });
      const dragEvt = {
        dataTransfer: {
          files: [jpegFile],
          items: [],
        },
      } as unknown as DragEvent;

      const result = await extractImageFromClipboard(dragEvt);
      expect(result).not.toBeNull();
      expect(result).toContain('data:image/jpeg;base64');
    });

    it('collectDomContext safely gathers viewport, route, active student, and complex question answer structures', () => {
      window.innerWidth = 1440;
      window.innerHeight = 900;

      // Complex question with JSON array answer
      const qContainer = document.createElement('div');
      qContainer.setAttribute('data-question-id', 'math_l5_dragsort');
      qContainer.setAttribute('data-question-topic', 'Sortierung');
      qContainer.setAttribute('data-question-level', '5');
      qContainer.setAttribute('data-question-subject', 'math');
      qContainer.setAttribute('data-question-text', 'Sortiere die Zahlen aufsteigend');
      qContainer.setAttribute('data-question-answer', JSON.stringify(['1/4', '1/2', '3/4', '1']));
      document.body.appendChild(qContainer);

      localStorage.setItem('nachhilfe_active_student', 'Max Mustermann');
      localStorage.setItem('nachhilfe_active_session_id', 'session_adv_999');

      const ctx = collectDomContext();

      expect(ctx.viewport).toEqual({ width: 1440, height: 900 });
      expect(ctx.questionMetadata?.questionId).toBe('math_l5_dragsort');
      expect(ctx.questionMetadata?.correctAnswer).toEqual(['1/4', '1/2', '3/4', '1']);
      expect(ctx.context?.studentName).toBe('Max Mustermann');
      expect(ctx.context?.activeSessionId).toBe('session_adv_999');
    });
  });

  // =========================================================================
  // 4. DevWidget & DevNoteModal Integration Stress Testing
  // =========================================================================
  describe('4. DevWidget & DevNoteModal Interactive Integration', () => {
    it('toggles widget between pill and full menu card across 20 rapid interactions', () => {
      render(<DevWidget />);

      for (let i = 0; i < 10; i++) {
        // Pill click opens menu
        const pill = screen.getByTestId('dev-widget-pill');
        fireEvent.click(pill);
        expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

        // Collapse chevron closes menu
        const collapseBtn = screen.getByTestId('dev-widget-collapse-btn');
        fireEvent.click(collapseBtn);
        expect(screen.getByTestId('dev-widget-pill')).toBeDefined();
      }
    });

    it('dispatches timer control custom events with correct payload on button clicks', () => {
      const fastForwardListener = vi.fn();
      const expireListener = vi.fn();

      window.addEventListener('dev:timer-fast-forward', fastForwardListener);
      window.addEventListener('dev:timer-expire', expireListener);

      render(<DevWidget initialExpanded={true} />);

      const ffBtn = screen.getByTestId('dev-widget-action-timer-ff');
      const expireBtn = screen.getByTestId('dev-widget-action-timer-expire');

      fireEvent.click(ffBtn);
      expect(fastForwardListener).toHaveBeenCalledTimes(1);
      expect((fastForwardListener.mock.calls[0][0] as CustomEvent).detail).toEqual({ seconds: 60 });

      fireEvent.click(expireBtn);
      expect(expireListener).toHaveBeenCalledTimes(1);
      expect((expireListener.mock.calls[0][0] as CustomEvent).detail).toEqual({ expire: true });

      window.removeEventListener('dev:timer-fast-forward', fastForwardListener);
      window.removeEventListener('dev:timer-expire', expireListener);
    });

    it('renders Markdown preview correctly with headers, lists, quotes, inline bold, and code', () => {
      const sampleMarkdown = `# Main Title
## Section 1
### Subsection
- Bullet 1
* Bullet 2
> Blockquote note
**Important text** and \`variableName\` in one line.`;

      render(<MarkdownPreview content={sampleMarkdown} />);

      expect(screen.getByText('Main Title')).toBeDefined();
      expect(screen.getByText('Section 1')).toBeDefined();
      expect(screen.getByText('Subsection')).toBeDefined();
      expect(screen.getByText('Bullet 1')).toBeDefined();
      expect(screen.getByText('Bullet 2')).toBeDefined();
      expect(screen.getByText('Blockquote note')).toBeDefined();
      expect(screen.getByText('Important text')).toBeDefined();
      expect(screen.getByText('variableName')).toBeDefined();
    });

    it('saves 10 successive dev notes and retrieves all with proper schema integrity', async () => {
      const onClose = vi.fn();

      for (let i = 1; i <= 10; i++) {
        const { unmount } = render(
          <DevNoteModal
            isOpen={true}
            onClose={onClose}
            initialNote={{
              title: `Adversarial Note #${i}`,
              description: `Detailed description for note #${i}`,
              category: i % 2 === 0 ? 'bug' : 'question_content',
              priority: i % 3 === 0 ? 'critical' : 'medium',
            }}
          />
        );

        const saveBtn = screen.getByTestId('dev-note-save-btn');
        fireEvent.click(saveBtn);
        unmount();
      }

      const allNotes = getDevNotes();
      expect(allNotes.length).toBe(10);
      expect(allNotes[0].title).toBe('Adversarial Note #10'); // latest first
      expect(allNotes[9].title).toBe('Adversarial Note #1');

      for (const note of allNotes) {
        expect(note.id).toBeDefined();
        expect(note.createdAt).toBeDefined();
        expect(note.status).toBe('open');
      }
    });

    it('prefills DevNoteModal when an element is inspected from DevWidget', async () => {
      // Create a dummy question container
      const targetElement = document.createElement('div');
      targetElement.id = 'target-pie-chart';
      targetElement.setAttribute('data-component', 'FractionPieQuestion');
      targetElement.setAttribute('data-question-id', 'math_fractions_07');
      targetElement.setAttribute('data-question-topic', 'Kreissektoren');
      targetElement.setAttribute('data-question-level', '4');
      targetElement.setAttribute('data-question-subject', 'math');
      targetElement.textContent = 'Wähle 3 von 4 Teilen aus';
      document.body.appendChild(targetElement);

      render(<DevWidget initialExpanded={true} />);

      const inspectBtn = screen.getByTestId('dev-widget-action-inspect');
      fireEvent.click(inspectBtn);

      // Click on target element
      fireEvent.click(targetElement);

      // DevNoteModal should automatically open prefilled with target metadata
      await waitFor(() => {
        expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      });

      const titleInput = screen.getByTestId('dev-note-title-input') as HTMLInputElement;
      expect(titleInput.value).toContain('Inspect: <div> #target-pie-chart');

      const descInput = screen.getByTestId('dev-note-description-input') as HTMLTextAreaElement;
      expect(descInput.value).toContain('Wähle 3 von 4 Teilen aus');
    });
  });
});
