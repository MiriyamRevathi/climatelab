import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOME_CARBON_PROVENANCE_METADATA } from '../climateModels.ts';

test('BIOME_CARBON_PROVENANCE_METADATA covers tropical, temperate, and boreal biomes with units', () => {
  assert.equal(BIOME_CARBON_PROVENANCE_METADATA.length, 3);
  for (const item of BIOME_CARBON_PROVENANCE_METADATA) {
    assert.equal(item.unit, 'tC / ha');
    assert.ok(item.biomassDensityTcPerHa > 0 && item.soilDensityTcPerHa > 0);
  }
});

import { validateForestCohortBalance } from '../climateModels.ts';
import type { DeforestationParams } from '../../types/climate.ts';

const SAMPLE_FOREST: DeforestationParams = {
  biome: 'tropical',
  initialForestAreaMha: 550,
  annualClearingMha: 4.0,
  annualReforestationMha: 2.0,
  horizonYears: 40,
  soilCarbonRetentionPct: 55,
};

test('validateForestCohortBalance maintains non-negative area and carbon stock', () => {
  const check = validateForestCohortBalance(SAMPLE_FOREST);
  assert.equal(check.valid, true);
  assert.equal(check.nonNegativeArea, true);
  assert.equal(check.nonNegativeCarbon, true);
});

import { compareDeforestationScenarios } from '../climateModels.ts';

test('compareDeforestationScenarios quantifies avoided CO2 from reforestation', () => {
  const highClear = { ...SAMPLE_FOREST, annualClearingMha: 6, annualReforestationMha: 1 };
  const restore = { ...SAMPLE_FOREST, annualClearingMha: 1, annualReforestationMha: 5 };
  const diff = compareDeforestationScenarios(highClear, restore);
  assert.ok(diff.areaDifferenceMha > 0);
  assert.ok(diff.avoidedEmissionsGtCO2 > 0);
});

import { verifyRenewableDispatchBalance } from '../climateModels.ts';
import type { RenewableParams } from '../../types/climate.ts';

const SAMPLE_RENEWABLES: RenewableParams = {
  annualDemandTwh: 4200,
  demandGrowthPctYr: 1.4,
  solarCapacityGw: 1450,
  windCapacityGw: 720,
  solarCapacityFactorPct: 21,
  windCapacityFactorPct: 36,
  batteryStorageGwh: 320,
  fossilGridIntensityKgKwh: 0.58,
  horizonYears: 25,
};

test('verifyRenewableDispatchBalance confirms solar + wind + fossil meets demand every year', () => {
  const res = verifyRenewableDispatchBalance(SAMPLE_RENEWABLES);
  assert.equal(res.balanced, true, `Residual too high: ${res.maxResidualTwh} TWh`);
});

import { computeStorageRoundTripLosses } from '../climateModels.ts';

test('computeStorageRoundTripLosses computes battery throughput losses cleanly', () => {
  const loss = computeStorageRoundTripLosses(500, 1200, 0.88);
  assert.ok(loss.roundTripLossTwh > 0);
  assert.ok(loss.netDeliveredTwh < 1200);
});

import { RENEWABLE_LCOE_ASSUMPTIONS } from '../climateModels.ts';

test('RENEWABLE_LCOE_ASSUMPTIONS exposes transparent learning and escalation factors', () => {
  assert.ok(RENEWABLE_LCOE_ASSUMPTIONS.solarAnnualLearningFactor < 1);
  assert.ok(RENEWABLE_LCOE_ASSUMPTIONS.fossilAnnualEscalationFactor > 1);
});

import { validateBiodiversityInputs } from '../climateModels.ts';

test('validateBiodiversityInputs rejects out-of-range habitat loss and pH drop', () => {
  assert.equal(
    validateBiodiversityInputs({ warmingC: 2.3, habitatLossPct: 22, conservationProtectionPct: 30, oceanPhDrop: 0.24 }).valid,
    true
  );
  assert.equal(
    validateBiodiversityInputs({ warmingC: 2.3, habitatLossPct: 120, conservationProtectionPct: 30, oceanPhDrop: 0.24 }).valid,
    false
  );
});

import { sweepBiodiversityThermalPhSensitivity } from '../climateModels.ts';

test('sweepBiodiversityThermalPhSensitivity shows declining species retention as warming rises', () => {
  const sweep = sweepBiodiversityThermalPhSensitivity({
    warmingC: 2.0,
    habitatLossPct: 20,
    conservationProtectionPct: 25,
    oceanPhDrop: 0.2,
  });
  assert.ok(sweep[2].meanSpeciesIndex < sweep[0].meanSpeciesIndex);
  assert.ok(sweep[2].atRiskBiomeCount >= sweep[0].atRiskBiomeCount);
});

import { buildBiodiversityExportRows } from '../climateModels.ts';

test('buildBiodiversityExportRows formats 6 biome rows with parameter provenance', () => {
  const rows = buildBiodiversityExportRows({
    warmingC: 2.4,
    habitatLossPct: 20,
    conservationProtectionPct: 30,
    oceanPhDrop: 0.22,
  });
  assert.equal(rows.length, 6);
  assert.equal(rows[0].warmingC, 2.4);
});

import { runBiodiversityModel, runRenewableSimulation } from '../climateModels.ts';

test('integration: higher renewable capacity increases clean share and avoided CO2', () => {
  const low = runRenewableSimulation({ ...SAMPLE_RENEWABLES, solarCapacityGw: 600, windCapacityGw: 300 });
  const high = runRenewableSimulation({ ...SAMPLE_RENEWABLES, solarCapacityGw: 2400, windCapacityGw: 1200 });
  assert.ok(high.finalRenewableSharePct > low.finalRenewableSharePct);
  assert.ok(high.cumulativeAvoidedGtCO2 > low.cumulativeAvoidedGtCO2);
});

test('integration: conservation protection improves biodiversity retention', () => {
  const lowProt = runBiodiversityModel({ warmingC: 2.2, habitatLossPct: 35, conservationProtectionPct: 0, oceanPhDrop: 0.2 });
  const highProt = runBiodiversityModel({ warmingC: 2.2, habitatLossPct: 35, conservationProtectionPct: 80, oceanPhDrop: 0.2 });
  assert.ok(highProt.meanSpeciesIndex > lowProt.meanSpeciesIndex);
});
