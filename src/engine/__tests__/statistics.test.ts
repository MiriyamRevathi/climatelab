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
