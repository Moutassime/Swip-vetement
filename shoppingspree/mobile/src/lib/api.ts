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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': await getUserId() },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { detail?: unknown };
    throw new Error(typeof body.detail === 'string' ? body.detail : `API ${res.status}`);
  }
  return (await res.json()) as T;
}

export const api = {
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
