import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MODEL_ASSUMPTIONS_REGISTRY,
  getModelAssumptions,
  listAssumptionModelIds,
} from '../climateModels.ts';

test('MODEL_ASSUMPTIONS_REGISTRY documents assumptions across core models', () => {
  assert.ok(MODEL_ASSUMPTIONS_REGISTRY.length >= 6);
  const modelIds = listAssumptionModelIds();
  assert.ok(modelIds.includes('radiative_forcing'));
  assert.ok(modelIds.includes('two_box_ebm'));
  assert.ok(modelIds.includes('integrated_scenario'));
});

test('getModelAssumptions filters cleanly by modelId', () => {
  const ebmAssumptions = getModelAssumptions('two_box_ebm');
  assert.ok(ebmAssumptions.length >= 2);
  assert.ok(ebmAssumptions.every((entry) => entry.modelId === 'two_box_ebm'));
  assert.equal(getModelAssumptions().length, MODEL_ASSUMPTIONS_REGISTRY.length);
});
