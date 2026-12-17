import { useEffect } from 'react';

/**
 * Registers a keyboard shortcut while ignoring keystrokes inside form controls.
 */
export function useKeyboardShortcut(key, callback, { enabled = true, allowInInput = false } = {}) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (!allowInInput) {
        const tag = event.target?.tagName?.toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          event.target?.isContentEditable;
        if (isEditable) return;
      }

      if (event.key.toLowerCase() === key.toLowerCase()) {
        event.preventDefault();
        callback(event);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, callback, enabled, allowInInput]);
}
