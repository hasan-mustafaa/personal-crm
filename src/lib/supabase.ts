import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/database.types';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/config';

/**
 * Supabase client for React Native.
 *
 * - Sessions are persisted in AsyncStorage so the user stays signed in.
 * - PKCE flow is required for the mobile OAuth redirect (deep link) to work.
 * - `detectSessionInUrl` is disabled because there is no browser URL to parse
 *   on native; we exchange the auth code manually in AuthProvider.
 */
export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});
