import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, cleanup } from '@testing-library/react';
import { useDevKeyboardShortcut } from '../hooks/useDevKeyboardShortcut';

describe('useDevKeyboardShortcut Hook', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('triggers callback on Ctrl+Shift+D', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut(callback));

    const event = new KeyboardEvent('keydown', {
      key: 'd',
      code: 'KeyD',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    window.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('triggers callback on Cmd+Shift+D (metaKey on macOS)', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut(callback));

    const event = new KeyboardEvent('keydown', {
      key: 'D',
      code: 'KeyD',
      metaKey: true,
      shiftKey: true,
      cancelable: true,
    });
    window.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('supports options object format { onTrigger, enabled }', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut({ onTrigger: callback, enabled: true }));

    const event = new KeyboardEvent('keydown', {
      key: 'd',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    window.dispatchEvent(event);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('does not trigger when enabled is false', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut(callback, false));

    const event = new KeyboardEvent('keydown', {
      key: 'd',
      ctrlKey: true,
      shiftKey: true,
    });
    window.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('does not trigger when Ctrl/Meta is missing', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut(callback));

    const event = new KeyboardEvent('keydown', {
      key: 'd',
      ctrlKey: false,
      metaKey: false,
      shiftKey: true,
    });
    window.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('does not trigger when Shift is missing', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut(callback));

    const event = new KeyboardEvent('keydown', {
      key: 'd',
      ctrlKey: true,
      shiftKey: false,
    });
    window.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('does not trigger for a different key (e.g. Ctrl+Shift+E)', () => {
    const callback = vi.fn();
    renderHook(() => useDevKeyboardShortcut(callback));

    const event = new KeyboardEvent('keydown', {
      key: 'e',
      code: 'KeyE',
      ctrlKey: true,
      shiftKey: true,
    });
    window.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });

  it('cleans up event listener upon unmount', () => {
    const callback = vi.fn();
    const { unmount } = renderHook(() => useDevKeyboardShortcut(callback));

    unmount();

    const event = new KeyboardEvent('keydown', {
      key: 'd',
      ctrlKey: true,
      shiftKey: true,
    });
    window.dispatchEvent(event);

    expect(callback).not.toHaveBeenCalled();
  });
});
