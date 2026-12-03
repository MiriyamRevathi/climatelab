import test from 'node:test';
import assert from 'node:assert/strict';
import { GREENHOUSE_PARAMETER_METADATA } from '../climateModels.ts';

test('GREENHOUSE_PARAMETER_METADATA defines unit and bounds for every GreenhouseParams field', () => {
  const keys = Object.keys(GREENHOUSE_PARAMETER_METADATA);
  assert.equal(keys.length, 7);
  for (const meta of Object.values(GREENHOUSE_PARAMETER_METADATA)) {
    assert.ok(meta.unit.length > 0);
    assert.ok(meta.min < meta.max);
  }
});

import { calculateRadiativeForcing, computeForcingContributionShares } from '../climateModels.ts';

test('computeForcingContributionShares decomposes total absolute forcing to ~100%', () => {
  const rf = calculateRadiativeForcing(560, 1950, 345, -0.4, -0.001, 3.0);
  const shares = computeForcingContributionShares(rf);
  assert.equal(shares.length, 5);
  const sumPct = shares.reduce((s, item) => s + item.absSharePct, 0);
  assert.ok(Math.abs(sumPct - 100) <= 0.5);
});
