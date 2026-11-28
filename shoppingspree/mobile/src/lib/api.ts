import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { mockApi } from './mockApi';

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

export type StylistAnswer = { reply: string; products: Product[] };

export type SharedItem = Product & { likes: number; dislikes: number };
export type ShareDetail = { code: string; url: string; items: SharedItem[] };

export type ChatProfile = { code: string; name: string | null };
export type Friend = ChatProfile & { last_message: string | null; last_at: string | null };
export type ChatMessage = {
  id: number;
  mine: boolean;
  text: string | null;
  product: Product | null;
  created_at: string;
};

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
// Demo fallback: forced with EXPO_PUBLIC_MOCK=1, or switched on once the server is unreachable.
let mockMode = process.env.EXPO_PUBLIC_MOCK === '1';
export const isMockMode = () => mockMode;

class NetworkError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', 'X-User-Id': await getUserId() },
    });
  } catch {
    throw new NetworkError('server unreachable');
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
  chatMe: () => request<ChatProfile>('/chat/me'),
  setChatName: (name: string) =>
    request<ChatProfile>('/chat/me', { method: 'PUT', body: JSON.stringify({ name }) }),
  friends: () => request<Friend[]>('/chat/friends'),
  addFriend: (code: string) => request<Friend>('/chat/friends', json({ code })),
  /** Polling: only the messages after the last id the screen already has. */
  messages: (code: string, afterId = 0) =>
    request<ChatMessage[]>(`/chat/friends/${encodeURIComponent(code)}/messages?after_id=${afterId}`),
  sendMessage: (code: string, body: { text?: string; product_id?: number }) =>
    request<ChatMessage>(`/chat/friends/${encodeURIComponent(code)}/messages`, json(body)),
  /** Tracked redirect: the backend logs the click, then sends the browser to the merchant. */
  outUrl: async (id: number) => `${API_URL}/api/v1/out/${id}?user_id=${await getUserId()}`,
};

type Api = typeof backendApi;

/** Each call goes to the backend; on a network failure the app switches to mock mode for good. */
function withMockFallback<K extends keyof Api>(name: K): Api[K] {
  const call = async (...args: unknown[]) => {
    const pick = (source: Api) => source[name] as (...a: unknown[]) => Promise<unknown>;
    if (mockMode) return pick(mockApi)(...args);
    try {
      return await pick(backendApi)(...args);
    } catch (e) {
      if (!(e instanceof NetworkError)) throw e;
      mockMode = true;
      return pick(mockApi)(...args);
    }
  };
  return call as Api[K];
}

const names = Object.keys(backendApi) as (keyof Api)[];

export const api = Object.fromEntries(
  names.map((name) => [
    name,
    name === 'outUrl'
      ? (id: number) => (mockMode ? mockApi.outUrl(id) : backendApi.outUrl(id))
      : withMockFallback(name),
  ]),
) as Api;
