import type { ConfirmedTerms, Selection, Verification } from './contracts';
import { expectedLines } from './calculation';
import { syntheticDraft } from './stripe';

export function compare(version: ConfirmedTerms, selection: Selection, reviewedAt: string): Verification {
  const { terms } = version;
  if (selection.scenario === 'error') throw new Error('The synthetic draft could not be retrieved. Select a supported draft and retry.');
  if (terms.interpretation !== 'included' || selection.period > terms.periods) {
    throw new Error('Confirm a supported allowance interpretation and select a period within the term.');
  }
  const expected = expectedLines(terms, selection.period, selection.units);
  const observed = syntheticDraft(selection);
  const expectedTotal = expected.reduce((total, line) => total + line.cents, 0);
  const observedTotal = observed.lines.reduce((total, line) => total + line.cents, 0);
  const matched = expected.length === observed.lines.length && expected.every(
    (line) => observed.lines.filter((other) => line.id === other.id && line.cents === other.cents).length === 1,
  );
  let status: Verification['status'] = matched ? 'match' : 'mismatch';
  if (selection.scenario === 'expired') status = 'expired';
  if (selection.scenario === 'unsupported' || observed.tax !== 0 || observed.balance !== 0 || expectedTotal < 0) status = 'unsupported';
  const fingerprint = [terms.currency, terms.monthlyFee, terms.allowance, terms.overageRate,
    terms.firstDiscount, terms.periods, terms.interpretation].join(':');
  return { id: `fixture:${version.id}:${fingerprint}:${selection.period}:${selection.units}:${selection.stripeRate}:${selection.scenario}`,
    termsId: version.id, confirmedTerms: version, observed, selection, expected, expectedTotal, observedTotal,
    delta: observedTotal - expectedTotal, status, reviewedAt };
}
