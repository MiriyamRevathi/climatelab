import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUSEHOLD_EMISSION_FACTORS } from '../climateModels.ts';

test('HOUSEHOLD_EMISSION_FACTORS exposes explicit units and positive factors', () => {
  for (const factor of Object.values(HOUSEHOLD_EMISSION_FACTORS)) {
    assert.ok(factor.value > 0);
    assert.ok(factor.unit.length > 0);
    assert.ok(factor.source.length > 0);
  }
});
