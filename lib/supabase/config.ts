import 'server-only';

export const supabaseUrl = () => process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseServerKey = () => process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

export function authConfig() {
  const url = supabaseUrl();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origin = process.env.APP_ORIGIN;
  if (!url || !key || !origin) return null;
  const canonical = new URL(origin);
  const local = ['localhost', '127.0.0.1'].includes(canonical.hostname);
  if ((!local && canonical.protocol !== 'https:') || canonical.origin !== origin) {
    throw new Error('APP_ORIGIN must be an HTTPS origin without a path');
  }
  return { url, key, origin: canonical.origin };
}
