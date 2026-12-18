import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { DevWidget } from '../components/dev/DevWidget';
import { DevNoteModal, MarkdownPreview } from '../components/dev/DevNoteModal';
import { getDevNotes, clearDevNotes, saveDevNote } from '../utils/devStorage';

// Mock localStorage if running in Node environment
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

describe('DevWidget & DevNoteModal Empirical Adversarial Stress Suite', () => {
  beforeEach(() => {
    clearDevNotes();
    document.body.innerHTML = '';
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
    // Set standard window dimensions
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 768 });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearDevNotes();
    document.body.innerHTML = '';
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
  });

  describe('1. Dragging Boundaries & Window Edge Clamping', () => {
    it('clamps widget position to min bounds (8px) when dragged to extreme negative coordinates', () => {
      render(<DevWidget initialExpanded={false} />);
      const pill = screen.getByTestId('dev-widget-pill');
      const widget = screen.getByTestId('dev-widget');

      // Drag to far top-left offscreen (-500, -500)
      fireEvent.pointerDown(pill, { clientX: 200, clientY: 400, button: 0 });
      fireEvent(window, new PointerEvent('pointermove', { clientX: -500, clientY: -500 }));
      fireEvent(window, new PointerEvent('pointerup', { clientX: -500, clientY: -500 }));

      // Left and top should be clamped to 8px minimum
      expect(widget.style.left).toBe('8px');
      expect(widget.style.top).toBe('8px');
    });

    it('clamps widget position to max bounds (window width/height minus widget dimensions minus 8px)', () => {
      render(<DevWidget initialExpanded={false} />);
      const pill = screen.getByTestId('dev-widget-pill');
      const widget = screen.getByTestId('dev-widget');

      // Drag to far bottom-right offscreen (5000, 5000)
      fireEvent.pointerDown(pill, { clientX: 100, clientY: 100, button: 0 });
      fireEvent(window, new PointerEvent('pointermove', { clientX: 5000, clientY: 5000 }));
      fireEvent(window, new PointerEvent('pointerup', { clientX: 5000, clientY: 5000 }));

      const leftNum = parseInt(widget.style.left.replace('px', ''), 10);
      const topNum = parseInt(widget.style.top.replace('px', ''), 10);

      // Clamped within window boundaries
      expect(leftNum).toBeLessThanOrEqual(1024 - 8);
      expect(topNum).toBeLessThanOrEqual(768 - 8);
      expect(leftNum).toBeGreaterThan(0);
      expect(topNum).toBeGreaterThan(0);
    });

    it('ignores drag attempt when non-primary mouse button (e.g. right click, button=2) is pressed', () => {
      render(<DevWidget initialExpanded={false} />);
      const pill = screen.getByTestId('dev-widget-pill');
      const widget = screen.getByTestId('dev-widget');
      const initialLeft = widget.style.left;
      const initialTop = widget.style.top;

      // Pointer down with button 2 (context menu / right click)
      fireEvent.pointerDown(pill, { clientX: 100, clientY: 100, button: 2, pointerType: 'mouse' });
      fireEvent(window, new PointerEvent('pointermove', { clientX: 300, clientY: 300 }));
      fireEvent(window, new PointerEvent('pointerup', { clientX: 300, clientY: 300 }));

      expect(widget.style.left).toBe(initialLeft);
      expect(widget.style.top).toBe(initialTop);
    });

    it('distinguishes between small jitter (<5px click) and actual drag (>5px)', () => {
      render(<DevWidget initialExpanded={false} />);
      const pill = screen.getByTestId('dev-widget-pill');

      // 1. Tiny jitter (< 5px) should still count as click and toggle expand
      fireEvent.pointerDown(pill, { clientX: 50, clientY: 50, button: 0 });
      fireEvent(window, new PointerEvent('pointermove', { clientX: 52, clientY: 51 }));
      fireEvent(window, new PointerEvent('pointerup', { clientX: 52, clientY: 51 }));
      fireEvent.click(pill);

      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

      // 2. Large drag (> 5px) should move and NOT toggle expand
      const header = screen.getByTestId('dev-widget-menu').querySelector('div');
      expect(header).toBeDefined();
      if (header) {
        fireEvent.pointerDown(header, { clientX: 100, clientY: 100, button: 0 });
        fireEvent(window, new PointerEvent('pointermove', { clientX: 200, clientY: 200 }));
        fireEvent(window, new PointerEvent('pointerup', { clientX: 200, clientY: 200 }));
      }
      // Menu should still be expanded
      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();
    });
  });

  describe('2. State Transitions & Keyboard Shortcut Permutations', () => {
    it('supports Cmd+Shift+D (Mac metaKey) and Ctrl+Shift+D (Windows/Linux ctrlKey)', () => {
      render(<DevWidget initialExpanded={false} />);
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Mac Cmd+Shift+D
      fireEvent.keyDown(window, { key: 'd', metaKey: true, shiftKey: true });
      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

      // Mac Cmd+Shift+D to collapse
      fireEvent.keyDown(window, { key: 'd', metaKey: true, shiftKey: true });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Uppercase 'D' with Ctrl+Shift
      fireEvent.keyDown(window, { key: 'D', ctrlKey: true, shiftKey: true });
      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

      // KeyCode 'KeyD'
      fireEvent.keyDown(window, { code: 'KeyD', ctrlKey: true, shiftKey: true });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
    });

    it('does not trigger shortcut when modifier keys are missing', () => {
      render(<DevWidget initialExpanded={false} />);

      // Only 'd'
      fireEvent.keyDown(window, { key: 'd' });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Ctrl+D without Shift
      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: false });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Shift+D without Ctrl/Cmd
      fireEvent.keyDown(window, { key: 'd', ctrlKey: false, metaKey: false, shiftKey: true });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
    });

    it('navigates via callback or window.location.href fallback', () => {
      const customNav = vi.fn();
      const { rerender } = render(<DevWidget initialExpanded={true} onNavigateToWorkbench={customNav} />);

      const navBtn = screen.getByTestId('dev-widget-action-workbench');
      fireEvent.click(navBtn);
      expect(customNav).toHaveBeenCalledTimes(1);

      // Re-render without custom callback, tests fallback
      rerender(<DevWidget initialExpanded={true} />);
      const navBtn2 = screen.getByTestId('dev-widget-action-workbench');
      expect(() => fireEvent.click(navBtn2)).not.toThrow();
    });
  });

  describe('3. Timer Event Dispatch & Feedback Durations', () => {
    it('dispatches dev:timer-fast-forward and shows timed feedback message', async () => {
      const eventSpy = vi.fn();
      window.addEventListener('dev:timer-fast-forward', eventSpy);

      render(<DevWidget initialExpanded={true} />);
      const ffBtn = screen.getByTestId('dev-widget-action-timer-ff');
      fireEvent.click(ffBtn);

      expect(eventSpy).toHaveBeenCalledTimes(1);
      const detail = (eventSpy.mock.calls[0][0] as CustomEvent).detail;
      expect(detail).toEqual({ seconds: 60 });

      // Feedback message in UI
      expect(screen.getByText(/\+60s forwarded/i)).toBeDefined();

      window.removeEventListener('dev:timer-fast-forward', eventSpy);
    });

    it('dispatches dev:timer-expire and shows timed feedback message', async () => {
      const eventSpy = vi.fn();
      window.addEventListener('dev:timer-expire', eventSpy);

      render(<DevWidget initialExpanded={true} />);
      const expireBtn = screen.getByTestId('dev-widget-action-timer-expire');
      fireEvent.click(expireBtn);

      expect(eventSpy).toHaveBeenCalledTimes(1);
      const detail = (eventSpy.mock.calls[0][0] as CustomEvent).detail;
      expect(detail).toEqual({ expire: true });

      // Feedback message in UI
      expect(screen.getByText(/Timer expired/i)).toBeDefined();

      window.removeEventListener('dev:timer-expire', eventSpy);
    });

    it('handles repeated rapid timer fast-forward dispatches', () => {
      const eventSpy = vi.fn();
      window.addEventListener('dev:timer-fast-forward', eventSpy);

      render(<DevWidget initialExpanded={true} />);
      const ffBtn = screen.getByTestId('dev-widget-action-timer-ff');

      for (let i = 0; i < 5; i++) {
        fireEvent.click(ffBtn);
      }

      expect(eventSpy).toHaveBeenCalledTimes(5);
      window.removeEventListener('dev:timer-fast-forward', eventSpy);
    });
  });

  describe('4. MarkdownPreview Component Rendering Stress Tests', () => {
    it('renders empty placeholder for empty, blank, or whitespace-only markdown', () => {
      const { rerender } = render(<MarkdownPreview content="" />);
      expect(screen.getByText(/No description provided yet/i)).toBeDefined();

      rerender(<MarkdownPreview content="    " />);
      expect(screen.getByText(/No description provided yet/i)).toBeDefined();

      rerender(<MarkdownPreview content={"\n\n\t"} />);
      expect(screen.getByText(/No description provided yet/i)).toBeDefined();
    });

    it('renders headers (#, ##, ###), lists (-, *), and blockquotes (>) properly', () => {
      const markdown = `# Level 1 Header
## Level 2 Header
### Level 3 Header
- List item alpha
* List item beta
> Blockquote note text
Normal paragraph line`;

      render(<MarkdownPreview content={markdown} />);

      expect(screen.getByText('Level 1 Header')).toBeDefined();
      expect(screen.getByText('Level 2 Header')).toBeDefined();
      expect(screen.getByText('Level 3 Header')).toBeDefined();
      expect(screen.getByText('List item alpha')).toBeDefined();
      expect(screen.getByText('List item beta')).toBeDefined();
      expect(screen.getByText('Blockquote note text')).toBeDefined();
      expect(screen.getByText('Normal paragraph line')).toBeDefined();
    });

    it('renders inline formatting: bold **text** and code `snippet` safely', () => {
      const markdown = `This is **bold text** and this is \`const x = 42;\` in code.`;
      const { container } = render(<MarkdownPreview content={markdown} />);

      const strongEl = container.querySelector('strong');
      expect(strongEl).not.toBeNull();
      expect(strongEl?.textContent).toBe('bold text');

      const codeEl = container.querySelector('code');
      expect(codeEl).not.toBeNull();
      expect(codeEl?.textContent).toBe('const x = 42;');
    });

    it('safely handles adversarial and special characters (HTML, regex symbols, unicode)', () => {
      const adversarialMd = `### Security & XSS Test
<script>alert("xss")</script>
Special regex chars: $1.00 + (3 * [4 - 2]) / {5} ^ 2 ? \\
Emoji text: 🚀 🧠 ✨ 🛠️
**Bold with <tags>** and \`code with <script>\``;

      const { container } = render(<MarkdownPreview content={adversarialMd} />);

      expect(screen.getByText('Security & XSS Test')).toBeDefined();
      expect(container.textContent).toContain('<script>alert("xss")</script>');
      expect(container.textContent).toContain('Special regex chars');
      expect(container.textContent).toContain('🚀 🧠 ✨ 🛠️');
      expect(container.querySelector('strong')?.textContent).toBe('Bold with <tags>');
      expect(container.querySelector('code')?.textContent).toBe('code with <script>');
    });
  });

  describe('5. DevNoteModal Form Operations, Persistence & Clipboard Integration', () => {
    it('creates and persists a full developer note with custom metadata', () => {
      const onSave = vi.fn();
      const onClose = vi.fn();

      render(<DevNoteModal isOpen={true} onClose={onClose} onSave={onSave} />);

      // Fill in fields
      fireEvent.change(screen.getByTestId('dev-note-title-input'), {
        target: { value: 'Geometry Canvas Scale Issue' },
      });
      fireEvent.change(screen.getByTestId('dev-note-description-input'), {
        target: { value: 'Canvas width overflows on 320px viewport' },
      });
      fireEvent.change(screen.getByTestId('dev-note-category-select'), {
        target: { value: 'question_content' },
      });
      fireEvent.change(screen.getByTestId('dev-note-priority-select'), {
        target: { value: 'critical' },
      });

      // Toggle metadata accordion and enter route/component
      fireEvent.click(screen.getByTestId('dev-note-toggle-metadata-btn'));
      fireEvent.change(screen.getByTestId('dev-note-route-input'), {
        target: { value: '/practice' },
      });
      fireEvent.change(screen.getByTestId('dev-note-component-input'), {
        target: { value: 'GeometryDiagram' },
      });
      fireEvent.change(screen.getByTestId('dev-note-selector-input'), {
        target: { value: '#geom-canvas' },
      });

      // Save
      fireEvent.click(screen.getByTestId('dev-note-save-btn'));

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);

      const notes = getDevNotes();
      expect(notes.length).toBe(1);
      expect(notes[0].title).toBe('Geometry Canvas Scale Issue');
      expect(notes[0].category).toBe('question_content');
      expect(notes[0].priority).toBe('critical');
      expect(notes[0].route).toBe('/practice');
      expect(notes[0].component).toBe('GeometryDiagram');
      expect(notes[0].domSelector).toBe('#geom-canvas');
    });

    it('updates existing note when initialNote with an existing ID is provided', () => {
      const existing = saveDevNote({
        title: 'Original Title',
        description: 'Original Description',
        category: 'bug',
        priority: 'low',
        status: 'open',
        route: '/',
      });

      const onSave = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={() => {}} initialNote={existing} onSave={onSave} />);

      const titleInput = screen.getByTestId('dev-note-title-input');
      expect(titleInput).toBeDefined();
      expect((titleInput as HTMLInputElement).value).toBe('Original Title');

      fireEvent.change(titleInput, { target: { value: 'Updated Title After Fix' } });
      fireEvent.change(screen.getByTestId('dev-note-priority-select'), { target: { value: 'high' } });

      fireEvent.click(screen.getByTestId('dev-note-save-btn'));

      const allNotes = getDevNotes();
      // Should update the existing note, not add a new duplicate
      expect(allNotes.length).toBe(1);
      expect(allNotes[0].id).toBe(existing.id);
      expect(allNotes[0].title).toBe('Updated Title After Fix');
      expect(allNotes[0].priority).toBe('high');
    });

    it('handles "Save & Copy Antigravity Prompt" clipboard write and graceful fallback', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextMock },
        configurable: true,
        writable: true,
      });

      const onClose = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={onClose} />);

      fireEvent.change(screen.getByTestId('dev-note-title-input'), {
        target: { value: 'Multiplication Grid Bug' },
      });
      fireEvent.change(screen.getByTestId('dev-note-description-input'), {
        target: { value: 'Cell 3x4 shows 11 instead of 12' },
      });

      const copyBtn = screen.getByTestId('dev-note-save-and-copy-btn');
      fireEvent.click(copyBtn);

      expect(writeTextMock).toHaveBeenCalledTimes(1);
      const copiedText = writeTextMock.mock.calls[0][0];
      expect(copiedText).toContain('Instructions for Antigravity AI');
      expect(copiedText).toContain('[BUG]');
      expect(copiedText).toContain('Multiplication Grid Bug');
      expect(copiedText).toContain('Cell 3x4 shows 11 instead of 12');

      await waitFor(() => {
        expect(onClose).toHaveBeenCalledTimes(1);
      });
    });

    it('handles clipboard writeText rejection gracefully without throwing or crashing', async () => {
      const writeTextFailingMock = vi.fn().mockRejectedValue(new Error('Clipboard permission denied'));
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: writeTextFailingMock },
        configurable: true,
        writable: true,
      });

      const onClose = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={onClose} />);

      fireEvent.change(screen.getByTestId('dev-note-title-input'), {
        target: { value: 'Test Rejection Handling' },
      });

      const copyBtn = screen.getByTestId('dev-note-save-and-copy-btn');
      expect(() => fireEvent.click(copyBtn)).not.toThrow();

      await waitFor(() => {
        expect(onClose).toHaveBeenCalledTimes(1);
      });
    });

    it('clears snapshot data URL when trash button is clicked', () => {
      const sampleDataUrl = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      render(
        <DevNoteModal
          isOpen={true}
          onClose={() => {}}
          initialNote={{
            title: 'Note with image',
            snapshotDataUrl: sampleDataUrl,
          }}
        />
      );

      expect(screen.getByTestId('dev-note-snapshot-thumbnail')).toBeDefined();

      const clearBtn = screen.getByTestId('dev-note-clear-snapshot-btn');
      fireEvent.click(clearBtn);

      expect(screen.queryByTestId('dev-note-snapshot-thumbnail')).toBeNull();
      expect(screen.getByTestId('dev-note-snapshot-dropzone')).toBeDefined();
    });

    it('closes modal when backdrop is clicked, but NOT when modal dialog body is clicked', () => {
      const onClose = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={onClose} />);

      const modalDialog = screen.getByTestId('dev-note-modal');

      // Click on dialog backdrop itself (target === currentTarget)
      fireEvent.click(modalDialog);
      expect(onClose).toHaveBeenCalledTimes(1);

      // Click on inner title input (target !== currentTarget)
      const titleInput = screen.getByTestId('dev-note-title-input');
      fireEvent.click(titleInput);
      expect(onClose).toHaveBeenCalledTimes(1); // Not called again
    });
  });
});
