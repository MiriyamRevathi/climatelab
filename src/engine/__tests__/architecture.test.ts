import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCIENTIFIC_MODEL_BOUNDARIES,
  checkScientificArchitectureBoundaries,
  getModelBoundary,
} from '../climateModels.ts';

test('SCIENTIFIC_MODEL_BOUNDARIES passes architecture boundary check', () => {
  const result = checkScientificArchitectureBoundaries();
  assert.equal(result.passed, true, `Issues: ${result.issues.join('; ')}`);
  assert.ok(Object.keys(SCIENTIFIC_MODEL_BOUNDARIES).length >= 3);
});

test('getModelBoundary returns explicit inScope and outOfScope entries', () => {
  const ebm = getModelBoundary('two_box_ebm');
  assert.ok(ebm);
  assert.equal(ebm.layer, 'engine_ts');
  assert.ok(ebm.inScope.length > 0);
  assert.ok(ebm.outOfScope.length > 0);
  assert.ok(ebm.coupledDependencies.includes('radiative_forcing'));
});
