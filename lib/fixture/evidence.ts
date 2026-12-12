export const evidence = {
  fee: { page: 1, clause: '§ 1.1', label: 'Monthly fee and included usage', excerpt: 'The USD 500 monthly fee includes 10,000 API calls per billing period.' },
  rate: { page: 1, clause: '§ 1.2', label: 'Usage above the allowance', excerpt: 'API calls above the included allowance are billed at USD 0.02 per call.' },
  discount: { page: 1, clause: '§ 1.3', label: 'First-invoice discount', excerpt: 'An invoice-wide USD 100 discount applies to the first monthly invoice only, after usage charges.' },
  term: { page: 1, clause: '§ 2.1', label: 'Term and billing periods', excerpt: 'The term starts January 1, 2026 and covers 12 monthly billing periods.' },
  adjustments: { page: 1, clause: '§ 2.2', label: 'Taxes and proration', excerpt: 'No tax or proration applies to this synthetic order.' },
} as const;

export type Clause = keyof typeof evidence;
export const samplePdf = '/synthetic-order.pdf#page=1';
export const defaultTerms = {
  currency: 'USD', monthlyFee: 50000, allowance: 10000, overageRate: 2, firstDiscount: 10000,
  periods: 12, interpretation: 'included', reviewReason: '',
} as const;
