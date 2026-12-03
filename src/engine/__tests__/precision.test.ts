import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NUMERICAL_PRECISION_POLICY,
  assertFiniteSeries,
  withinTolerance,
} from '../climateModels.ts';

test('NUMERICAL_PRECISION_POLICY covers core numerical models', () => {
  assert.ok(NUMERICAL_PRECISION_POLICY.radiative_forcing);
  assert.ok(NUMERICAL_PRECISION_POLICY.two_box_ebm);
  assert.ok(NUMERICAL_PRECISION_POLICY.integrated_scenario);
  assert.ok(NUMERICAL_PRECISION_POLICY.linear_regression);
});

test('withinTolerance evaluates combined absTol + relTol correctly', () => {
  const spec = NUMERICAL_PRECISION_POLICY.two_box_ebm.tolerance;
  const pass = withinTolerance(2.503, 2.5, spec);
  assert.equal(pass.passed, true);

  const fail = withinTolerance(2.6, 2.5, spec);
  assert.equal(fail.passed, false);

  const nonFinite = withinTolerance(Number.NaN, 1.0, spec);
  assert.equal(nonFinite.passed, false);
});

test('assertFiniteSeries accepts valid series and rejects NaN or Infinity', () => {
  assert.doesNotThrow(() => assertFiniteSeries('temperature', [0.1, 0.25, 1.4]));
  assert.throws(
    () => assertFiniteSeries('temperature', [0.1, Number.POSITIVE_INFINITY]),
    /Non-finite value/
  );
});
