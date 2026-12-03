import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkTwoBoxEnergyConservation,
  runTwoBoxGreenhouseSimulation,
} from '../climateModels.ts';

test('two-box EBM conserves integrated energy imbalance within discretization tolerance', () => {
  const sim = runTwoBoxGreenhouseSimulation({
    co2Ppm: 560,
    ch4Ppb: 1925,
    n2oPpb: 336,
    aerosolForcingWm2: -0.4,
    albedoDelta: 0,
    ecsCelsius: 3.0,
    horizonYears: 75,
  });
  const check = checkTwoBoxEnergyConservation(sim.series, 3.0);
  assert.equal(check.conserved, true, `Energy discrepancy too large: ${check.discrepancyZJ} ZJ`);
  assert.equal(check.surfaceAboveDeep, true);
});
