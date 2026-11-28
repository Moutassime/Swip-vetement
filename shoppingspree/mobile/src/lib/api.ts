import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

export type Product = {
  id: number;
  title: string;
  brand: string;
  category: string;
  sub_category: string;
  gender: string;
  color: string;
  price: number;
  currency: string;
  image_url: string;
  tags: string[];
  compatibility?: number;
  reasons?: string[];
};

export type SwipeAction = 'like' | 'dislike' | 'superlike';

export type Feed = { products: Product[]; taste: string[] };

export type StyleProfile = {
  swipe_count: number;
  likes_count: number;
  tags: { tag: string; kind: string; score: number; percentage: number }[];
};

export type BusinessStats = {
  clicks: number;
  average_product_price: number;
  conversion_rate: number;
  commission_rate: number;
  estimated_revenue: number;
  top_clicked: { product_id: number; title: string; brand: string; image_url: string; clicks: number }[];
  top_brands: { brand: string; likes: number }[];
};

export type LikeFilters = {
  category?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  limit?: number;
  offset?: number;
};

/** A liked product; price_at_like is set only when the price dropped since the like. */
export type Like = Product & { superliked: boolean; price_at_like: number | null };

export type Preferences = {
  gender: 'Men' | 'Women' | null;
  budget_max: number | null;
  categories: string[];
};

/** A piece the user owns; image_url is a path on the API host (see mediaUrl). */
export type WardrobeItem = {
  id: number;
  image_url: string;
  category: string;
  color: string;
  style: string | null;
};
export type WardrobeTags = { category: string; color: string; style: string | null };
export type Outfit = { items: WardrobeItem[]; reasons: string[] };
export type MissingPiece = {
  category: string;
  color: string;
  reason: string;
  new_outfits: number;
  works_with: WardrobeItem[];
  products: Product[];
};

export type StylistAnswer = { reply: string; products: Product[] };

export type SharedItem = Product & { likes: number; dislikes: number };
export type ShareDetail = { code: string; url: string; items: SharedItem[] };

export type Order = {
  id: number;
  product_id: number;
  amount: number;
  currency: string;
  status: 'open' | 'pending' | 'authorized' | 'paid' | 'canceled' | 'expired' | 'failed';
};

const USER_ID_KEY = 'anonymous_user_id';
let userIdPromise: Promise<string> | null = null;

/** Anonymous identity: a UUID created on first launch and kept on the phone. */
export function getUserId(): Promise<string> {
  userIdPromise ??= (async () => {
    const stored = await SecureStore.getItemAsync(USER_ID_KEY);
    if (stored) return stored;
    const id = Crypto.randomUUID();
    await SecureStore.setItemAsync(USER_ID_KEY, id);
    return id;
  })();
  return userIdPromise;
}

const TIMEOUT_MS = 4000;
const UPLOAD_TIMEOUT_MS = 30000;

/** Paths like /media/... are served by the API; full URLs (CDN) pass through. */
export const mediaUrl = (path: string) => (path.startsWith('/') ? `${API_URL}${path}` : path);

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const upload = init?.body instanceof FormData;
  const timer = setTimeout(() => controller.abort(), upload ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      ...init,
      signal: controller.signal,
      // FormData sets its own multipart boundary header.
      headers: {
        ...(upload ? {} : { 'Content-Type': 'application/json' }),
        'X-User-Id': await getUserId(),
      },
    });
  } catch {
    throw new Error('Impossible de joindre l’API. Vérifie son adresse et le Wi-Fi.');
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
    throw new Error(typeof body.detail === 'string' ? body.detail : `API ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

const backendApi = {
  feed: (exclude: number[]) => request<Feed>(`/feed?limit=10&exclude=${exclude.join(',')}`),
  swipe: (productId: number, action: SwipeAction, dwellMs?: number) =>
    request<{ taste: string[] }>(
      '/swipes',
      json({ product_id: productId, action, dwell_ms: dwellMs }),
    ),
  undo: () => request<{ product: Product; taste: string[] }>('/swipes/last', { method: 'DELETE' }),
  likes: (filters: LikeFilters = {}) => {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') query.set(key, String(value));
    });
    const search = query.toString();
    return request<Like[]>(`/likes${search ? `?${search}` : ''}`);
  },
  removeLike: (productId: number) => request<void>(`/likes/${productId}`, { method: 'DELETE' }),
  priceDrops: () => request<Like[]>('/likes/price-drops'),
  /** Demo only: discounts a couple of liked items so the alert can be shown live. */
  simulatePriceDrop: () => request<Like[]>('/likes/price-drops/simulate', { method: 'POST' }),
  product: (id: number) => request<Product>(`/products/${id}`),
  completeLook: (id: number) => request<Product[]>(`/products/${id}/complete-look`),
  preferences: () => request<Preferences & { onboarded: boolean }>('/users/me'),
  styleProfile: () => request<StyleProfile>('/profile/style'),
  businessStats: (conversionRate: number, commissionRate: number) =>
    request<BusinessStats>(`/stats/business?conversion_rate=${conversionRate}&commission_rate=${commissionRate}`),
  savePreferences: (prefs: Preferences) =>
    request<Preferences & { onboarded: boolean }>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    }),
  stylist: (message: string) => request<StylistAnswer>('/stylist', json({ message })),
  share: () => request<{ code: string; url: string }>('/shares', json({})),
  shareDetail: (code: string) => request<ShareDetail>(`/shares/${code}`),
  /** Mollie direct purchase: returns the hosted payment page to open in the browser. */
  checkout: (productId: number, returnUrl: string) =>
    request<{ order_id: number; checkout_url: string }>(
      '/checkout',
      json({ product_id: productId, return_url: returnUrl }),
    ),
  order: (id: number) => request<Order>(`/orders/${id}`),
  wardrobe: () => request<WardrobeItem[]>('/wardrobe'),
  addWardrobeItem: (photoUri: string, tags: WardrobeTags) => {
    const form = new FormData();
    const type = photoUri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    // React Native's FormData takes a { uri, name, type } file descriptor.
    form.append('photo', { uri: photoUri, name: `piece.${type.slice(6)}`, type } as unknown as Blob);
    form.append('category', tags.category);
    form.append('color', tags.color);
    if (tags.style) form.append('style', tags.style);
    return request<WardrobeItem>('/wardrobe', { method: 'POST', body: form });
  },
  updateWardrobeItem: (id: number, tags: WardrobeTags) =>
    request<WardrobeItem>(`/wardrobe/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...tags, style: tags.style ?? '' }),
    }),
  deleteWardrobeItem: (id: number) => request<void>(`/wardrobe/${id}`, { method: 'DELETE' }),
  outfits: (style: string | null, skip: number) =>
    request<Outfit[]>(`/wardrobe/outfits?limit=1&skip=${skip}${style ? `&style=${style}` : ''}`),
  missingPieces: () => request<MissingPiece[]>('/wardrobe/missing'),
  /** Tracked redirect: the backend logs the click, then sends the browser to the merchant. */
  outUrl: async (id: number) => `${API_URL}/api/v1/out/${id}?user_id=${await getUserId()}`,
};

export const api = backendApi;
