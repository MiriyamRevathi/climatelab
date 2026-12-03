import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PHYSICAL_CONSTANTS,
  calculateRadiativeForcing,
} from '../climateModels.ts';

test('pre-industrial baseline yields exact zero radiative forcing across components', () => {
  const res = calculateRadiativeForcing(
    PHYSICAL_CONSTANTS.CO2_PREINDUSTRIAL_PPM,
    PHYSICAL_CONSTANTS.CH4_PREINDUSTRIAL_PPB,
    PHYSICAL_CONSTANTS.N2O_PREINDUSTRIAL_PPB,
    0,
    0,
    3.0
  );
  assert.equal(res.co2Wm2, 0);
  assert.equal(res.ch4Wm2, 0);
  assert.equal(res.n2oWm2, 0);
  assert.equal(res.albedoWm2, 0);
  assert.equal(res.totalWm2, 0);
  assert.equal(res.equilibriumWarmingC, 0);
});

test('CO2 radiative forcing obeys logarithmic 2x and 4x scaling', () => {
  const doubled = calculateRadiativeForcing(560, 722, 270, 0, 0, 3.0);
  const quadrupled = calculateRadiativeForcing(1120, 722, 270, 0, 0, 3.0);
  assert.ok(Math.abs(doubled.co2Wm2 - 5.35 * Math.log(2)) < 1e-3);
  assert.ok(Math.abs(quadrupled.co2Wm2 - 2 * doubled.co2Wm2) < 2e-3);
});

test('greenhouse gases are monotonically increasing and positive albedo cools', () => {
  const lowCh4 = calculateRadiativeForcing(420, 1000, 300, 0, 0, 3.0);
  const highCh4 = calculateRadiativeForcing(420, 2500, 300, 0, 0, 3.0);
  assert.ok(highCh4.ch4Wm2 > lowCh4.ch4Wm2);

  const brightAlbedo = calculateRadiativeForcing(420, 1900, 336, 0, 0.01, 3.0);
  assert.ok(brightAlbedo.albedoWm2 < 0);
  assert.ok(Math.abs(brightAlbedo.albedoWm2 - -(1361 / 4) * 0.01) < 1e-3);
});
