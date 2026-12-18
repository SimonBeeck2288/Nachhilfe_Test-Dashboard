import { useEffect, useRef } from 'react';

export interface UseDevKeyboardShortcutOptions {
  enabled?: boolean;
  onTrigger: () => void;
}

/**
 * Hook to register global keyboard shortcut for Developer Mode (Ctrl+Shift+D or Cmd+Shift+D).
 *
 * @param onTriggerOrCallback Callback function to invoke when shortcut is pressed, or an options object.
 * @param enabled Optional boolean flag to enable/disable the shortcut listener (defaults to true).
 */
export function useDevKeyboardShortcut(
  onTriggerOrCallback: (() => void) | UseDevKeyboardShortcutOptions,
  enabled: boolean = true
): void {
  // Normalize callback and enabled flag
  const callback = typeof onTriggerOrCallback === 'function'
    ? onTriggerOrCallback
    : onTriggerOrCallback.onTrigger;

  const isEnabled = typeof onTriggerOrCallback === 'function'
    ? enabled
    : (onTriggerOrCallback.enabled ?? true);

  // Keep latest callback ref to prevent stale closures while avoiding re-subscribing unnecessarily
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!isEnabled || typeof window === 'undefined') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if key is 'D' or 'd' (or KeyD)
      const isKeyD = event.key === 'd' || event.key === 'D' || event.code === 'KeyD';
      const hasModifier = event.ctrlKey || event.metaKey;
      const hasShift = event.shiftKey;

      if (isKeyD && hasModifier && hasShift) {
        event.preventDefault();
        callbackRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isEnabled]);
}

export default useDevKeyboardShortcut;
