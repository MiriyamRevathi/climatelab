import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyBernCarbonMassBalance } from '../climateModels.ts';
import type { ScenarioParameters } from '../../types/climate.ts';

const SAMPLE_SCENARIO: ScenarioParameters = {
  id: 'bern-test',
  name: 'Bern Mass Balance Test',
  description: 'Reference policy trajectory',
  createdAt: '2026-01-01T00:00:00Z',
  startYear: 2025,
  durationYears: 75,
  baselineEmissionsGtCO2: 38,
  emissionsGrowthRatePct: 0.4,
  renewableAdoptionRatePct: 58,
  deforestationRateMhaYr: 3.5,
  populationBillions2050: 9.7,
  ecsCelsius: 3.0,
  methaneReductionPct: 15,
  albedoShift: 0,
};

test('Bern 4-pool carbon weights sum to 1 and preserve carbon mass bounds', () => {
  const balance = verifyBernCarbonMassBalance(SAMPLE_SCENARIO);
  assert.equal(balance.fractionsValid, true);
  assert.equal(balance.massConserved, true);
  assert.ok(balance.airborneFraction > 0 && balance.airborneFraction <= 1.0);
});

import { checkScenarioTimestepStability } from '../climateModels.ts';

test('integrated scenario exhibits smooth, bounded year-over-year stability', () => {
  const stab = checkScenarioTimestepStability(SAMPLE_SCENARIO);
  assert.equal(stab.allFinite, true);
  assert.equal(stab.stable, true);
});
