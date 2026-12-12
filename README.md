# ProofBill

Phase 1 is a synthetic invoice-review workspace. Open `/demo` for a seeded mismatch or choose **New review** to start with the synthetic PDF. The file picker accepts only the exact sample. It reads bytes locally and sends no PDF bytes to the server. The only PDF served by the app is a fabricated signed order.

## Run locally

Use Node.js 24.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000`. The app uses session storage, so reload retains synthetic decision history in the same browser tab.

## Deploy to Vercel

Use the Next.js framework preset, Node.js 24.x, and the repository root. Keep the default Next.js build and output settings. Install dependencies from the checked-in npm lockfile. Phase 1 requires no environment variables, provider credentials or migrations. Use preview deployments for changes to the synthetic workflow before merging to `main`.

After deployment, open `/demo` and check that the seeded draft shows a +$900 discrepancy. Confirm the proposed $0.02 rate produces a $500 draft and enables demo approval.

## Review the fixture

1. Open **New review**, load the built-in PDF, and verify § 1.1 confirms the fee includes 10,000 calls.
2. Confirm terms and run verification at the simulated $0.20 rate. The expected $500 and Stripe fixture $1,400 differ by +$900. Expand the overage line for clause § 1.2.
3. Select $0.02, rerun verification, and choose **Approve in ProofBill**. The $500 match and the prior block are visible in **Approval history**.
4. Select month 2 to see the first-invoice discount expire. Use the 10,000-call snapshot to verify the $400 and $500 allowance-boundary totals.
5. Use **Draft scenario** to reproduce unsupported tax, an expired snapshot, and a draft retrieval error. Tax, customer balance and payable are displayed separately from the pre-tax comparison.

The sign-in and sign-up pages lead to the demo. Approval writes a synthetic decision to the tab’s history. Provider connections, Stripe finalization, sending, Checkout and the customer portal belong to later phases.

## Checks

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Set `CHROMIUM_PATH` to use an installed Chromium binary. The browser suite runs desktop and mobile Chromium, including keyboard activation and axe checks on the invoice screen.

## Handoff to Phase 2

| Deliverable | Next phase consumes |
| --- | --- |
| `lib/fixture/contracts.ts` and `lib/fixture/adapter.ts` | The UI contract for confirming reviewed terms, verifying a selected snapshot and requesting approval. Preserve the three operations as the backend service takes over. |
| `lib/fixture/evidence.ts` and `public/synthetic-order.pdf` | The first-page excerpts and clause identifiers, evidence for the included allowance, the invoice-wide first-period discount and the no-tax/no-proration assumption. |
| `lib/fixture/calculation.ts`, `stripe.ts` and `reconciliation.ts` | Fixture reference implementations for independent expected lines, a separate simulated observed draft and a Stripe-minus-expected component comparison. |
| `lib/fixture/actions.ts` | Synthetic server actions with runtime validation and an approval gate that recomputes current inputs. Phase 2 supplies authoritative version and snapshot lookups, state transitions and server-owned approval rules. |
| `tests/` | Arithmetic and status cases, PDF intake, clause review, receipt of blocked and approved decisions, stale inputs, responsive navigation and accessibility regression coverage. |

Phase 2 replaces tab-owned fixture state with repository interfaces and trusted, versioned term, usage and invoice snapshots. The fixture selection only identifies synthetic inputs. Keep fixture amounts in integer USD cents, compare line components as well as totals, and keep scope-limited pre-tax agreement separate from release. The audit UI consumes the confirmed term version, the selected draft, the component amounts, the signed difference, the actor and the decision timestamp.

Remaining provider validation belongs to later phases, including real PDF extraction, Supabase tenant isolation, private Storage, Auth email delivery, vendor Stripe test drafts, separate ProofBill Checkout, and signed webhooks. Vercel preview hosting can be validated independently of these providers.

## Supabase and Stripe test billing

This integration adds an authenticated test workspace at `/account`, with hosted Stripe Checkout and Customer Portal for ProofBill’s subscription. Without provider configuration, the existing demo and demo-only auth entry points still work. Vendor Stripe invoice review stays synthetic.

1. Provision a separate test Supabase project. Apply `supabase/migrations/202612120001_proofbill_test_billing.sql` using the Supabase SQL editor or migration CLI. It creates owner-scoped workspace data, billing state, a separate Stripe event ledger and a private PDF bucket reserved for future document ingestion.
2. Add the exact test app origin as the Supabase Site URL and allow `<origin>/auth/callback`. Keep email confirmation enabled. For cross-device verification, use a confirmation link with `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`. Configure test email delivery in Supabase.
3. Set `APP_ORIGIN`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` in the intended Vercel Preview environment. The app also accepts the Vercel Marketplace aliases `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Keep server keys in sensitive environment variables.
4. In the ProofBill Stripe sandbox, create a test product with a recurring monthly price and enable the test customer portal. Configure `STRIPE_PLATFORM_TEST_SECRET_KEY`, `STRIPE_PLATFORM_TEST_ACCOUNT_ID`, and `STRIPE_PLATFORM_TEST_PRICE_ID`. A restricted key needs access to read the current account, prices and subscriptions, read/write Customers and Checkout Sessions, and create Billing Portal sessions. The app checks the current Stripe account ID before creating test objects.
5. Create a Stripe sandbox webhook for `<origin>/api/stripe/platform-webhook` with `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, and `checkout.session.completed`. Set `STRIPE_PLATFORM_TEST_WEBHOOK_SECRET` from that endpoint. If Vercel Preview is protected, use a scoped automation bypass for webhook delivery, configured privately at the Stripe endpoint. Keep user-facing preview links separate from webhook credentials.
6. Redeploy after setting variables. Sign up and verify a test email, then open `/account`, complete Stripe-hosted test Checkout, and verify status after the signed webhook is processed. Use the portal to confirm cancellation handling. Repeat with a second user and verify that each sees only their own workspace and billing state.

Subscription status records the current test Stripe state. The Checkout return URL grants no access, and test subscription status does not unlock the synthetic invoice demo. Enable real provider integrations in a dedicated test environment before any production rollout.
