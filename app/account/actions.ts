'use server';

import { redirect } from 'next/navigation';
import { authConfig } from '../../lib/supabase/config';
import { billingDatabase } from '../../lib/supabase/server';
import { ownerWorkspace } from '../../lib/billing/workspace';
import { platformConfig, testStripe } from '../../lib/billing/platform';

export async function startTestCheckout() {
  const auth = authConfig();
  const config = platformConfig();
  if (!auth || !config) redirect('/account?state=billing-unavailable');
  let destination: string;
  try {
    const owner = await ownerWorkspace();
    if (!owner) {
      destination = '/sign-in';
    } else {
      const stripe = await testStripe(config);
      const database = billingDatabase();
      const price = await stripe.prices.retrieve(config.price);
      if (price.livemode || !price.active || price.type !== 'recurring' ||
        price.recurring?.interval !== 'month' || price.recurring.interval_count !== 1) {
        throw new Error('A test-mode monthly recurring price is required');
      }
      let customerId = owner.billing.stripe_customer_id;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: owner.user.email, metadata: { proofbill_workspace: owner.workspace },
        }, { idempotencyKey: `proofbill-test-customer-${owner.workspace}` });
        if (customer.livemode) throw new Error('Unexpected live customer');
        customerId = customer.id;
        const { error } = await database.from('proofbill_platform_billing')
          .update({ stripe_customer_id: customerId }).eq('workspace_id', owner.workspace)
          .or(`stripe_customer_id.is.null,stripe_customer_id.eq.${customerId}`).select('workspace_id').single();
        if (error) throw new Error('Customer mapping failed');
      }
      const subscriptions = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 10 });
      if (subscriptions.has_more || subscriptions.data.some(({ status }) => status !== 'canceled' && status !== 'incomplete_expired')) {
        destination = '/account?state=use-portal';
      } else {
        const { data: lease, error } = await database.rpc('proofbill_claim_checkout', { workspace: owner.workspace }).single();
        if (error || !lease || typeof lease !== 'object' || !('generation' in lease) || !('expires_at' in lease) ||
          typeof lease.generation !== 'string' || typeof lease.expires_at !== 'string') throw new Error('Checkout lease failed');
        const session = await stripe.checkout.sessions.create({
          mode: 'subscription', customer: customerId, line_items: [{ price: price.id, quantity: 1 }],
          success_url: auth.origin + '/account?state=checkout-return',
          cancel_url: auth.origin + '/account?state=checkout-canceled',
          expires_at: Math.floor(new Date(lease.expires_at).getTime() / 1000),
          client_reference_id: owner.workspace,
          subscription_data: { metadata: { proofbill_workspace: owner.workspace } },
        }, { idempotencyKey: `proofbill-test-checkout-${owner.workspace}-${lease.generation}` });
        if (!session.url || session.livemode) throw new Error('Unexpected checkout session');
        destination = session.url;
      }
    }
  } catch {
    console.error(JSON.stringify({ event: 'platform_test_checkout_failed' }));
    destination = '/account?state=checkout-error';
  }
  redirect(destination);
}

export async function openTestPortal() {
  const config = platformConfig();
  const auth = authConfig();
  if (!config || !auth) redirect('/account?state=billing-unavailable');
  let destination: string;
  try {
    const owner = await ownerWorkspace();
    if (!owner?.billing.stripe_customer_id) throw new Error('No test customer');
    const stripe = await testStripe(config);
    const portal = await stripe.billingPortal.sessions.create({
      customer: owner.billing.stripe_customer_id, return_url: auth.origin + '/account',
    });
    if (!portal.url || portal.livemode) throw new Error('Unexpected billing portal session');
    destination = portal.url;
  } catch {
    console.error(JSON.stringify({ event: 'platform_test_portal_failed' }));
    destination = '/account?state=portal-error';
  }
  redirect(destination);
}
