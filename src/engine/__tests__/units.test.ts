import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLIMATE_UNITS,
  atmosphericGtCO2ToCo2Ppm,
  co2PpmToAtmosphericGtCO2,
  convertUnitValue,
  createQuantity,
  formatQuantityWithUnit,
  getUnitDefinition,
} from '../climateModels.ts';

test('unit registry covers core climate dimensions', () => {
  assert.equal(getUnitDefinition('ppm')?.dimension, 'concentration');
  assert.equal(getUnitDefinition('W m^-2')?.dimension, 'radiative_flux');
  assert.equal(getUnitDefinition('ZJ')?.dimension, 'energy');
  assert.ok(Object.keys(CLIMATE_UNITS).length >= 12);
});

test('convertUnitValue converts compatible units accurately', () => {
  assert.ok(Math.abs(convertUnitValue(1000, 'ppb', 'ppm') - 1) < 1e-12);
  assert.equal(convertUnitValue(420, 'ppm', 'ppm'), 420);
  assert.equal(convertUnitValue(0, 'degC', 'K'), 273.15);
  assert.equal(convertUnitValue(273.15, 'K', 'degC'), 0);
  assert.equal(convertUnitValue(1.5, 'm', 'mm'), 1500);
  const gtCo2 = convertUnitValue(1, 'GtC', 'GtCO2');
  assert.ok(Math.abs(gtCo2 - 3.6667) < 1e-4);
});

test('convertUnitValue rejects incompatible dimensions and non-finite numbers', () => {
  assert.throws(() => convertUnitValue(20, 'degC', 'ppm'), /Incompatible dimensions/);
  assert.throws(() => convertUnitValue(Number.NaN, 'ppm', 'ppb'), /finite number/);
  assert.throws(() => convertUnitValue(10, 'unknown_unit', 'ppm'), /Unknown unit/);
});

test('atmospheric CO2 ppm and GtCO2 mass conversions round-trip', () => {
  const mass = co2PpmToAtmosphericGtCO2(420);
  const ppm = atmosphericGtCO2ToCo2Ppm(mass);
  assert.ok(Math.abs(ppm - 420) < 1e-9);
});

test('createQuantity and formatQuantityWithUnit preserve dimensional metadata', () => {
  const q = createQuantity(2.587, 'delta_degC');
  assert.equal(q.dimension, 'temperature_anomaly');
  assert.equal(formatQuantityWithUnit(q, 2), '2.59 delta_degC');
});
