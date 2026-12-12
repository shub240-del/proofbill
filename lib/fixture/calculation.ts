import type { InvoiceLine, Terms } from './contracts';

export function expectedLines(terms: Terms, period: number, units: number): InvoiceLine[] {
  return [
    { id: 'fee', label: 'Monthly fee', cents: terms.monthlyFee, clause: 'fee' },
    { id: 'overage', label: 'API usage overage', cents: Math.max(0, units - terms.allowance) * terms.overageRate, clause: 'rate' },
    { id: 'discount', label: 'First-invoice discount', cents: period === 1 ? -terms.firstDiscount : 0, clause: 'discount' },
  ];
}
