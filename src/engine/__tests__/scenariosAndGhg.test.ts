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
