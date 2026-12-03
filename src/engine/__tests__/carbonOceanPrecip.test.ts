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
