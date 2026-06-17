import * as SecureStore from 'expo-secure-store';

import { GOOGLE_TOKEN_REFRESH_FN } from '@/lib/config';
import { supabase } from '@/lib/supabase';

const ACCESS_TOKEN_KEY = 'google_access_token';
const ACCESS_TOKEN_EXP_KEY = 'google_access_token_exp';

/** Persist a short-lived Google access token along with its expiry. */
export async function storeGoogleAccessToken(token: string, ttlSeconds: number): Promise<void> {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token);
  await SecureStore.setItemAsync(ACCESS_TOKEN_EXP_KEY, String(expiresAt));
}

/**
 * Persist the long-lived refresh token both in secure storage and in the
 * user's Supabase profile (so the edge function can use it server-side).
 */
export async function storeGoogleRefreshToken(token: string): Promise<void> {
  const { data } = await supabase.auth.getUser();
  const userId = data.user?.id;
  if (userId) {
    await supabase.from('profiles').update({ google_refresh_token: token }).eq('id', userId);
  }
}

export async function clearGoogleTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_EXP_KEY);
}

/**
 * Returns a valid Google access token, refreshing it via the edge function
 * when the cached one is missing or expired. Returns null if Google is not
 * connected (callers should degrade gracefully).
 */
export async function getValidGoogleAccessToken(): Promise<string | null> {
  const cached = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  const expRaw = await SecureStore.getItemAsync(ACCESS_TOKEN_EXP_KEY);
  const exp = expRaw ? Number(expRaw) : 0;

  if (cached && Date.now() < exp - 60_000) {
    return cached;
  }

  const refreshed = await refreshAccessToken();
  return refreshed;
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      access_token?: string;
      expires_in?: number;
    }>(GOOGLE_TOKEN_REFRESH_FN, { body: {} });

    if (error || !data?.access_token) {
      return null;
    }

    await storeGoogleAccessToken(data.access_token, data.expires_in ?? 3500);
    return data.access_token;
  } catch {
    return null;
  }
}
