import { useCallback, useEffect, useRef } from 'react';

const DELAY_MS = 260;

/** Instagram-style double tap: the single-tap action waits DELAY_MS to see if a second tap comes. */
export function useDoubleTap(onDouble: () => void, onSingle?: () => void) {
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return useCallback(() => {
    const now = Date.now();
    if (now - last.current < DELAY_MS) {
      clearTimeout(timer.current);
      last.current = 0;
      onDouble();
      return;
    }
    last.current = now;
    if (onSingle) timer.current = setTimeout(onSingle, DELAY_MS);
  }, [onDouble, onSingle]);
}
