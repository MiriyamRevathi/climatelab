import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DETERMINISTIC_REFERENCE_FIXTURES,
  verifyReferenceFixtures,
} from '../climateModels.ts';

test('deterministic reference fixtures are populated and pass verification', () => {
  assert.ok(DETERMINISTIC_REFERENCE_FIXTURES.length >= 3);
  const res = verifyReferenceFixtures();
  assert.equal(res.passed, true, `Fixture failures: ${res.failures.join('; ')}`);
  assert.equal(res.total, DETERMINISTIC_REFERENCE_FIXTURES.length);
  assert.equal(res.failures.length, 0);
});

test('reference fixtures declare explicit units and positive tolerances', () => {
  for (const fixture of DETERMINISTIC_REFERENCE_FIXTURES) {
    assert.ok(fixture.tolerance > 0, `${fixture.id} must have positive tolerance`);
    assert.ok(Object.keys(fixture.units).length > 0, `${fixture.id} must declare units`);
  }
});
