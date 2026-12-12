import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { authConfig, supabaseServerKey, supabaseUrl } from './config';

export async function userClient() {
  const config = authConfig();
  if (!config) throw new Error('Supabase Auth is not configured');
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => {
        try {
          for (const { name, value, options } of values) cookieStore.set(name, value, options);
        } catch {
          // The request proxy refreshes cookies before read-only Server Components render.
        }
      },
    },
  });
}

export function billingDatabase() {
  const url = supabaseUrl();
  const key = supabaseServerKey();
  if (!url || !key) throw new Error('Supabase billing storage is not configured');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
