import 'server-only';
import Stripe from 'stripe';
import { supabaseServerKey } from '../supabase/config';

export function platformConfig() {
  const secret = process.env.STRIPE_PLATFORM_TEST_SECRET_KEY;
  const account = process.env.STRIPE_PLATFORM_TEST_ACCOUNT_ID;
  const price = process.env.STRIPE_PLATFORM_TEST_PRICE_ID;
  const webhookSecret = process.env.STRIPE_PLATFORM_TEST_WEBHOOK_SECRET;
  if (!secret || !account || !price || !webhookSecret || !supabaseServerKey()) return null;
  if (!/^(sk|rk)_test_/.test(secret) || !account.startsWith('acct_') ||
    !price.startsWith('price_') || !webhookSecret.startsWith('whsec_')) {
    throw new Error('Invalid ProofBill test billing configuration');
  }
  return { secret, account, price, webhookSecret };
}

export async function testStripe(config: NonNullable<ReturnType<typeof platformConfig>>) {
  const stripe = new Stripe(config.secret, { maxNetworkRetries: 2 });
  const account = await stripe.accounts.retrieveCurrent();
  if (account.id !== config.account) throw new Error('Unexpected Stripe platform account');
  return stripe;
}

export function stripeCustomerId(customer: string | { id: string }) {
  return typeof customer === 'string' ? customer : customer.id;
}
