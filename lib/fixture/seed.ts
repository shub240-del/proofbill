import type { ConfirmedTerms, Selection } from './contracts';
import { defaultTerms } from './evidence';
import { compare } from './reconciliation';

export const initialSelection: Selection = { period: 1, units: 15000, stripeRate: 20, scenario: 'draft' };
export const initialVersion: ConfirmedTerms = {
  id: 'seed-reviewed-order-v1', terms: { ...defaultTerms }, actor: 'Demo reviewer', confirmedAt: '2026-02-01T10:00:00.000Z',
};
export const initialRun = compare(initialVersion, initialSelection, '2026-02-01T10:00:00.000Z');
