import { NextRequest, NextResponse } from 'next/server';
import { authConfig } from '../../../lib/supabase/config';
import { userClient } from '../../../lib/supabase/server';

export async function GET(request: NextRequest) {
  const config = authConfig();
  if (!config) return new Response('Supabase Auth is not configured.', { status: 503 });
  const code = request.nextUrl.searchParams.get('code');
  const tokenHash = request.nextUrl.searchParams.get('token_hash');
  const type = request.nextUrl.searchParams.get('type');
  const supabase = await userClient();
  const result = code ? await supabase.auth.exchangeCodeForSession(code) :
    (tokenHash && type === 'email' ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type }) : null);
  const path = result && !result.error ? '/account' : '/sign-in?state=invalid-link';
  return NextResponse.redirect(new URL(path, config.origin), { headers: { 'Cache-Control': 'private, no-store' } });
}
