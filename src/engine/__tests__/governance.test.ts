import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLIMATE_MODEL_VERSION,
  MODEL_GOVERNANCE_REGISTRY,
  auditModelGovernanceRegistry,
  getModelGovernance,
  listModelGovernance,
} from '../climateModels.ts';

test('model governance registry passes completeness audit', () => {
  const audit = auditModelGovernanceRegistry();
  assert.equal(audit.passed, true, `Unexpected audit issues: ${audit.issues.join('; ')}`);
  assert.ok(audit.modelCount >= 3);
  assert.equal(listModelGovernance().length, audit.modelCount);
});

test('registered models declare version, equations, units, and limitations', () => {
  const rf = getModelGovernance('radiative_forcing');
  assert.ok(rf);
  assert.equal(rf.version, CLIMATE_MODEL_VERSION);
  assert.ok(rf.inputs.every((v) => v.unit.length > 0));
  assert.ok(rf.outputs.every((v) => v.unit.length > 0));
  assert.ok(rf.limitations.length > 0);
});

test('governance audit flags incomplete registry entries', () => {
  const broken = {
    ...MODEL_GOVERNANCE_REGISTRY,
    incomplete_test: {
      ...MODEL_GOVERNANCE_REGISTRY.radiative_forcing,
      id: 'incomplete_test',
      equationSummary: '',
      limitations: [],
    },
  };
  const audit = auditModelGovernanceRegistry(broken);
  assert.equal(audit.passed, false);
  assert.ok(audit.issues.some((msg) => msg.includes('incomplete_test')));
});
