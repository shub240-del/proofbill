import { z } from 'zod';
import type { Clause } from './evidence';

const whole = z.number().int().nonnegative().max(1_000_000);

export const termsSchema = z.object({
  currency: z.literal('USD'),
  monthlyFee: whole,
  allowance: whole,
  overageRate: whole,
  firstDiscount: whole,
  periods: z.number().int().min(1).max(12),
  interpretation: z.enum(['included', 'unresolved', 'custom']),
  reviewReason: z.string().trim().max(500),
}).strict();

export const selectionSchema = z.object({
  period: z.number().int().min(1).max(12),
  units: whole,
  stripeRate: z.union([z.literal(2), z.literal(20)]),
  scenario: z.enum(['draft', 'expired', 'unsupported', 'error']),
}).strict();

export type Terms = z.infer<typeof termsSchema>;
export type Selection = z.infer<typeof selectionSchema>;
export type ConfirmedTerms = { id: string; actor: 'Demo reviewer'; confirmedAt: string; terms: Terms };
export type Component = 'fee' | 'overage' | 'discount';
export type InvoiceLine = { id: Component; label: string; cents: number; clause: Clause };
export type InvoiceSnapshot = {
  id: string; source: 'synthetic-stripe'; currency: 'USD'; status: 'draft'; period: number;
  lines: InvoiceLine[]; tax: number; balance: number; payable: number;
};
export type RunStatus = 'mismatch' | 'match' | 'expired' | 'unsupported';
export type Verification = {
  id: string; termsId: string; confirmedTerms: ConfirmedTerms; observed: InvoiceSnapshot; selection: Selection;
  expected: InvoiceLine[]; expectedTotal: number; observedTotal: number; delta: number;
  status: RunStatus; reviewedAt: string;
};
export type Decision = {
  id: string; status: 'blocked' | 'approved'; actor: 'Demo reviewer'; createdAt: string; run: Verification;
};

export interface FixtureAdapter {
  confirm(input: Terms): Promise<ConfirmedTerms>;
  verify(version: ConfirmedTerms, selection: Selection): Promise<Verification>;
  approve(version: ConfirmedTerms, selection: Selection, verification: Verification): Promise<Decision>;
}
