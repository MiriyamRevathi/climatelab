import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PHYSICAL_PARAMETER_BOUNDS,
  validateGreenhouseInputs,
  validateOceanInputs,
  validateParameterBounds,
  validateScenarioInputs,
} from '../climateModels.ts';
import type { GreenhouseParams, OceanParams, ScenarioParameters } from '../../types/climate.ts';

test('validateParameterBounds accepts calibrated values without diagnostics', () => {
  const diag = validateParameterBounds('co2Ppm', 420, PHYSICAL_PARAMETER_BOUNDS.co2Ppm);
  assert.equal(diag, null);
});

test('validateParameterBounds emits error on non-finite and hard-bound violations', () => {
  const nanDiag = validateParameterBounds('co2Ppm', Number.NaN, PHYSICAL_PARAMETER_BOUNDS.co2Ppm);
  assert.equal(nanDiag?.severity, 'error');
  assert.equal(nanDiag?.code, 'NON_FINITE_INPUT');

  const lowDiag = validateParameterBounds('co2Ppm', 50, PHYSICAL_PARAMETER_BOUNDS.co2Ppm);
  assert.equal(lowDiag?.severity, 'error');
  assert.equal(lowDiag?.code, 'OUT_OF_PHYSICAL_BOUNDS');
});

test('validateParameterBounds emits warning outside calibrated range', () => {
  const warn = validateParameterBounds('ecsCelsius', 6.5, PHYSICAL_PARAMETER_BOUNDS.ecsCelsius);
  assert.equal(warn?.severity, 'warning');
  assert.equal(warn?.code, 'OUTSIDE_CALIBRATED_RANGE');
});

test('validateGreenhouseInputs separates errors and warnings', () => {
  const validExtreme: GreenhouseParams = {
    co2Ppm: 1400,
    ch4Ppb: 1900,
    n2oPpb: 335,
    aerosolForcingWm2: -0.4,
    albedoDelta: 0,
    ecsCelsius: 3.0,
    horizonYears: 75,
  };
  const res1 = validateGreenhouseInputs(validExtreme);
  assert.equal(res1.valid, true);
  assert.equal(res1.errors.length, 0);
  assert.equal(res1.warnings.length, 1);

  const invalid = { ...validExtreme, horizonYears: -5 };
  const res2 = validateGreenhouseInputs(invalid);
  assert.equal(res2.valid, false);
  assert.equal(res2.errors.length, 1);
});

test('validateScenarioInputs and validateOceanInputs validate bounds', () => {
  const scenario: ScenarioParameters = {
    id: 'test-scn',
    name: 'Test',
    description: 'Test scenario',
    createdAt: '2026-01-01T00:00:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 40,
    emissionsGrowthRatePct: 0.5,
    renewableAdoptionRatePct: 120,
    deforestationRateMhaYr: 2,
    populationBillions2050: 9.7,
    ecsCelsius: 3.0,
    methaneReductionPct: 20,
    albedoShift: 0,
  };
  const scnRes = validateScenarioInputs(scenario);
  assert.equal(scnRes.valid, false);
  assert.ok(scnRes.errors.some((d) => d.field === 'renewableAdoptionRatePct'));

  const ocean: OceanParams = {
    warming2100C: 2.5,
    ecsCelsius: 3.0,
    greenlandSensitivity: 1.0,
    antarcticInstability: 1.2,
    glacierMeltFactor: 1.0,
    stormSurgeMeters: 1.5,
    coastalElevationMeters: 2.0,
  };
  assert.equal(validateOceanInputs(ocean).valid, true);
});
