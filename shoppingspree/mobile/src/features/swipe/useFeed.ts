import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';

import { api, mediaUrl, type Product, type SwipeAction } from '@/lib/api';

const REFILL_BELOW = 4;

/** Card queue fed by the backend; refills after swipes so new cards reflect the updated taste. */
export function useFeed() {
  const [queue, setQueue] = useState<Product[]>([]);
  const [taste, setTaste] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [canUndo, setCanUndo] = useState(false);
  const fetching = useRef(false);
  const exhausted = useRef(false);
  const recentlySwiped = useRef<number[]>([]);
  const queueRef = useRef<Product[]>([]);
  // When the current top card appeared: sent as dwell time with the swipe.
  const shownAt = useRef(0);

  const setQueueBoth = useCallback((next: (q: Product[]) => Product[]) => {
    const previousTop = queueRef.current[0]?.id;
    queueRef.current = next(queueRef.current);
    if (queueRef.current[0]?.id !== previousTop) shownAt.current = Date.now();
    setQueue(queueRef.current);
  }, []);

  const refill = useCallback(async () => {
    if (fetching.current || exhausted.current || queueRef.current.length >= REFILL_BELOW) return;
    fetching.current = true;
    try {
      const exclude = [...queueRef.current.map((p) => p.id), ...recentlySwiped.current];
      const feed = await api.feed(exclude);
      exhausted.current = feed.products.length === 0;
      Image.prefetch(feed.products.slice(0, 5).map((p) => mediaUrl(p.image_url)));
      setQueueBoth((q) => [...q, ...feed.products.filter((p) => !q.some((x) => x.id === p.id))]);
      setTaste(feed.taste);
      setStatus('ready');
    } catch {
      setStatus((s) => (s === 'loading' ? 'error' : s));
    } finally {
      fetching.current = false;
    }
  }, [setQueueBoth]);

  useEffect(() => {
    refill();
  }, [refill]);

  const swipe = useCallback(
    async (product: Product, action: SwipeAction) => {
      const dwellMs = Date.now() - shownAt.current;
      setQueueBoth((q) => q.filter((p) => p.id !== product.id));
      recentlySwiped.current = [product.id, ...recentlySwiped.current].slice(0, 30);
      setCanUndo(true);
      try {
        setTaste((await api.swipe(product.id, action, dwellMs)).taste);
      } catch {
        // ponytail: swipe lost if offline; add a retry queue if demos run on flaky Wi-Fi
      }
      refill();
    },
    [refill, setQueueBoth],
  );

  const undo = useCallback(async () => {
    setCanUndo(false);
    try {
      const { product, taste: updated } = await api.undo();
      recentlySwiped.current = recentlySwiped.current.filter((id) => id !== product.id);
      setQueueBoth((q) => [product, ...q.filter((p) => p.id !== product.id)]);
      setTaste(updated);
    } catch {
      // nothing to undo
    }
  }, [setQueueBoth]);

  /** Start over, e.g. after the preferences (hard filters) changed. */
  const reset = useCallback(() => {
    exhausted.current = false;
    setQueueBoth(() => []);
    setStatus('loading');
    refill();
  }, [refill, setQueueBoth]);

  const retry = useCallback(() => {
    setStatus('loading');
    refill();
  }, [refill]);

  return { queue, taste, status, canUndo, swipe, undo, reset, retry };
}
