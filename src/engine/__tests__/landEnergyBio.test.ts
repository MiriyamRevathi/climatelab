import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOME_CARBON_PROVENANCE_METADATA } from '../climateModels.ts';

test('BIOME_CARBON_PROVENANCE_METADATA covers tropical, temperate, and boreal biomes with units', () => {
  assert.equal(BIOME_CARBON_PROVENANCE_METADATA.length, 3);
  for (const item of BIOME_CARBON_PROVENANCE_METADATA) {
    assert.equal(item.unit, 'tC / ha');
    assert.ok(item.biomassDensityTcPerHa > 0 && item.soilDensityTcPerHa > 0);
  }
});
