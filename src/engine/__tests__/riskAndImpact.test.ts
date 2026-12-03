import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRiskAssessmentInputs } from '../climateModels.ts';
import type { RiskAssessmentParams } from '../../types/climate.ts';

const SAMPLE_RISK: RiskAssessmentParams = {
  warmingC: 2.4,
  seaLevelRiseM: 0.68,
  precipitationShiftPct: -12,
  urbanDensityIndex: 0.65,
  adaptationInvestmentPct: 35,
  regionName: 'Mediterranean Coastal Basin',
};

test('validateRiskAssessmentInputs enforces physical bounds on hazard and adaptation inputs', () => {
  assert.equal(validateRiskAssessmentInputs(SAMPLE_RISK).valid, true);
  assert.equal(validateRiskAssessmentInputs({ ...SAMPLE_RISK, adaptationInvestmentPct: 120 }).valid, false);
});

import { HAZARD_WEIGHTING_METADATA } from '../climateModels.ts';

test('HAZARD_WEIGHTING_METADATA exposes weights summing to 1.0', () => {
  assert.equal(HAZARD_WEIGHTING_METADATA.hazardCount * HAZARD_WEIGHTING_METADATA.weightPerHazard, 1.0);
});

import { evaluateCompoundHazardAmplification } from '../climateModels.ts';

test('evaluateCompoundHazardAmplification detects concurrent hot-dry stress', () => {
  const highHeatDrought = evaluateCompoundHazardAmplification({
    ...SAMPLE_RISK,
    warmingC: 3.5,
    precipitationShiftPct: -25,
    adaptationInvestmentPct: 10,
  });
  assert.equal(highHeatDrought.compoundHotDryActive, true);
  assert.ok(highHeatDrought.compoundMultiplier > 1);
});

import { computeAdaptationBenefitSummary } from '../climateModels.ts';

test('computeAdaptationBenefitSummary quantifies avoided risk and respects 45% cap', () => {
  const fullAdapt = computeAdaptationBenefitSummary({ ...SAMPLE_RISK, adaptationInvestmentPct: 100 });
  assert.ok(fullAdapt.riskPointsAvoided > 0);
  assert.ok(fullAdapt.relativeReductionPct <= 46);
});

import { runRiskTornadoSensitivity } from '../climateModels.ts';

test('runRiskTornadoSensitivity returns drivers sorted descending by swing', () => {
  const bars = runRiskTornadoSensitivity(SAMPLE_RISK);
  assert.equal(bars.length, 4);
  for (let i = 1; i < bars.length; i++) {
    assert.ok(bars[i - 1].swing >= bars[i].swing);
  }
});

import { STANDARD_BENCHMARK_SCENARIOS, normalizeImpactIndicators } from '../climateModels.ts';

test('normalizeImpactIndicators attaches explicit dimensional quantities', () => {
  const norm = normalizeImpactIndicators(STANDARD_BENCHMARK_SCENARIOS[1]);
  assert.equal(norm.warmingC.unit, 'delta_degC');
  assert.equal(norm.cumulativeEmissionsGtCO2.unit, 'GtCO2');
  assert.ok(norm.seaLevelCm.value > 0);
});

import { reconcileProjectEmissions } from '../climateModels.ts';
import { createDefaultProject } from '../../data/educationalDatasets.ts';

test('reconcileProjectEmissions summarizes scenario, grid, forest, and household carbon terms', () => {
  const proj = createDefaultProject();
  const rec = reconcileProjectEmissions(proj);
  assert.ok(rec.scenarioCumulativeGtCO2 > 0);
  assert.ok(rec.renewablesAvoidedGtCO2 > 0);
  assert.ok(rec.householdNetTonsYr > 0);
});

import { propagateRiskUncertaintyEnvelope } from '../climateModels.ts';

test('propagateRiskUncertaintyEnvelope brackets central composite risk', () => {
  const env = propagateRiskUncertaintyEnvelope(SAMPLE_RISK, 0.6);
  assert.ok(env.low <= env.central && env.central <= env.high);
});

import { rankHazardsByMitigatedRisk } from '../climateModels.ts';

test('rankHazardsByMitigatedRisk orders hazards descending with 1-based ranks', () => {
  const ranked = rankHazardsByMitigatedRisk(SAMPLE_RISK);
  assert.equal(ranked.length, 5);
  assert.equal(ranked[0].rank, 1);
  assert.ok(ranked[0].mitigatedIndex >= ranked[4].mitigatedIndex);
});

import { generateRiskModelValidationReport } from '../climateModels.ts';

test('generateRiskModelValidationReport confirms adaptation and warming monotonicity invariants', () => {
  const report = generateRiskModelValidationReport(SAMPLE_RISK);
  assert.equal(report.passed, true);
});
