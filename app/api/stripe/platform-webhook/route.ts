import type Stripe from 'stripe';
import { platformConfig, stripeCustomerId, testStripe } from '../../../../lib/billing/platform';
import { billingDatabase } from '../../../../lib/supabase/server';

export const runtime = 'nodejs';

function subscriptionId(event: Stripe.Event) {
  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return event.data.object.id;
    case 'checkout.session.completed': {
      const value = event.data.object.subscription;
      return typeof value === 'string' ? value : value?.id;
    }
    default:
      return undefined;
  }
}

export async function POST(request: Request) {
  const config = platformConfig();
  if (!config) return new Response('Webhook unavailable.', { status: 503 });
  const signature = request.headers.get('stripe-signature');
  if (!signature) return new Response('Signature required.', { status: 400 });
  const StripeSDK = (await import('stripe')).default;
  const verifier = new StripeSDK(config.secret);
  let event: Stripe.Event;
  try {
    event = verifier.webhooks.constructEvent(await request.text(), signature, config.webhookSecret);
  } catch {
    return new Response('Invalid signature.', { status: 400 });
  }
  if (event.livemode || (event.account && event.account !== config.account)) return new Response('Unexpected event source.', { status: 400 });
  const id = subscriptionId(event);
  if (!id) return new Response(null, { status: 204 });
  try {
    const stripe = await testStripe(config);
    const fetchedAt = new Date().toISOString();
    const subscription = await stripe.subscriptions.retrieve(id);
    if (subscription.livemode) return new Response('Unexpected subscription source.', { status: 400 });
    if (!subscription.items.data.some(({ price }) => price.id === config.price)) return new Response(null, { status: 204 });
    const { error } = await billingDatabase().rpc('proofbill_record_platform_event', {
      event_id: event.id, customer_id: stripeCustomerId(subscription.customer), subscription_id: subscription.id,
      subscription_status: subscription.status, fetched_at: fetchedAt,
    });
    if (error) throw new Error('Platform event persistence failed');
    return new Response(null, { status: 204 });
  } catch {
    console.error(JSON.stringify({ event: 'platform_test_subscription_reconcile_failed', type: event.type }));
    return new Response('Retry reconciliation.', { status: 503 });
  }
}
