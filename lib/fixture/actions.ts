'use server';

import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { selectionSchema, termsSchema } from './contracts';
import type { ConfirmedTerms, Decision, Verification } from './contracts';
import { compare } from './reconciliation';
import { defaultTerms } from './evidence';

const versionSchema = z.object({
  id: z.string().max(80), actor: z.literal('Demo reviewer'), confirmedAt: z.iso.datetime(), terms: termsSchema,
}).strict();

export async function confirmFixture(input: unknown): Promise<ConfirmedTerms> {
  const terms = termsSchema.parse(input);
  if (terms.interpretation !== 'included') throw new Error('Resolve how the fee covers included units before confirming.');
  const changed = (['monthlyFee', 'allowance', 'overageRate', 'firstDiscount', 'periods'] as const)
    .some((field) => terms[field] !== defaultTerms[field]);
  if (changed && !terms.reviewReason) throw new Error('Enter a reason for overriding the proposed terms.');
  return { id: randomUUID(), terms, actor: 'Demo reviewer', confirmedAt: new Date().toISOString() };
}

export async function verifyFixture(version: unknown, selection: unknown): Promise<Verification> {
  return compare(versionSchema.parse(version), selectionSchema.parse(selection), new Date().toISOString());
}

export async function approveFixture(version: unknown, selection: unknown, verificationId: unknown): Promise<Decision> {
  const run = await verifyFixture(version, selection);
  if (run.id !== z.string().max(180).parse(verificationId) || run.status !== 'match') {
    throw new Error('The current fixture must pass verification before approval.');
  }
  return { id: run.id, actor: 'Demo reviewer', status: 'approved', createdAt: run.reviewedAt, run };
}
