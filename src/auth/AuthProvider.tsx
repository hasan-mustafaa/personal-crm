import type { Session } from '@supabase/supabase-js';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { GOOGLE_SCOPES, isSupabaseConfigured } from '@/lib/config';
import {
  clearGoogleTokens,
  storeGoogleAccessToken,
  storeGoogleRefreshToken,
} from '@/lib/google/tokens';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

/**
 * Redirect target for the OAuth flow.
 *
 * In a standalone build this resolves to the app's custom scheme deep link
 * (`personalcrm://auth-callback`). Google never sees this URL — it only knows
 * the Supabase callback (`https://<ref>.supabase.co/auth/v1/callback`).
 * Supabase performs the final hop back into the app, so this value must be
 * added to Supabase → Authentication → URL Configuration → Redirect URLs.
 */
const redirectTo = makeRedirectUri({ scheme: 'personalcrm', path: 'auth-callback' });

interface AuthContextValue {
  session: Session | null;
  initializing: boolean;
  configured: boolean;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractParam(url: string, key: string): string | null {
  const match = url.match(new RegExp(`[?&#]${key}=([^&]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setInitializing(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitializing(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.provider_token) {
        void storeGoogleAccessToken(nextSession.provider_token, 3500);
      }
      if (nextSession?.provider_refresh_token) {
        void storeGoogleRefreshToken(nextSession.provider_refresh_token);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<{ error?: string }> => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured. See README setup steps.' };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        scopes: GOOGLE_SCOPES,
        skipBrowserRedirect: true,
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    });

    if (error || !data?.url) {
      return { error: error?.message ?? 'Could not start Google sign-in.' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') {
      return { error: result.type === 'cancel' ? 'Sign-in cancelled.' : 'Sign-in failed.' };
    }

    const code = extractParam(result.url, 'code');
    if (!code) {
      return { error: 'No authorization code returned.' };
    }

    const exchange = await supabase.auth.exchangeCodeForSession(code);
    if (exchange.error) {
      return { error: exchange.error.message };
    }

    const newSession = exchange.data.session;
    setSession(newSession);
    if (newSession?.provider_token) {
      await storeGoogleAccessToken(newSession.provider_token, 3500);
    }
    if (newSession?.provider_refresh_token) {
      await storeGoogleRefreshToken(newSession.provider_refresh_token);
    }
    return {};
  }, []);

  const signOut = useCallback(async () => {
    await clearGoogleTokens();
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      initializing,
      configured: isSupabaseConfigured,
      signInWithGoogle,
      signOut,
    }),
    [session, initializing, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
