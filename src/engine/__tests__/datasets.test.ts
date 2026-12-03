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

import { parseCsvWithDiagnostics } from '../../data/educationalDatasets.ts';

test('parseCsvWithDiagnostics reports malformed row line numbers cleanly', () => {
  const csv = '# comment\nyear,temp\n2020,1.1\nbad_row_missing_col\n2021,1.2\n';
  const res = parseCsvWithDiagnostics(csv);
  assert.equal(res.rows.length, 2);
  assert.equal(res.skippedRows.length, 1);
  assert.equal(res.skippedRows[0].lineNumber, 4);
});
