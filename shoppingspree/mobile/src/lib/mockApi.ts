/**
 * Offline demo mode: same contract as the backend, in memory, with 120 real catalogue
 * products (photos served by the Myntra CDN). Mirrors backend/app/recommender.py and
 * looks.py in simplified form.
 */
import type {
  BusinessStats,
  ChatMessage,
  ChatProfile,
  Feed,
  Friend,
  Like,
  LikeFilters,
  Order,
  Preferences,
  Product,
  StyleProfile,
  StylistAnswer,
  SwipeAction,
} from './api';
import mockProducts from './mockProducts.json';

type MockProduct = Product & { product_url: string };

const PRODUCTS = mockProducts as MockProduct[];
const WEIGHTS: Record<SwipeAction, number> = { like: 1, superlike: 3, dislike: -0.5 };
const DECAY = 0.97;
const EXPLOIT_RATIO = 0.7;
const PAIRINGS: Record<string, string[]> = {
  Topwear: ['Bottomwear', 'Shoes', 'Watches', 'Bags'],
  Bottomwear: ['Topwear', 'Shoes', 'Belts'],
  Dress: ['Sandal', 'Bags', 'Eyewear'],
  Shoes: ['Bottomwear', 'Topwear', 'Bags'],
};
const STYLIST_WORDS: Record<string, string[]> = {
  Topwear: ['haut', 't-shirt', 'chemise', 'pull', 'polo', 'veste'],
  Bottomwear: ['pantalon', 'jean', 'short', 'jupe'],
  Dress: ['robe', 'soirée'],
  Shoes: ['chaussure', 'basket', 'sneaker', 'sport', 'running'],
  Bags: ['sac'],
  Watches: ['montre', 'mariage'],
};

type MockSwipe = { productId: number; action: SwipeAction; dwellMs?: number; price: number };
const swipes: MockSwipe[] = []; // newest first
const clickHistory: number[] = [];
let preferences: Preferences = { gender: null, budget_max: null, categories: [] };

function byId(id: number): MockProduct {
  const product = PRODUCTS.find((p) => p.id === id);
  if (!product) throw new Error('Produit introuvable');
  return product;
}

function tasteProfile(): Map<string, number> {
  const scores = new Map<string, number>();
  swipes.forEach(({ productId, action, dwellMs }, age) => {
    const hesitant = action === 'dislike' && (dwellMs ?? 0) >= 3000;
    const weight = (hesitant ? -0.25 : WEIGHTS[action]) * DECAY ** age;
    for (const tag of byId(productId).tags) scores.set(tag, (scores.get(tag) ?? 0) + weight);
  });
  return scores;
}

const score = (p: Product, profile: Map<string, number>) =>
  p.tags.reduce((total, tag) => total + (profile.get(tag) ?? 0), 0);

function explain(product: Product, profile: Map<string, number>): Pick<Product, 'compatibility' | 'reasons'> {
  const total = [...profile.values()].reduce((sum, value) => sum + Math.max(value, 0), 0);
  if (!total) return { compatibility: 50, reasons: [] };
  const matches = product.tags
    .map((tag) => ({ tag, value: profile.get(tag) ?? 0 }))
    .filter((match) => match.value > 0)
    .sort((a, b) => b.value - a.value);
  const matched = matches.reduce((sum, item) => sum + item.value, 0);
  return {
    compatibility: Math.min(100, Math.round((matched / total) * 100)),
    reasons: matches.slice(0, 2).map((item) => item.tag),
  };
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

const matchesPreferences = (p: Product) =>
  (!preferences.gender || [preferences.gender, 'Unisex'].includes(p.gender)) &&
  (!preferences.budget_max || p.price <= preferences.budget_max) &&
  (preferences.categories.length === 0 || preferences.categories.includes(p.category));

function likeOut(s: MockSwipe): Like {
  const product = byId(s.productId);
  return {
    ...product,
    superliked: s.action === 'superlike',
    price_at_like: product.price < s.price ? s.price : null,
  };
}

const liked = () =>
  [...swipes]
    .filter((s) => s.action !== 'dislike')
    .sort((a, b) => Number(b.action === 'superlike') - Number(a.action === 'superlike'));

const demoOnly = async (): Promise<never> => {
  throw new Error('Indisponible en mode démo (serveur injoignable)');
};

export const mockApi = {
  feed: async (exclude: number[]): Promise<Feed> => {
    const limit = 10;
    const seen = new Set([...exclude, ...swipes.map((s) => s.productId)]);
    const pool = shuffle(PRODUCTS.filter((p) => !seen.has(p.id) && matchesPreferences(p)));
    const profile = tasteProfile();
    const novelty = (p: Product) =>
      p.tags.reduce((total, tag) => total + Math.abs(profile.get(tag) ?? 0), 0);

    const nExploit = profile.size ? Math.round(limit * EXPLOIT_RATIO) : limit;
    const exploit = [...pool].sort((a, b) => score(b, profile) - score(a, profile)).slice(0, nExploit);
    const explore = pool
      .filter((p) => !exploit.includes(p))
      .sort((a, b) => novelty(a) - novelty(b))
      .slice(0, limit - exploit.length);
    return {
      products: shuffle([...exploit, ...explore]).map((product) => ({ ...product, ...explain(product, profile) })),
      taste: topTags(profile),
    };
  },
  swipe: async (productId: number, action: SwipeAction, dwellMs?: number) => {
    const previous = swipes.findIndex((s) => s.productId === productId);
    if (previous >= 0) swipes.splice(previous, 1);
    swipes.unshift({ productId, action, dwellMs, price: byId(productId).price });
    return { taste: topTags(tasteProfile()) };
  },
  undo: async () => {
    const last = swipes.shift();
    if (!last) throw new Error('Rien à annuler');
    return { product: byId(last.productId), taste: topTags(tasteProfile()) };
  },
  likes: async (filters: LikeFilters = {}) => {
    const filtered = liked().map(likeOut).filter((like) =>
      (!filters.category || like.category === filters.category) &&
      (!filters.brand || like.brand.toLowerCase().includes(filters.brand.toLowerCase())) &&
      (filters.min_price === undefined || like.price >= filters.min_price) &&
      (filters.max_price === undefined || like.price <= filters.max_price),
    );
    return filtered.slice(filters.offset ?? 0, (filters.offset ?? 0) + (filters.limit ?? 50));
  },
  removeLike: async (productId: number) => {
    const index = swipes.findIndex((swipe) => swipe.productId === productId && swipe.action !== 'dislike');
    if (index < 0) throw new Error('Like introuvable');
    swipes.splice(index, 1);
  },
  styleProfile: async (): Promise<StyleProfile> => {
    const scores = tasteProfile();
    const grouped = new Map<string, { tag: string; score: number }[]>();
    for (const [rawTag, value] of scores) {
      const [kind, tag] = rawTag.split(':', 2);
      const group = ({ style: 'style', color: 'color', brand: 'brand', cat: 'category', type: 'type', price: 'price' } as Record<string, string>)[kind];
      if (!group || !tag || value <= 0) continue;
      grouped.set(group, [...(grouped.get(group) ?? []), { tag, score: value }]);
    }
    const tags = [...grouped.entries()].flatMap(([kind, values]) => {
      const total = values.reduce((sum, item) => sum + item.score, 0);
      return values.sort((a, b) => b.score - a.score).slice(0, 5).map((item) => ({
        ...item,
        kind,
        score: Number(item.score.toFixed(2)),
        percentage: Math.min(100, Math.round((item.score / total) * 100)),
      }));
    });
    return {
      swipe_count: swipes.length,
      likes_count: swipes.filter((swipe) => swipe.action !== 'dislike').length,
      tags,
    };
  },
  businessStats: async (conversionRate: number, commissionRate: number): Promise<BusinessStats> => {
    const productCounts = new Map<number, number>();
    for (const id of clickHistory) productCounts.set(id, (productCounts.get(id) ?? 0) + 1);
    const brandCounts = new Map<string, number>();
    for (const like of liked()) {
      const brand = byId(like.productId).brand;
      brandCounts.set(brand, (brandCounts.get(brand) ?? 0) + 1);
    }
    const averagePrice = PRODUCTS.reduce((sum, product) => sum + product.price, 0) / PRODUCTS.length;
    return {
      clicks: clickHistory.length,
      average_product_price: Number(averagePrice.toFixed(2)),
      conversion_rate: conversionRate,
      commission_rate: commissionRate,
      estimated_revenue: Number((clickHistory.length * conversionRate * averagePrice * commissionRate).toFixed(2)),
      top_clicked: [...productCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, count]) => {
        const product = byId(id);
        return { product_id: id, title: product.title, brand: product.brand, image_url: product.image_url, clicks: count };
      }),
      top_brands: [...brandCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([brand, likes]) => ({ brand, likes })),
    };
  },
  priceDrops: async () => liked().map(likeOut).filter((l) => l.price_at_like !== null),
  simulatePriceDrop: async () => {
    for (const s of liked().slice(0, 2)) {
      const product = byId(s.productId);
      product.price = Math.round(product.price * 0.8) - 0.01;
    }
    return liked().map(likeOut).filter((l) => l.price_at_like !== null);
  },
  product: async (id: number) => byId(id),
  completeLook: async (id: number) => {
    const base = byId(id);
    const profile = tasteProfile();
    return (PAIRINGS[base.category] ?? ['Topwear', 'Bottomwear', 'Shoes'])
      .map((category) =>
        PRODUCTS.filter(
          (p) => p.category === category && [base.gender, 'Unisex'].includes(p.gender),
        ).sort((a, b) => score(b, profile) - score(a, profile))[0],
      )
      .filter((p): p is MockProduct => Boolean(p));
  },
  preferences: async () => ({
    ...preferences,
    onboarded: Boolean(preferences.gender || preferences.budget_max || preferences.categories.length),
  }),
  savePreferences: async (prefs: Preferences) => {
    preferences = prefs;
    return mockApi.preferences();
  },
  stylist: async (message: string): Promise<StylistAnswer> => {
    const text = message.toLowerCase();
    const categories = Object.keys(STYLIST_WORDS).filter((c) =>
      STYLIST_WORDS[c].some((w) => text.includes(w)),
    );
    const wanted = categories.length ? categories : ['Topwear', 'Bottomwear', 'Shoes'];
    const profile = tasteProfile();
    const products = wanted.flatMap((c) =>
      PRODUCTS.filter((p) => p.category === c)
        .sort((a, b) => score(b, profile) - score(a, profile))
        .slice(0, 2),
    );
    return { reply: 'Mode démo : voici une sélection proche de ta demande.', products };
  },
  share: demoOnly,
  shareDetail: demoOnly,
  checkout: demoOnly,
  order: async (): Promise<Order> => demoOnly(),
  // The chat needs the server: offline it is empty and sending explains why.
  chatMe: async (): Promise<ChatProfile> => ({ code: '------', name: null }),
  setChatName: demoOnly,
  friends: async (): Promise<Friend[]> => [],
  addFriend: demoOnly,
  messages: async (): Promise<ChatMessage[]> => [],
  sendMessage: demoOnly,
  outUrl: async (id: number) => {
    clickHistory.push(id);
    return byId(id).product_url;
  },
};
