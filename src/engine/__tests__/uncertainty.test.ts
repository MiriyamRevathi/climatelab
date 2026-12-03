import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNCERTAINTY_TERMINOLOGY_GUIDE,
  buildUncertaintyInterval,
  classifyConfidenceLikelihood,
} from '../climateModels.ts';

test('UNCERTAINTY_TERMINOLOGY_GUIDE covers standard likelihood thresholds', () => {
  assert.ok(UNCERTAINTY_TERMINOLOGY_GUIDE.length >= 6);
  assert.equal(classifyConfidenceLikelihood(0.995), 'virtually_certain');
  assert.equal(classifyConfidenceLikelihood(0.92), 'very_likely');
  assert.equal(classifyConfidenceLikelihood(0.75), 'likely');
  assert.equal(classifyConfidenceLikelihood(0.5), 'about_as_likely_as_not');
  assert.equal(classifyConfidenceLikelihood(0.2), 'unlikely');
  assert.equal(classifyConfidenceLikelihood(0.05), 'very_unlikely');
});

test('classifyConfidenceLikelihood rejects invalid probabilities', () => {
  assert.throws(() => classifyConfidenceLikelihood(-0.1), /between 0 and 1/);
  assert.throws(() => classifyConfidenceLikelihood(1.2), /between 0 and 1/);
});

test('buildUncertaintyInterval enforces low <= central <= high', () => {
  const interval = buildUncertaintyInterval(2.59, 1.85, 3.45, 'delta_degC', 'ecs_bound');
  assert.equal(interval.low, 1.85);
  assert.equal(interval.central, 2.59);
  assert.equal(interval.high, 3.45);

  assert.throws(
    () => buildUncertaintyInterval(2.59, 3.0, 3.45, 'delta_degC', 'ecs_bound'),
    /low <= central <= high/
  );
});
