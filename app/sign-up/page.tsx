import { Entry } from '../../components/entry';
import { AccountEntry } from '../../components/account-entry';
import { authConfig } from '../../lib/supabase/config';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  if (!authConfig()) return <Entry kind="sign-up"/>;
  return <AccountEntry mode="sign-up" state={(await searchParams).state}/>;
}
