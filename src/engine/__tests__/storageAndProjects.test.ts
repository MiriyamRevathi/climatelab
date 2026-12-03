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

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { atomicWriteJsonFile } from '../../services/storageHelpers.ts';

test('atomicWriteJsonFile preserves existing file and cleans .tmp on serialization error', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'climatelab-atomic-'));
  try {
    const target = path.join(tmpDir, 'proj.json');
    atomicWriteJsonFile(target, { id: 'p1', name: 'Original' });
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    assert.throws(() => atomicWriteJsonFile(target, circular));
    assert.equal(fs.existsSync(`${target}.tmp`), false);
    assert.deepEqual(JSON.parse(fs.readFileSync(target, 'utf-8')), { id: 'p1', name: 'Original' });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

import { pruneBackupSnapshots } from '../../services/storageHelpers.ts';

test('pruneBackupSnapshots enforces backup retention cap cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'climatelab-bak-'));
  try {
    for (let i = 1; i <= 5; i++) {
      fs.writeFileSync(path.join(tmpDir, `proj__2026-01-0${i}.bak.json`), '{}', 'utf-8');
    }
    const removed = pruneBackupSnapshots(tmpDir, 3);
    assert.equal(removed, 2);
    assert.equal(fs.readdirSync(tmpDir).length, 3);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

import { createDefaultProject } from '../../data/educationalDatasets.ts';
import { computeProjectChangedSections } from '../../services/projectApi.ts';

test('computeProjectChangedSections detects modified modules accurately', () => {
  const a = createDefaultProject('p-diff', 'Diff Study');
  const b = { ...a, greenhouse: { ...a.greenhouse, co2Ppm: 620 } };
  assert.deepEqual(computeProjectChangedSections(a, b), ['greenhouse']);
});

import { buildDatasetImportPreview } from '../../data/educationalDatasets.ts';

test('buildDatasetImportPreview summarizes column mapping and preview rows', () => {
  const csv = 'year,temp\n2020,1.1\n2021,1.2\n2022,1.3\n';
  const preview = buildDatasetImportPreview(csv, 2);
  assert.equal(preview.mapping.timeColumn, 'year');
  assert.equal(preview.previewRows.length, 2);
  assert.equal(preview.totalRows, 3);
});

import { buildDatasetValidationReport } from '../../data/educationalDatasets.ts';

test('buildDatasetValidationReport captures valid vs skipped row counts', () => {
  const report = buildDatasetValidationReport('demo', 'year,val\n2020,1.0\nbadline\n');
  assert.equal(report.validRowCount, 1);
  assert.equal(report.skippedRowCount, 1);
});

import { filterDatasetsByQuery } from '../../services/projectApi.ts';
import type { DatasetMetadata } from '../../types/climate.ts';

test('filterDatasetsByQuery matches title, sourceLabel, and column names', () => {
  const items: DatasetMetadata[] = [
    {
      name: 'global_temperature_synthetic',
      filename: 'global_temperature_synthetic.csv',
      title: 'Global Temperature Synthetic',
      sourceLabel: 'Synthetic Educational Dataset',
      isSynthetic: true,
      units: 'degC',
      rowCount: 146,
      columns: ['year', 'globalAnomalyC'],
    },
  ];
  assert.equal(filterDatasetsByQuery(items, 'globalAnomalyC').length, 1);
  assert.equal(filterDatasetsByQuery(items, 'nonexistent').length, 0);
});

import { validateAndMigrateProjectJson } from '../../services/projectApi.ts';

test('validateAndMigrateProjectJson rejects malformed JSON and migrates valid payloads', () => {
  assert.equal(validateAndMigrateProjectJson('{bad json').valid, false);
  const ok = validateAndMigrateProjectJson(JSON.stringify({ id: 'pkg-1', name: 'Package Study' }));
  assert.equal(ok.valid, true);
  assert.equal(ok.project?.id, 'pkg-1');
});

import { auditLocalProjectsDirectory } from '../../services/storageHelpers.ts';

test('auditLocalProjectsDirectory separates healthy and malformed JSON files', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'climatelab-audit-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'good.json'), JSON.stringify({ id: 'g1', name: 'Good' }), 'utf-8');
    fs.writeFileSync(path.join(tmpDir, 'broken.json'), '{not valid json', 'utf-8');
    const audit = auditLocalProjectsDirectory(tmpDir);
    assert.deepEqual(audit.healthyFiles, ['good.json']);
    assert.deepEqual(audit.corruptedFiles, ['broken.json']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('offline file persistence: atomic write, backup creation, and corruption restore round-trip', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'climatelab-offline-'));
  try {
    const projFile = path.join(tmpRoot, 'proj-1.json');
    const bakDir = path.join(tmpRoot, 'backups');
    fs.mkdirSync(bakDir, { recursive: true });
    const initial = createDefaultProject('proj-1', 'Offline Study');
    atomicWriteJsonFile(projFile, initial);
    const bakFile = path.join(bakDir, 'proj-1__2026-01-01.bak.json');
    fs.copyFileSync(projFile, bakFile);

    // Simulate corruption of primary project file
    fs.writeFileSync(projFile, '{corrupted', 'utf-8');
    assert.equal(auditLocalProjectsDirectory(tmpRoot).corruptedFiles.length, 1);

    // Restore from backup snapshot atomically
    const restoredRaw = fs.readFileSync(bakFile, 'utf-8');
    const check = validateAndMigrateProjectJson(restoredRaw);
    assert.equal(check.valid, true);
    atomicWriteJsonFile(projFile, check.project);
    assert.deepEqual(auditLocalProjectsDirectory(tmpRoot).corruptedFiles, []);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
