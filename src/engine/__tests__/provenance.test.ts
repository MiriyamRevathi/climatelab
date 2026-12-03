import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SYNTHETIC_DATASET_PROVENANCE,
  assertSyntheticDatasetLabeled,
  getDatasetProvenance,
} from '../climateModels.ts';

test('built-in synthetic datasets carry explicit provenance and non-authoritative flags', () => {
  const keys = Object.keys(SYNTHETIC_DATASET_PROVENANCE);
  assert.ok(keys.length >= 3);
  for (const key of keys) {
    const rec = getDatasetProvenance(key);
    assert.ok(rec);
    assert.equal(rec.origin, 'synthetic_educational');
    assert.equal(rec.isAuthoritativeObservation, false);
    assert.doesNotThrow(() => assertSyntheticDatasetLabeled(rec));
  }
});

test('assertSyntheticDatasetLabeled rejects mislabeled authoritative synthetic records', () => {
  const broken = {
    ...SYNTHETIC_DATASET_PROVENANCE.global_temperature_synthetic,
    isAuthoritativeObservation: true,
  };
  assert.throws(() => assertSyntheticDatasetLabeled(broken), /must never be marked/);
});
