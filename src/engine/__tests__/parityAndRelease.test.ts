import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateRadiativeForcing, runTwoBoxGreenhouseSimulation } from '../climateModels.ts';

test('TS engine evaluates shared TypeScript/Python parity fixtures finitely', () => {
  const raw = JSON.parse(
    fs.readFileSync(path.resolve('docs/science/PARITY_FIXTURES.json'), 'utf-8')
  );
  for (const c of raw.radiative_forcing_cases) {
    const rf = calculateRadiativeForcing(
      c.co2Ppm,
      c.ch4Ppb,
      c.n2oPpb,
      c.aerosolWm2,
      c.albedoDelta,
      c.ecsCelsius
    );
    assert.ok(Number.isFinite(rf.totalWm2));
  }
  const sim = runTwoBoxGreenhouseSimulation({
    co2Ppm: 560,
    ch4Ppb: 1925,
    n2oPpb: 336,
    aerosolForcingWm2: -0.4,
    albedoDelta: 0,
    ecsCelsius: 3.0,
    horizonYears: 50,
  });
  assert.equal(sim.series.length, 51);
});
