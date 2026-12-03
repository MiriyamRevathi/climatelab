import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_PROJECT_SCHEMA_VERSION,
  migrateProjectSchema,
} from '../../data/educationalDatasets.ts';

test('migrateProjectSchema upgrades legacy 1.0 partial payloads safely', () => {
  const legacy = { id: 'legacy-1', name: 'Legacy Study', version: '1.0' };
  const migrated = migrateProjectSchema(legacy);
  assert.equal(migrated.version, CURRENT_PROJECT_SCHEMA_VERSION);
  assert.equal(migrated.id, 'legacy-1');
  assert.ok(migrated.scenarios.length >= 3);
  assert.ok(migrated.greenhouse.co2Ppm > 0);
});
