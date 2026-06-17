// Exchanges the user's stored Google refresh token for a fresh access token.
// Keeping this server-side means the Google client secret is never shipped
// inside the mobile app bundle.
//
// Required secrets (set with `supabase secrets set ...`):
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
// Automatically provided by Supabase:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Missing Authorization header' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET');

  if (!clientId || !clientSecret) {
    return json({ error: 'Google credentials are not configured' }, 500);
  }

  // Identify the calling user from their JWT.
  const userClient = createClient(supabaseUrl, serviceRoleKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: 'Unauthorized' }, 401);

  // Read the refresh token with the service role (bypasses RLS).
  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile } = await admin
    .from('profiles')
    .select('google_refresh_token')
    .eq('id', userData.user.id)
    .single();

  const refreshToken = profile?.google_refresh_token;
  if (!refreshToken) return json({ error: 'Google not connected' }, 400);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!tokenRes.ok) {
    const text = await tokenRes.text();
    return json({ error: 'Token refresh failed', detail: text }, 502);
  }

  const tokens = (await tokenRes.json()) as { access_token: string; expires_in: number };
  return json({ access_token: tokens.access_token, expires_in: tokens.expires_in });
});
