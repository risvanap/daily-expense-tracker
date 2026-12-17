import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Manages a single timed Undo toast notification (5-second window).
 */
export function useUndoToast(durationMs = 5000) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showUndo = useCallback(
    ({ message, onUndo }) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      const id = Date.now();
      setToast({ id, message, onUndo, durationMs });
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  const triggerUndo = useCallback(() => {
    if (!toast) return;
    const undoFn = toast.onUndo;
    dismiss();
    if (typeof undoFn === 'function') {
      undoFn();
    }
  }, [toast, dismiss]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { toast, showUndo, triggerUndo, dismiss };
}
