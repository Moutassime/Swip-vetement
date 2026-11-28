import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';

import { api, type Product, type SwipeAction } from '@/lib/api';

const REFILL_BELOW = 4;

/** Card queue fed by the backend; refills after swipes so new cards reflect the updated taste. */
export function useFeed() {
  const [queue, setQueue] = useState<Product[]>([]);
  const [taste, setTaste] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const fetching = useRef(false);
  const exhausted = useRef(false);
  const recentlySwiped = useRef<number[]>([]);
  const queueRef = useRef<Product[]>([]);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const refill = useCallback(async () => {
    if (fetching.current || exhausted.current || queueRef.current.length >= REFILL_BELOW) return;
    fetching.current = true;
    try {
      const exclude = [...queueRef.current.map((p) => p.id), ...recentlySwiped.current];
      const feed = await api.feed(exclude);
      exhausted.current = feed.products.length === 0;
      Image.prefetch(feed.products.map((p) => p.image_url));
      setQueue((q) => [...q, ...feed.products.filter((p) => !q.some((x) => x.id === p.id))]);
      setTaste(feed.taste);
      setStatus('ready');
    } catch {
      setStatus((s) => (s === 'loading' ? 'error' : s));
    } finally {
      fetching.current = false;
    }
  }, []);

  useEffect(() => {
    refill();
  }, [refill]);

  const swipe = useCallback(
    async (product: Product, action: SwipeAction) => {
      setQueue((q) => q.filter((p) => p.id !== product.id));
      queueRef.current = queueRef.current.filter((p) => p.id !== product.id);
      recentlySwiped.current = [product.id, ...recentlySwiped.current].slice(0, 30);
      try {
        setTaste((await api.swipe(product.id, action)).taste);
      } catch {
        // ponytail: swipe lost if offline; add a retry queue if demos run on flaky Wi-Fi
      }
      refill();
    },
    [refill],
  );

  const retry = useCallback(() => {
    setStatus('loading');
    refill();
  }, [refill]);

  return { queue, taste, status, swipe, retry };
}
