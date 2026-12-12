import type { Verification } from './contracts';

export function money(cents: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}
export const units = (value: number) => new Intl.NumberFormat('en-US').format(value);
export const signedMoney = (value: number) => value > 0 ? '+' + money(value) : money(value);

export function periodLabel(period: number) {
  const start = new Date(Date.UTC(2026, period - 1, 1));
  const end = new Date(Date.UTC(2026, period, 0));
  const format = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `${format.format(start)} – ${format.format(end)}, 2026`;
}

export function explanation(run: Verification) {
  const expected = run.expected.find((line) => line.id === 'overage')!;
  const observed = run.observed.lines.find((line) => line.id === 'overage')!;
  if (run.status === 'expired') return 'The fixture snapshot has expired. Select a current draft and rerun verification.';
  if (run.status === 'unsupported') return 'An unsupported tax or adjustment affects this draft. The pre-tax amounts are shown for reference, and approval is blocked.';
  if (expected.cents !== observed.cents) return `Stripe’s simulated overage is ${money(observed.cents)}. The amount calculated from confirmed clause § 1.2 is ${money(expected.cents)}.`;
  if (run.status === 'mismatch') return 'One or more draft lines differ from the confirmed terms. Expand the lines to compare the amounts and their contract evidence.';
  return 'The monthly fee, usage overage and period-specific discount agree with the confirmed clauses.';
}
