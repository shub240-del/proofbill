import type { InvoiceSnapshot, Selection } from './contracts';

export function syntheticDraft(selection: Selection): InvoiceSnapshot {
  const overage = Math.max(0, selection.units - 10000) * selection.stripeRate;
  const discount = selection.period === 1 ? -10000 : 0;
  const tax = selection.scenario === 'unsupported' ? 800 : 0;
  return {
    id: 'demo-inv-' + String(selection.period).padStart(3, '0'),
    source: 'synthetic-stripe', currency: 'USD', status: 'draft', period: selection.period,
    lines: [
      { id: 'fee', label: 'Monthly fee', cents: 50000, clause: 'fee' },
      { id: 'overage', label: 'API usage overage', cents: overage, clause: 'rate' },
      { id: 'discount', label: 'First-invoice discount', cents: discount, clause: 'discount' },
    ],
    tax, balance: 0, payable: 50000 + overage + discount + tax,
  };
}
