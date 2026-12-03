import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLinearRegression,
  computeMovingAverage,
  computeSummaryStatistics,
} from '../climateModels.ts';

test('computeLinearRegression handles empty, single-point, and constant-x edge cases safely', () => {
  const empty = computeLinearRegression([], []);
  assert.equal(empty.slope, 0);
  assert.equal(empty.rSquared, 0);

  const single = computeLinearRegression([2000], [1.2]);
  assert.equal(single.slope, 0);

  const vertical = computeLinearRegression([2000, 2000, 2000], [1, 2, 3]);
  assert.equal(vertical.slope, 0);
  assert.equal(vertical.rSquared, 0);
});

test('computeMovingAverage handles leading nulls, window=1, and window > length', () => {
  assert.deepEqual(computeMovingAverage([1, 2, 3, 4], 1), [1, 2, 3, 4]);
  assert.deepEqual(computeMovingAverage([1, 2, 3, 4], 3), [null, null, 2, 3]);
  assert.deepEqual(computeMovingAverage([1, 2], 5), [null, null]);
  assert.equal(computeSummaryStatistics([]).count, 0);
});

import { detectAnomalies } from '../climateModels.ts';

test('detectAnomalies validates threshold, ignores constant series, and flags spikes', () => {
  assert.deepEqual(detectAnomalies([5, 5, 5, 5], 1.5), []);
  assert.throws(() => detectAnomalies([1, 2, 3], 0), /positive finite/);

  const series = [0, 0.1, -0.1, 0.05, -0.05, 0.02, 0.01, -0.02, 4.5];
  const flagged = detectAnomalies(series, 1.8);
  assert.equal(flagged.length, 1);
  assert.equal(flagged[0].index, 8);
});

import { computeMeanConfidenceInterval95 } from '../climateModels.ts';

test('computeMeanConfidenceInterval95 brackets sample mean symmetrically', () => {
  const ci = computeMeanConfidenceInterval95([1.0, 1.2, 0.8, 1.1, 0.9, 1.05, 0.95]);
  assert.equal(ci.n, 7);
  assert.ok(ci.low < ci.estimate && ci.estimate < ci.high);
  assert.ok(Math.abs((ci.estimate - ci.low) - (ci.high - ci.estimate)) < 1e-3);
});
