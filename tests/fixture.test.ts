import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmFixture, approveFixture, verifyFixture } from '../lib/fixture/actions';
import { initialSelection, initialVersion } from '../lib/fixture/seed';

const corrected = { ...initialSelection, stripeRate: 2 } as const;

test('demonstrates the $900 signed delta and the corrected $500 invoice', async () => {
  const bad = await verifyFixture(initialVersion, initialSelection);
  assert.deepEqual([bad.expectedTotal, bad.observedTotal, bad.delta, bad.status], [50000, 140000, 90000, 'mismatch']);
  await assert.rejects(approveFixture(initialVersion, initialSelection, bad.id));
  const good = await verifyFixture(initialVersion, corrected);
  assert.deepEqual([good.expectedTotal, good.observedTotal, good.delta, good.status], [50000, 50000, 0, 'match']);
  assert.equal((await approveFixture(initialVersion, corrected, good.id)).status, 'approved');
  await assert.rejects(approveFixture(initialVersion, { ...corrected, units: 10000 }, good.id));
});

test('only applies the discount in the first period and handles allowance boundaries', async () => {
  for (const [period, units, total] of [[1, 15000, 50000], [2, 15000, 60000], [1, 10000, 40000], [2, 10000, 50000], [1, 0, 40000], [1, 10001, 40002], [12, 15000, 60000]]) {
    const run = await verifyFixture(initialVersion, { ...corrected, units, period });
    assert.deepEqual([run.expectedTotal, run.delta, run.status], [total, 0, 'match']);
  }
  await assert.rejects(verifyFixture(initialVersion, { ...corrected, period: 13 }));
  await assert.rejects(verifyFixture(initialVersion, { ...corrected, units: undefined }));
});

test('rejects ambiguous terms and requires a reason for a reviewer override', async () => {
  await assert.rejects(confirmFixture({ ...initialVersion.terms, interpretation: 'unresolved' }));
  await assert.rejects(confirmFixture({ ...initialVersion.terms, monthlyFee: 51000 }));
  await assert.rejects(confirmFixture({ ...initialVersion.terms, currency: 'EUR' }));
  const version = await confirmFixture({ ...initialVersion.terms, monthlyFee: 51000, reviewReason: 'Synthetic override' });
  assert.notEqual(version.id, initialVersion.id);
  assert.equal(version.terms.reviewReason, 'Synthetic override');
});

test('expired and unsupported snapshots block approval even when pre-tax totals match', async () => {
  for (const scenario of ['expired', 'unsupported'] as const) {
    const selection = { ...corrected, scenario };
    const run = await verifyFixture(initialVersion, selection);
    assert.deepEqual([run.status, run.delta], [scenario, 0]);
    await assert.rejects(approveFixture(initialVersion, selection, run.id));
  }
  const taxed = await verifyFixture(initialVersion, { ...corrected, scenario: 'unsupported' });
  assert.deepEqual([taxed.observed.tax, taxed.observed.balance, taxed.observed.payable], [800, 0, 50800]);
  await assert.rejects(verifyFixture(initialVersion, { ...corrected, scenario: 'error' }));
});

test('equal totals with different components still block approval', async () => {
  const version = await confirmFixture({ ...initialVersion.terms, monthlyFee: 50100, firstDiscount: 10100, reviewReason: 'Synthetic offsetting changes' });
  const run = await verifyFixture(version, corrected);
  assert.equal(run.delta, 0);
  assert.equal(run.status, 'mismatch');
  await assert.rejects(approveFixture(version, corrected, run.id));
});
