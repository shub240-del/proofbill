import { approveFixture, confirmFixture, verifyFixture } from './actions';
import type { FixtureAdapter } from './contracts';

export const fixtureAdapter: FixtureAdapter = {
  confirm: confirmFixture,
  verify: verifyFixture,
  approve: (version, selection, verification) => approveFixture(version, selection, verification.id),
};
