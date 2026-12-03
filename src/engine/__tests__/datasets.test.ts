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

import { cleanNumericSeries } from '../climateModels.ts';

test('cleanNumericSeries supports drop, zero-fill, and linear interpolation', () => {
  const raw = [1.0, null, 3.0, Number.NaN, 5.0];
  assert.deepEqual(cleanNumericSeries(raw, 'drop'), { cleaned: [1.0, 3.0, 5.0], missingCount: 2 });
  assert.deepEqual(cleanNumericSeries(raw, 'zero'), { cleaned: [1.0, 0, 3.0, 0, 5.0], missingCount: 2 });
  assert.deepEqual(cleanNumericSeries(raw, 'linear_interpolate'), { cleaned: [1.0, 2.0, 3.0, 4.0, 5.0], missingCount: 2 });
});

import { convertTemperatureAnomalyDelta } from '../climateModels.ts';

test('convertTemperatureAnomalyDelta preserves C/K equivalence and scales F by 1.8', () => {
  assert.equal(convertTemperatureAnomalyDelta(1.5, 'C'), 1.5);
  assert.equal(convertTemperatureAnomalyDelta(1.5, 'K'), 1.5);
  assert.equal(convertTemperatureAnomalyDelta(1.5, 'F'), 2.7);
});

import { REGIONAL_LAT_BAND_METADATA, validateLatitudeBounds } from '../../data/educationalDatasets.ts';

test('regional latitude band metadata defines valid [-90, 90] bounds', () => {
  assert.equal(REGIONAL_LAT_BAND_METADATA.length, 5);
  for (const band of REGIONAL_LAT_BAND_METADATA) {
    assert.equal(validateLatitudeBounds(band.latMinDeg, band.latMaxDeg), true);
  }
  assert.equal(validateLatitudeBounds(-95, 10), false);
  assert.equal(validateLatitudeBounds(30, 10), false);
});

import { rebaselineAnomalySeries } from '../climateModels.ts';

test('rebaselineAnomalySeries shifts anomalies so baseline window mean is zero', () => {
  const years = [1951, 1952, 1953, 2000, 2001];
  const vals = [0.1, 0.2, 0.3, 1.0, 1.2];
  const res = rebaselineAnomalySeries(years, vals, 1951, 1953);
  assert.equal(res.baselineMean, 0.2);
  assert.equal(res.sampleCount, 3);
  assert.deepEqual(res.rebaselined, [-0.1, 0, 0.1, 0.8, 1.0]);
});

import { computeRegressionWithDiagnostics } from '../climateModels.ts';

test('computeRegressionWithDiagnostics computes 95% slope CI around linear trend', () => {
  const xs = [1980, 1990, 2000, 2010, 2020];
  const ys = [0.2, 0.45, 0.55, 0.85, 1.0];
  const diag = computeRegressionWithDiagnostics(xs, ys);
  assert.ok(diag.trendPerDecadeCi95Low < diag.trendPerDecade);
  assert.ok(diag.trendPerDecade < diag.trendPerDecadeCi95High);
});

import { computeExponentialMovingAverage } from '../climateModels.ts';

test('computeExponentialMovingAverage smooths step changes within bounds', () => {
  const ema = computeExponentialMovingAverage([0, 0, 10, 10], 3);
  assert.equal(ema.length, 4);
  assert.ok(ema[2] > 0 && ema[2] < 10);
  assert.ok(ema[3] > ema[2] && ema[3] <= 10);
});

import { buildPeriodComparisonSummary } from '../../data/educationalDatasets.ts';

test('buildPeriodComparisonSummary computes period shift across splitYear', () => {
  const summary = buildPeriodComparisonSummary([1950, 1960, 1980, 1990], [0.1, 0.2, 0.6, 0.8], 1975, 'tempAnomalyC');
  assert.equal(summary.periodACount, 2);
  assert.equal(summary.periodBCount, 2);
  assert.equal(summary.meanShift, 0.55);
});

import { DEFAULT_DATASET_CITATIONS } from '../../data/educationalDatasets.ts';

test('DEFAULT_DATASET_CITATIONS provides explicit non-observational citations', () => {
  for (const citation of Object.values(DEFAULT_DATASET_CITATIONS)) {
    assert.equal(citation.sourceType, 'synthetic_educational');
    assert.ok(citation.suggestedCitation.includes('Synthetic'));
  }
});
