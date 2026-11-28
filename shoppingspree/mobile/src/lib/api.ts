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

export type CartLine = { product: Product; quantity: number; line_total: number };
export type Cart = { items: CartLine[]; item_count: number; subtotal: number; currency: string };

export type Preferences = {
  gender: 'Men' | 'Women' | null;
  budget_max: number | null;
  categories: string[];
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

export type CartOrder = {
  id: number;
  amount: number;
  currency: string;
  status: Order['status'];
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

/** Log in as an account (its id becomes this phone's identity), or pass null to log out. */
export async function setUserId(id: string | null): Promise<void> {
  const next = id ?? Crypto.randomUUID();
  await SecureStore.setItemAsync(USER_ID_KEY, next);
  userIdPromise = Promise.resolve(next);
}

const TIMEOUT_MS = 4000;
const UPLOAD_TIMEOUT_MS = 30000;

/** Paths like /media/... are served by the API; full URLs (CDN) pass through. */
export const mediaUrl = (path: string) => (path.startsWith('/') ? `${API_URL}${path}` : path);

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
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
  catalog: (query = '', category = '', limit = 48, offset = 0) => {
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    return request<Product[]>(`/products?${params.toString()}`);
  },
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
  cart: () => request<Cart>('/cart'),
  addCartItem: (productId: number, quantity = 1) =>
    request<Cart>('/cart/items', json({ product_id: productId, quantity })),
  setCartQuantity: (productId: number, quantity: number) =>
    request<Cart>(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (productId: number) =>
    request<void>(`/cart/items/${productId}`, { method: 'DELETE' }),
  clearCart: () => request<void>('/cart', { method: 'DELETE' }),
  removeLike: (productId: number) => request<void>(`/likes/${productId}`, { method: 'DELETE' }),
  priceDrops: () => request<Like[]>('/likes/price-drops'),
  /** Demo only: discounts a couple of liked items so the alert can be shown live. */
  simulatePriceDrop: () => request<Like[]>('/likes/price-drops/simulate', { method: 'POST' }),
  product: (id: number) => request<Product>(`/products/${id}`),
  completeLook: (id: number) => request<Product[]>(`/products/${id}/complete-look`),
  preferences: () => request<Preferences & { onboarded: boolean }>('/users/me'),
  styleProfile: () => request<StyleProfile>('/profile/style'),
  savePreferences: (prefs: Preferences) =>
    request<Preferences & { onboarded: boolean }>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    }),
  stylist: (message: string) => request<StylistAnswer>('/stylist', json({ message })),
  share: (productIds: number[] = []) =>
    request<{ code: string; url: string }>('/shares', json({ product_ids: productIds })),
  shareDetail: (code: string) => request<ShareDetail>(`/shares/${code}`),
  /** Mollie direct purchase: returns the hosted payment page to open in the browser. */
  checkout: (productId: number, returnUrl: string) =>
    request<{ order_id: number; checkout_url: string }>(
      '/checkout',
      json({ product_id: productId, return_url: returnUrl }),
    ),
  checkoutCart: (returnUrl: string) =>
    request<{ cart_order_id: number; checkout_url: string }>(
      `/checkout/cart?return_url=${encodeURIComponent(returnUrl)}`,
      { method: 'POST' },
    ),
  order: (id: number) => request<Order>(`/orders/${id}`),
  cartOrder: (id: number) => request<CartOrder>(`/cart-orders/${id}`),
  /** Tracked redirect: the backend logs the click, then sends the browser to the merchant. */
  outUrl: async (id: number) => `${API_URL}/api/v1/out/${id}?user_id=${await getUserId()}`,
};

export const api = backendApi;
