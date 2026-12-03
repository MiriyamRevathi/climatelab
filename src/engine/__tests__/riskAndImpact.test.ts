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
