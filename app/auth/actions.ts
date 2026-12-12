'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { authConfig } from '../../lib/supabase/config';
import { userClient } from '../../lib/supabase/server';

const emailField = z.email().max(254);

export async function signIn(form: FormData) {
  if (!authConfig()) redirect('/sign-in?state=unavailable');
  const data = z.object({ email: emailField, password: z.string().min(1).max(128) }).safeParse(Object.fromEntries(form));
  if (!data.success) redirect('/sign-in?state=invalid');
  const client = await userClient();
  const { error } = await client.auth.signInWithPassword(data.data);
  if (error) redirect('/sign-in?state=invalid');
  redirect('/account');
}

export async function signUp(form: FormData) {
  const config = authConfig();
  if (!config) redirect('/sign-up?state=unavailable');
  const data = z.object({ email: emailField, password: z.string().min(12).max(128) }).safeParse(Object.fromEntries(form));
  if (!data.success) redirect('/sign-up?state=invalid');
  const client = await userClient();
  const { data: account, error } = await client.auth.signUp({
    ...data.data, options: { emailRedirectTo: config.origin + '/auth/callback' },
  });
  if (error) redirect('/sign-up?state=invalid');
  if (account.session) redirect('/account');
  redirect('/sign-in?state=confirm-email');
}

export async function signOut() {
  if (authConfig()) {
    const client = await userClient();
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) redirect('/account?state=signout-error');
  }
  redirect('/sign-in');
}
