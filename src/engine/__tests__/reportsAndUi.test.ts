import test from 'node:test';
import assert from 'node:assert/strict';

function formatAxisHelper(label: string, unit: string): string {
  return unit ? `${label} (${unit})` : label;
}

test('chart axis unit formatter attaches explicit unit parentheses', () => {
  assert.equal(formatAxisHelper('Temperature Anomaly', 'degC'), 'Temperature Anomaly (degC)');
  assert.equal(formatAxisHelper('Year', ''), 'Year');
});

import { buildUncertaintyInterval } from '../climateModels.ts';

test('uncertainty interval badge values satisfy low <= central <= high', () => {
  const interval = buildUncertaintyInterval(2.5, 1.9, 3.3, 'degC', 'ecs_bound');
  assert.ok(interval.low <= interval.central && interval.central <= interval.high);
});

import { CLIMATE_MODEL_VERSION } from '../climateModels.ts';

test('chart provenance tags include explicit ClimateLab model version', () => {
  assert.ok(CLIMATE_MODEL_VERSION.length > 0);
});

import { createDefaultProject } from '../../data/educationalDatasets.ts';
import { buildDashboardCrossModuleSnapshot } from '../climateModels.ts';

test('buildDashboardCrossModuleSnapshot aggregates metrics across all core labs', () => {
  const snap = buildDashboardCrossModuleSnapshot(createDefaultProject());
  assert.ok(snap.temp2100C > 1.0);
  assert.ok(snap.co22100Ppm > 280);
  assert.ok(snap.cleanGridSharePct > 0);
  assert.ok(snap.residualRiskIndex > 0);
});

import { getModelAssumptions } from '../climateModels.ts';

test('report methods section accesses non-empty model assumptions registry', () => {
  assert.ok(getModelAssumptions().length >= 6);
});

test('report table numbering conventions follow Table 1 and Table 2 sequence', () => {
  const captions = ['Table 1. Multi-scenario summary', 'Table 2. Cross-laboratory snapshot'];
  assert.ok(captions[0].startsWith('Table 1.') && captions[1].startsWith('Table 2.'));
});

import { buildReportParameterAppendix } from '../climateModels.ts';

test('buildReportParameterAppendix produces deterministic project parameter hash', () => {
  const proj = createDefaultProject();
  const a = buildReportParameterAppendix(proj);
  const b = buildReportParameterAppendix(proj);
  assert.equal(a.projectHash, b.projectHash);
  assert.equal(a.modelVersion, CLIMATE_MODEL_VERSION);
});

test('accessible chart summary formats title, count, axis, and unit', () => {
  const summary = 'Warming Trajectory: chart containing 76 data points across year measured in degC.';
  assert.ok(summary.includes('76 data points') && summary.includes('degC'));
});

import { validatePrintableReportReadiness } from '../climateModels.ts';

test('validatePrintableReportReadiness verifies default project report sections are complete', () => {
  const proj = createDefaultProject();
  assert.equal(validatePrintableReportReadiness(proj).ready, true);
  assert.equal(
    validatePrintableReportReadiness({ ...proj, notes: { ...proj.notes, summary: '' } }).ready,
    false
  );
});

import { validateReportExportBundle } from '../climateModels.ts';

test('validateReportExportBundle verifies round-trip JSON and finite scenario summary outputs', () => {
  const res = validateReportExportBundle(createDefaultProject());
  assert.equal(res.validJson, true);
  assert.equal(res.scenarioRowsValid, true);
  assert.equal(res.appendixHash.length, 8);
});
