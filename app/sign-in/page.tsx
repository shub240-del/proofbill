import { Entry } from '../../components/entry';
import { AccountEntry } from '../../components/account-entry';
import { authConfig } from '../../lib/supabase/config';

export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  if (!authConfig()) return <Entry kind="sign-in"/>;
  return <AccountEntry mode="sign-in" state={(await searchParams).state}/>;
}
