/**
 * Offline demo mode: same contract as the backend, in memory, with 120 real catalogue
 * products (photos served by the Myntra CDN). Mirrors backend/app/recommender.py.
 */
import type { Order, Product, SwipeAction } from './api';
import mockProducts from './mockProducts.json';

type MockProduct = Product & { product_url: string };

const PRODUCTS = mockProducts as MockProduct[];
const LIKE_WEIGHT = 1;
const DISLIKE_WEIGHT = -0.5;
const DECAY = 0.97;
const EXPLOIT_RATIO = 0.7;

const swipes: { productId: number; action: SwipeAction }[] = []; // newest first

function byId(id: number): MockProduct {
  const product = PRODUCTS.find((p) => p.id === id);
  if (!product) throw new Error('Produit introuvable');
  return product;
}

function tasteProfile(): Map<string, number> {
  const scores = new Map<string, number>();
  swipes.forEach(({ productId, action }, age) => {
    const weight = (action === 'like' ? LIKE_WEIGHT : DISLIKE_WEIGHT) * DECAY ** age;
    for (const tag of byId(productId).tags) scores.set(tag, (scores.get(tag) ?? 0) + weight);
  });
  return scores;
}

function topTags(profile: Map<string, number>): string[] {
  return [...profile.entries()]
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tag]) => tag);
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const mockApi = {
  feed: async (exclude: number[], limit = 10) => {
    const seen = new Set([...exclude, ...swipes.map((s) => s.productId)]);
    const pool = shuffle(PRODUCTS.filter((p) => !seen.has(p.id)));
    const profile = tasteProfile();
    const sum = (p: Product, f: (s: number) => number) =>
      p.tags.reduce((total, tag) => total + f(profile.get(tag) ?? 0), 0);

    const nExploit = profile.size ? Math.round(limit * EXPLOIT_RATIO) : limit;
    const exploit = [...pool].sort((a, b) => sum(b, (s) => s) - sum(a, (s) => s)).slice(0, nExploit);
    const explore = pool
      .filter((p) => !exploit.includes(p))
      .sort((a, b) => sum(a, Math.abs) - sum(b, Math.abs))
      .slice(0, limit - exploit.length);
    return { products: shuffle([...exploit, ...explore]), taste: topTags(profile) };
  },
  swipe: async (productId: number, action: SwipeAction) => {
    const previous = swipes.findIndex((s) => s.productId === productId);
    if (previous >= 0) swipes.splice(previous, 1);
    swipes.unshift({ productId, action });
    return { taste: topTags(tasteProfile()) };
  },
  likes: async () => swipes.filter((s) => s.action === 'like').map((s) => byId(s.productId)),
  product: async (id: number) => byId(id),
  checkout: async (): Promise<{ order_id: number; checkout_url: string }> => {
    throw new Error('Paiement indisponible en mode démo (serveur injoignable)');
  },
  order: async (): Promise<Order> => {
    throw new Error('Mode démo');
  },
  outUrl: async (id: number) => byId(id).product_url,
};
