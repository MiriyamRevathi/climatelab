import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSyntheticHistoricalDataset,
  inferDatasetColumnMapping,
} from '../../data/educationalDatasets.ts';

test('inferDatasetColumnMapping detects time and numeric variable columns', () => {
  const rows = generateSyntheticHistoricalDataset() as unknown as Record<string, string | number>[];
  const mapping = inferDatasetColumnMapping(
    ['year', 'tempAnomalyC', 'co2Ppm', 'ch4Ppb', 'seaLevelMm', 'solarIrradianceWm2'],
    rows
  );
  assert.equal(mapping.timeColumn, 'year');
  assert.equal(mapping.numericColumns.length, 5);
  assert.equal(mapping.rowCount, rows.length);
});
