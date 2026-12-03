import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLIMATE_MODEL_VERSION,
  calculateRadiativeForcing,
  computeDeterministicHash,
  runWithReproducibilityEnvelope,
  stableSerialize,
} from '../climateModels.ts';

test('stableSerialize and computeDeterministicHash are invariant to object key order', () => {
  const a = { co2: 420, ch4: 1900, nested: { b: 2, a: 1 } };
  const b = { nested: { a: 1, b: 2 }, ch4: 1900, co2: 420 };
  assert.equal(stableSerialize(a), stableSerialize(b));
  assert.equal(computeDeterministicHash(a), computeDeterministicHash(b));
});

test('runWithReproducibilityEnvelope binds version, input hash, and constants hash', () => {
  const input = { co2Ppm: 560, ch4Ppb: 722, n2oPpb: 270, aerosolWm2: 0, albedoDelta: 0, ecsCelsius: 3.0 };
  const envRun = runWithReproducibilityEnvelope('radiative_forcing', input, (inp) =>
    calculateRadiativeForcing(
      inp.co2Ppm,
      inp.ch4Ppb,
      inp.n2oPpb,
      inp.aerosolWm2,
      inp.albedoDelta,
      inp.ecsCelsius
    )
  );
  assert.equal(envRun.environment.modelId, 'radiative_forcing');
  assert.equal(envRun.environment.modelVersion, CLIMATE_MODEL_VERSION);
  assert.equal(envRun.environment.inputHash.length, 8);
  assert.equal(envRun.environment.constantsHash.length, 8);
  assert.equal(envRun.output.co2Wm2, 3.708);
});
