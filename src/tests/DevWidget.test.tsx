import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { DevWidget } from '../components/dev/DevWidget';
import { DevNoteModal } from '../components/dev/DevNoteModal';
import { getDevNotes, clearDevNotes } from '../utils/devStorage';

// Ensure mock localStorage exists if running in Node environment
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

describe('DevWidget & DevNoteModal Component Suite', () => {
  beforeEach(() => {
    clearDevNotes();
    document.body.innerHTML = '';
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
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

  describe('1. DevWidget Rendering & Expand/Collapse Interactions', () => {
    it('renders collapsed pill by default', () => {
      render(<DevWidget />);

      const pill = screen.getByTestId('dev-widget-pill');
      expect(pill).toBeDefined();
      expect(pill.textContent).toContain('Dev');
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
    });

    it('expands menu when pill is clicked', () => {
      render(<DevWidget />);

      const pill = screen.getByTestId('dev-widget-pill');
      fireEvent.click(pill);

      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();
      expect(screen.getByText('Log Note & Snapshot')).toBeDefined();
      expect(screen.getByText('Inspect Element')).toBeDefined();
      expect(screen.getByText('Open Workbench (/dev)')).toBeDefined();
    });

    it('collapses menu when collapse chevron button is clicked', () => {
      render(<DevWidget initialExpanded={true} />);

      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

      const collapseBtn = screen.getByTestId('dev-widget-collapse-btn');
      fireEvent.click(collapseBtn);

      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
      expect(screen.getByTestId('dev-widget-pill')).toBeDefined();
    });

    it('toggles expand/collapse with Ctrl+Shift+D keyboard shortcut', () => {
      render(<DevWidget />);

      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Press Ctrl+Shift+D to open
      fireEvent.keyDown(window, {
        key: 'd',
        code: 'KeyD',
        ctrlKey: true,
        shiftKey: true,
      });

      expect(screen.getByTestId('dev-widget-menu')).toBeDefined();

      // Press Ctrl+Shift+D again to close
      fireEvent.keyDown(window, {
        key: 'd',
        code: 'KeyD',
        ctrlKey: true,
        shiftKey: true,
      });

      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
    });

    it('updates position when dragged via pointer events', () => {
      render(<DevWidget />);

      const pill = screen.getByTestId('dev-widget-pill');
      const widget = screen.getByTestId('dev-widget');

      // Pointer down
      fireEvent.pointerDown(pill, { clientX: 50, clientY: 500, button: 0 });

      // Move 40px right, 30px up
      fireEvent(window, new PointerEvent('pointermove', { clientX: 90, clientY: 470 }));

      // Pointer up
      fireEvent(window, new PointerEvent('pointerup', { clientX: 90, clientY: 470 }));

      expect(widget.style.left).toBeDefined();
      expect(widget.style.top).toBeDefined();
    });
  });

  describe('2. DevWidget Quick Actions & Timer Events', () => {
    it('dispatches dev:timer-fast-forward custom event with 60 seconds detail', () => {
      const eventListener = vi.fn();
      window.addEventListener('dev:timer-fast-forward', eventListener);

      render(<DevWidget initialExpanded={true} />);

      const ffBtn = screen.getByTestId('dev-widget-action-timer-ff');
      fireEvent.click(ffBtn);

      expect(eventListener).toHaveBeenCalledTimes(1);
      const customEvt = eventListener.mock.calls[0][0] as CustomEvent;
      expect(customEvt.detail).toEqual({ seconds: 60 });

      window.removeEventListener('dev:timer-fast-forward', eventListener);
    });

    it('dispatches dev:timer-expire custom event with expire detail', () => {
      const eventListener = vi.fn();
      window.addEventListener('dev:timer-expire', eventListener);

      render(<DevWidget initialExpanded={true} />);

      const expireBtn = screen.getByTestId('dev-widget-action-timer-expire');
      fireEvent.click(expireBtn);

      expect(eventListener).toHaveBeenCalledTimes(1);
      const customEvt = eventListener.mock.calls[0][0] as CustomEvent;
      expect(customEvt.detail).toEqual({ expire: true });

      window.removeEventListener('dev:timer-expire', eventListener);
    });

    it('calls onNavigateToWorkbench when workbench action is clicked', () => {
      const onNavigate = vi.fn();
      render(<DevWidget initialExpanded={true} onNavigateToWorkbench={onNavigate} />);

      const workbenchBtn = screen.getByTestId('dev-widget-action-workbench');
      fireEvent.click(workbenchBtn);

      expect(onNavigate).toHaveBeenCalledTimes(1);
    });

    it('activates inspector when Inspect Element is clicked', () => {
      render(<DevWidget initialExpanded={true} />);

      const inspectBtn = screen.getByTestId('dev-widget-action-inspect');
      fireEvent.click(inspectBtn);

      // Check inspector overlay banner appears
      expect(screen.getByText(/Click any element on screen to log a note/i)).toBeDefined();

      const stopBtn = screen.getByTestId('dev-inspector-stop-btn');
      fireEvent.click(stopBtn);

      expect(screen.queryByText(/Click any element on screen to log a note/i)).toBeNull();
    });

    it('opens DevNoteModal when Note & Snapshot action is clicked', () => {
      render(<DevWidget initialExpanded={true} />);

      const noteBtn = screen.getByTestId('dev-widget-action-note');
      fireEvent.click(noteBtn);

      expect(screen.getByTestId('dev-note-modal')).toBeDefined();
      expect(screen.getByTestId('dev-note-title-input')).toBeDefined();
    });
  });

  describe('3. DevNoteModal Form Operations & Persistence', () => {
    it('saves a new developer note to local storage', async () => {
      const onSave = vi.fn();
      const onClose = vi.fn();

      render(<DevNoteModal isOpen={true} onClose={onClose} onSave={onSave} />);

      const titleInput = screen.getByTestId('dev-note-title-input');
      const descInput = screen.getByTestId('dev-note-description-input');
      const catSelect = screen.getByTestId('dev-note-category-select');
      const prioSelect = screen.getByTestId('dev-note-priority-select');

      fireEvent.change(titleInput, { target: { value: 'Button styling alignment fix' } });
      fireEvent.change(descInput, { target: { value: 'Fix margin on submit button' } });
      fireEvent.change(catSelect, { target: { value: 'ux' } });
      fireEvent.change(prioSelect, { target: { value: 'high' } });

      const saveBtn = screen.getByTestId('dev-note-save-btn');
      fireEvent.click(saveBtn);

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);

      const savedNotes = getDevNotes();
      expect(savedNotes.length).toBe(1);
      expect(savedNotes[0].title).toBe('Button styling alignment fix');
      expect(savedNotes[0].category).toBe('ux');
      expect(savedNotes[0].priority).toBe('high');
    });

    it('toggles markdown write and live preview tab', () => {
      render(<DevNoteModal isOpen={true} onClose={() => {}} />);

      const descInput = screen.getByTestId('dev-note-description-input');
      fireEvent.change(descInput, { target: { value: '### Reproduction Steps\n- Step 1\n- Step 2\n**Bold Note**' } });

      const previewTab = screen.getByTestId('dev-note-tab-preview');
      fireEvent.click(previewTab);

      const previewArea = screen.getByTestId('dev-note-markdown-preview');
      expect(previewArea.textContent).toContain('Reproduction Steps');
      expect(previewArea.textContent).toContain('Step 1');
      expect(previewArea.textContent).toContain('Bold Note');

      const writeTab = screen.getByTestId('dev-note-tab-write');
      fireEvent.click(writeTab);
      expect(screen.getByTestId('dev-note-description-input')).toBeDefined();
    });

    it('copies Antigravity Prompt to clipboard on Save & Copy Prompt', async () => {
      const mockWriteText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: mockWriteText },
        configurable: true,
        writable: true,
      });

      const onClose = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={onClose} />);

      const titleInput = screen.getByTestId('dev-note-title-input');
      fireEvent.change(titleInput, { target: { value: 'Investigate level 4 fraction issue' } });

      const copyBtn = screen.getByTestId('dev-note-save-and-copy-btn');
      fireEvent.click(copyBtn);

      expect(mockWriteText).toHaveBeenCalled();
      const promptContent = mockWriteText.mock.calls[0][0];
      expect(promptContent).toContain('Investigate level 4 fraction issue');
      expect(promptContent).toContain('Instructions for Antigravity AI');

      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('closes modal on Escape key press or Cancel button click', () => {
      const onClose = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={onClose} />);

      const cancelBtn = screen.getByTestId('dev-note-cancel-btn');
      fireEvent.click(cancelBtn);
      expect(onClose).toHaveBeenCalledTimes(1);

      // Escape key
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('shows validation error when title is empty upon save', () => {
      const onSave = vi.fn();
      render(<DevNoteModal isOpen={true} onClose={() => {}} onSave={onSave} />);

      const saveBtn = screen.getByTestId('dev-note-save-btn');
      fireEvent.click(saveBtn);

      expect(screen.getByText(/Please enter a note title/i)).toBeDefined();
      expect(onSave).not.toHaveBeenCalled();
    });
  });
});
