import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

import { request, setUserId, type Product } from '@/lib/api';

export type Person = {
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_following: boolean;
  follows_me: boolean;
};

export type Profile = Person & {
  bio: string;
  followers: number;
  following: number;
  likes_count: number;
  is_me: boolean;
  friend: boolean;
  likes: Product[];
  reposts: Product[];
  wardrobe: Wardrobe;
};

/** Deezer-style summary of what this person likes (computed by the API from their likes). */
export type Wardrobe = {
  headline: string | null;
  styles: { label: string; percentage: number }[];
  top_brands: { brand: string; likes: number }[];
  colors: { label: string; percentage: number }[];
};

export type ChatMessage = {
  id: number;
  mine: boolean;
  text: string | null;
  product: Product | null;
  image_url: string | null;
  created_at: string;
};

/** A piece reposted by someone you follow. */
export type RepostItem = { person: Person; product: Product; created_at: string };

export type Conversation = { friend: Person; last_message: ChatMessage | null };

type Session = { user_id: string; profile: Profile };

// --- session: who is logged in on this phone ------------------------------------------------

const USERNAME_KEY = 'account_username';
let username: string | null | undefined; // undefined = not read from storage yet
const listeners = new Set<() => void>();

function setUsername(next: string | null) {
  username = next;
  listeners.forEach((l) => l());
}

SecureStore.getItemAsync(USERNAME_KEY).then(
  (stored) => setUsername(stored),
  () => setUsername(null),
);

/** The logged-in username, null when logged out, undefined while loading. */
export function useAccount(): string | null | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => username,
  );
}

async function startSession(session: Session) {
  await setUserId(session.user_id);
  await SecureStore.setItemAsync(USERNAME_KEY, session.profile.username);
  setUsername(session.profile.username);
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

function photoForm(uri: string): FormData {
  const form = new FormData();
  const type = uri.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  // React Native's FormData takes a { uri, name, type } file descriptor.
  form.append('photo', { uri, name: `photo.${type.slice(6)}`, type } as unknown as Blob);
  return form;
}

export const social = {
  signup: async (body: { username: string; email: string; password: string; display_name: string }) =>
    startSession(await request<Session>('/auth/signup', json('POST', body))),
  login: async (login: string, password: string) =>
    startSession(await request<Session>('/auth/login', json('POST', { login, password }))),
  logout: async () => {
    await setUserId(null);
    await SecureStore.deleteItemAsync(USERNAME_KEY);
    setUsername(null);
  },
  me: () => request<Profile>('/people/me'),
  editProfile: (patch: { display_name?: string; bio?: string }) =>
    request<Profile>('/people/me', json('PATCH', patch)),
  setAvatar: (uri: string) => request<Profile>('/people/me/avatar', { method: 'POST', body: photoForm(uri) }),
  search: (q: string) => request<Person[]>(`/people?q=${encodeURIComponent(q)}`),
  profile: (name: string) => request<Profile>(`/people/${name}`),
  follow: (name: string) => request<Profile>(`/people/${name}/follow`, { method: 'POST' }),
  unfollow: (name: string) => request<Profile>(`/people/${name}/follow`, { method: 'DELETE' }),
  conversations: () => request<Conversation[]>('/conversations'),
  repost: (productId: number) => request<{ reposted: boolean }>('/reposts', json('POST', { product_id: productId })),
  unrepost: (productId: number) => request<void>(`/reposts/${productId}`, { method: 'DELETE' }),
  repostFeed: () => request<RepostItem[]>('/reposts/feed'),
  messages: (name: string, afterId = 0) => request<ChatMessage[]>(`/conversations/${name}?after_id=${afterId}`),
  send: (name: string, body: { text?: string; product_id?: number }) =>
    request<ChatMessage>(`/conversations/${name}`, json('POST', body)),
  sendPhoto: (name: string, uri: string) =>
    request<ChatMessage>(`/conversations/${name}/photo`, { method: 'POST', body: photoForm(uri) }),
};
