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
};

export type SwipeAction = 'like' | 'dislike';

type Feed = { products: Product[]; taste: string[] };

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
  return (await res.json()) as T;
}

const backendApi = {
  feed: (exclude: number[]) => request<Feed>(`/feed?limit=10&exclude=${exclude.join(',')}`),
  swipe: (productId: number, action: SwipeAction) =>
    request<{ taste: string[] }>('/swipes', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, action }),
    }),
  likes: () => request<Product[]>('/likes'),
  product: (id: number) => request<Product>(`/products/${id}`),
  /** Mollie direct purchase: returns the hosted payment page to open in the browser. */
  checkout: (productId: number, returnUrl: string) =>
    request<{ order_id: number; checkout_url: string }>('/checkout', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, return_url: returnUrl }),
    }),
  order: (id: number) => request<Order>(`/orders/${id}`),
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

export const api: Api = {
  feed: withMockFallback('feed'),
  swipe: withMockFallback('swipe'),
  likes: withMockFallback('likes'),
  product: withMockFallback('product'),
  checkout: withMockFallback('checkout'),
  order: withMockFallback('order'),
  outUrl: (id) => (mockMode ? mockApi.outUrl(id) : backendApi.outUrl(id)),
};
