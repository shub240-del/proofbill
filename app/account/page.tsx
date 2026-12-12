import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Brand } from '../../components/brand';
import { authConfig } from '../../lib/supabase/config';
import { ownerWorkspace } from '../../lib/billing/workspace';
import { platformConfig } from '../../lib/billing/platform';
import { signOut } from '../auth/actions';
import { openTestPortal, startTestCheckout } from './actions';

export const dynamic = 'force-dynamic';

const billingMessages: Record<string, string> = {
  'checkout-return': 'Checkout returned. Subscription status updates after Stripe confirms it.',
  'checkout-canceled': 'Test Checkout was canceled.',
  'checkout-error': 'Test Checkout could not start. Check the test billing configuration or try again.',
  'billing-unavailable': 'Test billing is unavailable in this environment.',
  'portal-error': 'The test customer portal is unavailable. Check the Stripe sandbox portal settings.',
  'use-portal': 'This workspace already has a test subscription. Open the test billing portal to manage it.',
  'signout-error': 'Sign out could not complete. Try again.',
};

export default async function Account({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  if (!authConfig()) redirect('/sign-in');
  const owner = await ownerWorkspace().catch(() => 'unavailable' as const);
  if (!owner) redirect('/sign-in');
  const state = (await searchParams).state;
  const billingReady = !!platformConfig();
  return <div className="marketing entry-page">
    <header className="site-header"><Brand/><Link href="/demo">Synthetic invoice demo</Link></header>
    <main className="entry-card card"><span className="badge demo-badge">Stripe test mode</span><h1>ProofBill billing</h1>
      {owner === 'unavailable' ? <p role="alert">Workspace data is unavailable in this environment.</p> :
        <><p>Subscription status <strong>{owner.billing.status?.replaceAll('_', ' ') ?? 'No test subscription'}</strong></p>
          <p>Test payments apply to your ProofBill workspace. Vendor invoice review runs separately in the synthetic demo.</p>
          {state && Object.hasOwn(billingMessages, state) && <p role="status">{billingMessages[state]}</p>}
          {billingReady ? <div className="flex flex-wrap gap-2">
            {(!owner.billing.status || ['canceled', 'incomplete_expired'].includes(owner.billing.status)) &&
              <form action={startTestCheckout}><button className="button primary">Start test Checkout</button></form>}
            {owner.billing.stripe_customer_id && <form action={openTestPortal}><button className="button secondary">Open test billing portal</button></form>}
          </div> : <p>Stripe test billing is awaiting configuration.</p>}
        </>}
      <form action={signOut}><button className="button secondary">Sign out</button></form>
    </main>
  </div>;
}
