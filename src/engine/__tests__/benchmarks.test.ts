import test from 'node:test';
import assert from 'node:assert/strict';
import { runBenchmarkScenarioSuite } from '../climateModels.ts';

test('benchmark scenarios maintain strict low < mid < high ordering for 2100 CO2 and temperature', () => {
  const suite = runBenchmarkScenarioSuite();
  assert.equal(suite.results.length, 3);
  assert.equal(suite.orderedCo2, true);
  assert.equal(suite.orderedWarming, true);
});
