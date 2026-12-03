import test from 'node:test';
import assert from 'node:assert/strict';
import { GREENHOUSE_PARAMETER_METADATA } from '../climateModels.ts';

test('GREENHOUSE_PARAMETER_METADATA defines unit and bounds for every GreenhouseParams field', () => {
  const keys = Object.keys(GREENHOUSE_PARAMETER_METADATA);
  assert.equal(keys.length, 7);
  for (const meta of Object.values(GREENHOUSE_PARAMETER_METADATA)) {
    assert.ok(meta.unit.length > 0);
    assert.ok(meta.min < meta.max);
  }
});

import { calculateRadiativeForcing, computeForcingContributionShares } from '../climateModels.ts';

test('computeForcingContributionShares decomposes total absolute forcing to ~100%', () => {
  const rf = calculateRadiativeForcing(560, 1950, 345, -0.4, -0.001, 3.0);
  const shares = computeForcingContributionShares(rf);
  assert.equal(shares.length, 5);
  const sumPct = shares.reduce((s, item) => s + item.absSharePct, 0);
  assert.ok(Math.abs(sumPct - 100) <= 0.5);
});

import { SCENARIO_PRESETS_WITH_PROVENANCE } from '../climateModels.ts';

test('SCENARIO_PRESETS_WITH_PROVENANCE tags every preset with provenanceNote', () => {
  assert.equal(SCENARIO_PRESETS_WITH_PROVENANCE.length, 3);
  for (const preset of SCENARIO_PRESETS_WITH_PROVENANCE) {
    assert.ok(preset.provenanceNote.includes('Educational'));
    assert.ok(preset.parameters.durationYears > 0);
  }
});

import { cloneScenarioParameters, compareScenarioOutcomes } from '../climateModels.ts';

test('cloneScenarioParameters creates isolated copy and compareScenarioOutcomes computes deltas', () => {
  const low = SCENARIO_PRESETS_WITH_PROVENANCE[0].parameters;
  const high = SCENARIO_PRESETS_WITH_PROVENANCE[2].parameters;
  const cloned = cloneScenarioParameters(low, 'clone-1');
  assert.equal(cloned.id, 'clone-1');
  assert.equal(cloned.ecsCelsius, low.ecsCelsius);

  const diff = compareScenarioOutcomes(low, high);
  assert.ok(diff.deltaTemp2100C > 0);
  assert.ok(diff.deltaCo22100Ppm > 0);
});

import { validateScenarioHorizonConfig } from '../climateModels.ts';

test('validateScenarioHorizonConfig validates bounds and computes endYear', () => {
  const ok = validateScenarioHorizonConfig(2025, 75);
  assert.equal(ok.valid, true);
  assert.equal(ok.endYear, 2100);
  assert.equal(validateScenarioHorizonConfig(2025, 5).valid, false);
});

import { sweepScenarioNumericParameter } from '../climateModels.ts';

test('sweepScenarioNumericParameter shows warming decreases as renewable share rises', () => {
  const base = SCENARIO_PRESETS_WITH_PROVENANCE[1].parameters;
  const sweep = sweepScenarioNumericParameter(base, 'renewableAdoptionRatePct', [30, 60, 90]);
  assert.equal(sweep.length, 3);
  assert.ok(sweep[2].temp2100C < sweep[0].temp2100C);
});

import { computeScenarioEcsUncertaintyBand } from '../climateModels.ts';

test('computeScenarioEcsUncertaintyBand maintains low <= central <= high for ECS 3.0', () => {
  const band = computeScenarioEcsUncertaintyBand(SCENARIO_PRESETS_WITH_PROVENANCE[1].parameters, 2.0, 4.5);
  const last = band[band.length - 1];
  assert.ok(last.lowTempC <= last.centralTempC && last.centralTempC <= last.highTempC);
});

import { validateScenarioInputs } from '../climateModels.ts';

test('validateScenarioInputs flags out-of-calibrated ECS as warning', () => {
  const extreme = { ...SCENARIO_PRESETS_WITH_PROVENANCE[1].parameters, ecsCelsius: 6.2 };
  const val = validateScenarioInputs(extreme);
  assert.equal(val.valid, true);
  assert.equal(val.warnings.length, 1);
});

import { clearScenarioResultCache, runCachedIntegratedScenario } from '../climateModels.ts';

test('runCachedIntegratedScenario caches by full input hash and misses on parameter change', () => {
  clearScenarioResultCache();
  const base = SCENARIO_PRESETS_WITH_PROVENANCE[0].parameters;
  const first = runCachedIntegratedScenario(base);
  const second = runCachedIntegratedScenario(base);
  const third = runCachedIntegratedScenario({ ...base, ecsCelsius: 3.5 });
  assert.equal(first.cacheHit, false);
  assert.equal(second.cacheHit, true);
  assert.equal(second.cacheKey, first.cacheKey);
  assert.equal(third.cacheHit, false);
  assert.notEqual(third.cacheKey, first.cacheKey);
});

import { CLIMATE_MODEL_VERSION, buildScenarioReproducibilityPayload } from '../climateModels.ts';

test('buildScenarioReproducibilityPayload embeds modelVersion, inputHash, and output', () => {
  const payload = buildScenarioReproducibilityPayload(SCENARIO_PRESETS_WITH_PROVENANCE[1].parameters);
  assert.equal(payload.environment.modelId, 'integrated_scenario');
  assert.equal(payload.environment.modelVersion, CLIMATE_MODEL_VERSION);
  assert.ok(payload.output.timeline.length > 0);
});
