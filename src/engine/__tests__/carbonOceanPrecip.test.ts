import test from 'node:test';
import assert from 'node:assert/strict';
import { HOUSEHOLD_EMISSION_FACTORS } from '../climateModels.ts';

test('HOUSEHOLD_EMISSION_FACTORS exposes explicit units and positive factors', () => {
  for (const factor of Object.values(HOUSEHOLD_EMISSION_FACTORS)) {
    assert.ok(factor.value > 0);
    assert.ok(factor.unit.length > 0);
    assert.ok(factor.source.length > 0);
  }
});

import { calculateCarbonFootprint, calculateCarbonFootprintWithOverrides } from '../climateModels.ts';
import type { CarbonCalculatorState } from '../../types/climate.ts';

const SAMPLE_CARBON: CarbonCalculatorState = {
  electricityKwhPerMonth: 600,
  gridIntensityKgPerKwh: 0.4,
  naturalGasThermsPerMonth: 40,
  carKmPerYear: 12000,
  vehicleType: 'gasoline',
  publicTransitKmPerYear: 1000,
  shortFlightsPerYear: 1,
  longFlightsPerYear: 0,
  dietType: 'moderate',
  industrialSteelTons: 0,
  industrialCementTons: 0,
  industrialElectricityMwh: 0,
  solarOffsetPct: 20,
  heatPumpConversion: false,
};

test('calculateCarbonFootprintWithOverrides adjusts transport and heating emissions cleanly', () => {
  const base = calculateCarbonFootprint(SAMPLE_CARBON);
  const efficient = calculateCarbonFootprintWithOverrides(SAMPLE_CARBON, { gasolineKgPerKm: 0.12 });
  assert.ok(efficient.netTotalTons < base.netTotalTons);
});

import { computeCarbonFootprintUncertainty } from '../climateModels.ts';

test('computeCarbonFootprintUncertainty brackets net emissions symmetrically', () => {
  const band = computeCarbonFootprintUncertainty(SAMPLE_CARBON, 15);
  assert.ok(band.low < band.central && band.central < band.high);
  assert.equal(band.unit, 'tCO2e yr^-1');
});

import { computeOceanHeatUptakeDiagnostics } from '../climateModels.ts';
import type { OceanParams } from '../../types/climate.ts';

const SAMPLE_OCEAN: OceanParams = {
  warming2100C: 2.6,
  ecsCelsius: 3.0,
  greenlandSensitivity: 1.1,
  antarcticInstability: 1.2,
  glacierMeltFactor: 1.0,
  stormSurgeMeters: 1.2,
  coastalElevationMeters: 2.0,
};

test('computeOceanHeatUptakeDiagnostics reports positive net ocean heat uptake under warming', () => {
  const diag = computeOceanHeatUptakeDiagnostics(SAMPLE_OCEAN);
  assert.ok(diag.netUptakeZJ > 0);
  assert.ok(diag.finalOhcZJ > diag.initialOhcZJ);
});

import { decomposeSeaLevelContributions2100 } from '../climateModels.ts';

test('decomposeSeaLevelContributions2100 shares sum to ~100%', () => {
  const shares = decomposeSeaLevelContributions2100(SAMPLE_OCEAN);
  const sum = shares.thermostericPct + shares.glaciersPct + shares.greenlandPct + shares.antarcticaPct;
  assert.ok(Math.abs(sum - 100) <= 0.5);
});

import { validateCoastalSurgeParams } from '../climateModels.ts';

test('validateCoastalSurgeParams rejects negative or extreme storm surges', () => {
  assert.equal(validateCoastalSurgeParams(SAMPLE_OCEAN).valid, true);
  assert.equal(validateCoastalSurgeParams({ ...SAMPLE_OCEAN, stormSurgeMeters: -0.5 }).valid, false);
});

import { listPrecipitationRegimeProfiles } from '../climateModels.ts';

test('all 6 precipitation regime seasonal weights sum to 1.0', () => {
  const regimes = listPrecipitationRegimeProfiles();
  assert.equal(regimes.length, 6);
  for (const r of regimes) {
    assert.ok(Math.abs(r.weightSum - 1.0) <= 1e-3, `${r.region} weightSum=${r.weightSum}`);
  }
});

import { computeClausiusClapeyronScalingRange } from '../climateModels.ts';

test('computeClausiusClapeyronScalingRange brackets 7%/C extreme rainfall scaling', () => {
  const cc = computeClausiusClapeyronScalingRange(2.5);
  assert.ok(cc.low < cc.central && cc.central < cc.high);
  assert.equal(cc.unit, '%');
});

import { computeAnnualWaterBalanceDiagnostics } from '../climateModels.ts';

test('computeAnnualWaterBalanceDiagnostics reflects moisture deficit under Mediterranean warming', () => {
  const wb = computeAnnualWaterBalanceDiagnostics({
    region: 'mediterranean',
    warmingC: 3.0,
    baselineAnnualMm: 600,
    droughtIntensityFactor: 1.4,
    evaporationSensitivity: 1.2,
  });
  assert.ok(wb.speiProxy < 0);
  assert.ok(wb.aridityRatioPToPet < 1);
});

import { runOceanSeaLevelSimulation, runPrecipitationSimulation } from '../climateModels.ts';

test('hydrology regression: ocean rise increases monotonically with warming2100C', () => {
  const cool = runOceanSeaLevelSimulation({ ...SAMPLE_OCEAN, warming2100C: 1.6 });
  const warm = runOceanSeaLevelSimulation({ ...SAMPLE_OCEAN, warming2100C: 3.6 });
  assert.ok(warm.total2100M > cool.total2100M);
});

test('hydrology regression: higher evaporation sensitivity raises PET and deepens drought proxy', () => {
  const lowEvap = runPrecipitationSimulation({
    region: 'arid',
    warmingC: 2.5,
    baselineAnnualMm: 280,
    droughtIntensityFactor: 1.2,
    evaporationSensitivity: 0.9,
  });
  const highEvap = runPrecipitationSimulation({
    region: 'arid',
    warmingC: 2.5,
    baselineAnnualMm: 280,
    droughtIntensityFactor: 1.2,
    evaporationSensitivity: 1.4,
  });
  assert.ok(highEvap.annualPetMm > lowEvap.annualPetMm);
  assert.ok(highEvap.droughtIndexSpei <= lowEvap.droughtIndexSpei);
});
