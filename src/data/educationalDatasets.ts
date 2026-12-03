import { ClimateProject, ScenarioParameters } from '../types/climate';

/**
 * DETERMINISTIC SYNTHETIC EDUCATIONAL DATASETS
 * Clearly labeled as synthetic educational data — never presented as official historical observations.
 */

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export interface GlobalTempRecord {
  year: number;
  globalAnomalyC: number;
  arcticAnomalyC: number;
  tropicsAnomalyC: number;
  northernMidLatC: number;
  southernOceanC: number;
  co2Ppm: number;
}

export function generateSyntheticGlobalTemperatureDataset(): GlobalTempRecord[] {
  const rows: GlobalTempRecord[] = [];
  for (let year = 1880; year <= 2025; year++) {
    const t = year - 1880;
    // Smooth synthetic warming curve + multi-decadal oscillation + interannual ENSO-like variability
    const baseWarming =
      -0.28 +
      0.0022 * t +
      0.000058 * Math.pow(Math.max(0, year - 1965), 2) * 0.46 +
      0.08 * Math.sin(t / 11.5);
    const interannual = 0.095 * seededNoise(year * 3.17) + 0.055 * Math.sin(year * 1.45);
    const globalAnomaly = round3(baseWarming + interannual);

    // Polar amplification (~2.3x global trend in Arctic)
    const arcticAnomaly = round3(globalAnomaly * 2.28 + 0.18 * seededNoise(year * 7.11));
    const tropicsAnomaly = round3(globalAnomaly * 0.78 + 0.07 * seededNoise(year * 5.03));
    const northernMidLat = round3(globalAnomaly * 1.32 + 0.11 * seededNoise(year * 2.71));
    const southernOcean = round3(globalAnomaly * 0.64 + 0.06 * seededNoise(year * 4.19));

    const co2Ppm = round1(
      291 +
        0.16 * Math.min(70, t) +
        Math.pow(Math.max(0, year - 1950), 1.48) * 0.205
    );

    rows.push({
      year,
      globalAnomalyC: globalAnomaly,
      arcticAnomalyC: arcticAnomaly,
      tropicsAnomalyC: tropicsAnomaly,
      northernMidLatC: northernMidLat,
      southernOceanC: southernOcean,
      co2Ppm,
    });
  }
  return rows;
}

export interface WeatherStationRecord {
  day: number;
  dateLabel: string;
  tempC: number;
  minTempC: number;
  maxTempC: number;
  humidityPct: number;
  windSpeedMs: number;
  windDirDeg: number;
  pressureHpa: number;
  precipMm: number;
}

export function generateSyntheticWeatherStationDataset(): WeatherStationRecord[] {
  const rows: WeatherStationRecord[] = [];
  for (let day = 1; day <= 30; day++) {
    // Passing mid-latitude synoptic cyclone trough around days 9-12 and 22-25
    const trough1 = -13 * Math.exp(-Math.pow((day - 10.5) / 2.4, 2));
    const trough2 = -10 * Math.exp(-Math.pow((day - 23.5) / 2.2, 2));
    const pressureHpa = round1(1017 + trough1 + trough2 + 1.8 * seededNoise(day * 11.3));

    const tempBase = 17.5 + 3.2 * Math.sin((day / 30) * Math.PI * 2) + 0.35 * (pressureHpa - 1013);
    const tempC = round1(tempBase + 1.4 * seededNoise(day * 4.7));
    const diurnalSpan = pressureHpa < 1009 ? 4.8 : 9.2;
    const minTempC = round1(tempC - diurnalSpan * 0.5);
    const maxTempC = round1(tempC + diurnalSpan * 0.5);

    const humidityPct = Math.round(
      Math.min(96, Math.max(32, 62 + (1014 - pressureHpa) * 2.4 + 6 * seededNoise(day * 8.1)))
    );
    const windSpeedMs = round1(
      Math.max(1.2, 4.2 + Math.max(0, 1015 - pressureHpa) * 0.62 + 1.1 * seededNoise(day * 6.3))
    );
    const windDirDeg = Math.round(((215 + (1014 - pressureHpa) * 9 + 25 * seededNoise(day * 2.9)) % 360 + 360) % 360);
    const precipMm =
      pressureHpa < 1010
        ? round1(Math.max(0, (1011 - pressureHpa) * 2.1 + 2.5 * seededNoise(day * 9.5)))
        : 0;

    rows.push({
      day,
      dateLabel: `Day ${String(day).padStart(2, '0')}`,
      tempC,
      minTempC,
      maxTempC,
      humidityPct,
      windSpeedMs,
      windDirDeg,
      pressureHpa,
      precipMm,
    });
  }
  return rows;
}

export interface HistoricalClimateRecord {
  year: number;
  tempAnomalyC: number;
  co2Ppm: number;
  ch4Ppb: number;
  seaLevelMm: number;
  solarIrradianceWm2: number;
}

export function generateSyntheticHistoricalDataset(): HistoricalClimateRecord[] {
  const rows: HistoricalClimateRecord[] = [];
  for (let year = 1850; year <= 2025; year++) {
    const t = year - 1850;
    const co2Ppm = round1(
      285 + 0.14 * Math.min(100, t) + Math.pow(Math.max(0, year - 1950), 1.49) * 0.205
    );
    const ch4Ppb = Math.round(
      790 + 3.8 * Math.min(100, t) + Math.pow(Math.max(0, year - 1950), 1.25) * 3.4
    );
    const solar = round2(1361.0 + 0.55 * Math.sin((2 * Math.PI * (year - 1850)) / 11.0));
    const temp = round3(
      -0.32 +
        0.0018 * t +
        Math.pow(Math.max(0, year - 1968), 1.85) * 0.00062 +
        0.105 * seededNoise(year * 13.7)
    );
    const seaLevelMm = round1(
      -185 + 1.15 * t + Math.pow(Math.max(0, year - 1990), 1.52) * 0.34
    );

    rows.push({
      year,
      tempAnomalyC: temp,
      co2Ppm,
      ch4Ppb,
      seaLevelMm,
      solarIrradianceWm2: solar,
    });
  }
  return rows;
}

export const DEFAULT_SCENARIOS: ScenarioParameters[] = [
  {
    id: 'scn-net-zero',
    name: 'Accelerated Clean Transition',
    description: 'Rapid grid decarbonization (88% renewables by 2050), net reforestation, and strong methane abatement.',
    createdAt: '2026-01-15T09:00:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 37.5,
    emissionsGrowthRatePct: -1.4,
    renewableAdoptionRatePct: 88,
    deforestationRateMhaYr: -4.5,
    populationBillions2050: 9.1,
    ecsCelsius: 3.0,
    methaneReductionPct: 45,
    albedoShift: 0.0,
  },
  {
    id: 'scn-current-policy',
    name: 'Current Policy Trajectory',
    description: 'Moderate renewable deployment (58% by 2050) with slowing deforestation and partial methane controls.',
    createdAt: '2026-01-15T09:05:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 37.5,
    emissionsGrowthRatePct: 0.4,
    renewableAdoptionRatePct: 58,
    deforestationRateMhaYr: 3.2,
    populationBillions2050: 9.7,
    ecsCelsius: 3.0,
    methaneReductionPct: 12,
    albedoShift: -0.0005,
  },
  {
    id: 'scn-high-emissions',
    name: 'High-Fossil Stress Case',
    description: 'Continued fossil energy expansion, limited renewables, elevated deforestation, and ice-albedo feedback.',
    createdAt: '2026-01-15T09:10:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 37.5,
    emissionsGrowthRatePct: 1.7,
    renewableAdoptionRatePct: 35,
    deforestationRateMhaYr: 8.5,
    populationBillions2050: 10.4,
    ecsCelsius: 3.5,
    methaneReductionPct: -15,
    albedoShift: -0.0022,
  },
];

export function createDefaultProject(id = 'proj-global-baseline', name = 'Global Climate Baseline Study'): ClimateProject {
  const now = new Date().toISOString();
  return {
    id,
    name,
    description: 'Reference multi-module climate science workbench comparing clean transition, current policy, and high-fossil pathways.',
    createdAt: now,
    updatedAt: now,
    version: '1.0',
    activeScenarioId: 'scn-current-policy',
    scenarios: DEFAULT_SCENARIOS.map((s) => ({ ...s })),
    greenhouse: {
      co2Ppm: 560,
      ch4Ppb: 1950,
      n2oPpb: 345,
      aerosolForcingWm2: -0.4,
      albedoDelta: -0.001,
      ecsCelsius: 3.0,
      horizonYears: 75,
    },
    carbon: {
      electricityKwhPerMonth: 620,
      gridIntensityKgPerKwh: 0.42,
      naturalGasThermsPerMonth: 45,
      carKmPerYear: 14500,
      vehicleType: 'gasoline',
      publicTransitKmPerYear: 2200,
      shortFlightsPerYear: 2,
      longFlightsPerYear: 1,
      dietType: 'moderate',
      industrialSteelTons: 0,
      industrialCementTons: 0,
      industrialElectricityMwh: 0,
      solarOffsetPct: 25,
      heatPumpConversion: false,
    },
    ocean: {
      warming2100C: 2.6,
      ecsCelsius: 3.0,
      greenlandSensitivity: 1.1,
      antarcticInstability: 1.2,
      glacierMeltFactor: 1.0,
      stormSurgeMeters: 1.2,
      coastalElevationMeters: 2.0,
    },
    precipitation: {
      region: 'mediterranean',
      warmingC: 2.4,
      baselineAnnualMm: 620,
      droughtIntensityFactor: 1.2,
      evaporationSensitivity: 1.1,
    },
    deforestation: {
      biome: 'tropical',
      initialForestAreaMha: 550,
      annualClearingMha: 4.2,
      annualReforestationMha: 1.8,
      horizonYears: 50,
      soilCarbonRetentionPct: 55,
    },
    renewables: {
      annualDemandTwh: 4200,
      demandGrowthPctYr: 1.4,
      solarCapacityGw: 1450,
      windCapacityGw: 720,
      solarCapacityFactorPct: 21,
      windCapacityFactorPct: 36,
      batteryStorageGwh: 320,
      fossilGridIntensityKgKwh: 0.58,
      horizonYears: 25,
    },
    biodiversity: {
      warmingC: 2.3,
      habitatLossPct: 22,
      conservationProtectionPct: 30,
      oceanPhDrop: 0.24,
    },
    risk: {
      warmingC: 2.4,
      seaLevelRiseM: 0.68,
      precipitationShiftPct: -12,
      urbanDensityIndex: 0.65,
      adaptationInvestmentPct: 35,
      regionName: 'Mediterranean Coastal Basin',
    },
    notes: {
      title: 'Comparative Radiative Forcing & Decarbonization Study',
      author: 'ClimateLab Researcher',
      institution: 'Environmental Systems Research Group',
      summary:
        'Evaluates coupled two-box temperature response, Bern carbon-cycle decay, sea-level rise, and regional hydrology under three emissions scenarios using synthetic educational baselines.',
      methodologyNotes:
        'All models use simplified physical parameterizations documented in the studio. Results represent educational sensitivity simulations rather than operational climate forecasts.',
    },
  };
}

export function parseCsvText(csvText: string): {
  headers: string[];
  rows: Record<string, string | number>[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row.');
  }

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows: Record<string, string | number>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length !== headers.length) continue;
    const record: Record<string, string | number> = {};
    headers.forEach((h, idx) => {
      const raw = cols[idx];
      const num = Number(raw);
      record[h] = raw !== '' && !Number.isNaN(num) ? num : raw;
    });
    rows.push(record);
  }

  if (rows.length === 0) {
    throw new Error('No valid data rows matched the CSV column structure.');
  }

  return { headers, rows };
}

export function rowsToCsv(headers: string[], rows: Record<string, string | number | null | undefined>[]): string {
  const headerLine = headers.join(',');
  const bodyLines = rows.map((row) =>
    headers
      .map((h) => {
        const val = row[h] ?? '';
        const str = String(val);
        return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
      })
      .join(',')
  );
  return [headerLine, ...bodyLines].join('\n');
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export interface DatasetColumnMapping {
  timeColumn: string;
  numericColumns: string[];
  categoricalColumns: string[];
  rowCount: number;
}

export function inferDatasetColumnMapping(
  headers: string[],
  rows: Record<string, string | number>[]
): DatasetColumnMapping {
  const sample = rows[0] || {};
  const timeColumn =
    headers.find((h) => ['year', 'date', 'day', 'time'].includes(h.toLowerCase())) ||
    headers[0] ||
    'year';
  const numericColumns = headers.filter(
    (h) => h !== timeColumn && typeof sample[h] === 'number' && Number.isFinite(sample[h] as number)
  );
  const categoricalColumns = headers.filter(
    (h) => h !== timeColumn && !numericColumns.includes(h)
  );
  return { timeColumn, numericColumns, categoricalColumns, rowCount: rows.length };
}

export interface CsvRowDiagnostic {
  lineNumber: number;
  reason: string;
}

export interface CsvParseDiagnosticsResult {
  headers: string[];
  rows: Record<string, string | number>[];
  skippedRows: CsvRowDiagnostic[];
  totalLinesRead: number;
}

export function parseCsvWithDiagnostics(csvText: string): CsvParseDiagnosticsResult {
  const rawLines = csvText.split(/\r?\n/);
  const active: Array<{ lineNumber: number; text: string }> = [];
  rawLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (trimmed.length > 0 && !trimmed.startsWith('#')) {
      active.push({ lineNumber: idx + 1, text: trimmed });
    }
  });
  if (active.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row.');
  }
  const headers = active[0].text.split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows: Record<string, string | number>[] = [];
  const skippedRows: CsvRowDiagnostic[] = [];

  for (let i = 1; i < active.length; i++) {
    const { lineNumber, text } = active[i];
    const cols = text.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length !== headers.length) {
      skippedRows.push({
        lineNumber,
        reason: `Expected ${headers.length} columns, got ${cols.length}`,
      });
      continue;
    }
    const record: Record<string, string | number> = {};
    headers.forEach((h, idx) => {
      const raw = cols[idx];
      const num = Number(raw);
      record[h] = raw !== '' && Number.isFinite(num) ? num : raw;
    });
    rows.push(record);
  }
  if (rows.length === 0) {
    throw new Error('No valid data rows matched the CSV column structure.');
  }
  return { headers, rows, skippedRows, totalLinesRead: active.length - 1 };
}

export interface RegionalBandMetadata {
  key: string;
  label: string;
  latMinDeg: number;
  latMaxDeg: number;
  amplificationFactor: number;
}

export const REGIONAL_LAT_BAND_METADATA: RegionalBandMetadata[] = [
  { key: 'globalAnomalyC', label: 'Global Mean', latMinDeg: -90, latMaxDeg: 90, amplificationFactor: 1.0 },
  { key: 'arcticAnomalyC', label: 'Arctic Polar Band', latMinDeg: 66, latMaxDeg: 90, amplificationFactor: 2.28 },
  { key: 'northernMidLatC', label: 'Northern Mid-Latitudes', latMinDeg: 30, latMaxDeg: 66, amplificationFactor: 1.32 },
  { key: 'tropicsAnomalyC', label: 'Equatorial Tropics', latMinDeg: -30, latMaxDeg: 30, amplificationFactor: 0.78 },
  { key: 'southernOceanC', label: 'Southern Ocean', latMinDeg: -60, latMaxDeg: -30, amplificationFactor: 0.64 },
];

export function validateLatitudeBounds(latMinDeg: number, latMaxDeg: number): boolean {
  return (
    Number.isFinite(latMinDeg) &&
    Number.isFinite(latMaxDeg) &&
    latMinDeg >= -90 &&
    latMaxDeg <= 90 &&
    latMinDeg < latMaxDeg
  );
}

export interface PeriodComparisonSummaryRow {
  variable: string;
  splitYear: number;
  periodACount: number;
  periodAMean: number;
  periodBCount: number;
  periodBMean: number;
  meanShift: number;
}

export function buildPeriodComparisonSummary(
  xs: number[],
  ys: number[],
  splitYear: number,
  variable: string
): PeriodComparisonSummaryRow {
  const a = ys.filter((_, i) => xs[i] < splitYear);
  const b = ys.filter((_, i) => xs[i] >= splitYear);
  const meanA = a.length > 0 ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const meanB = b.length > 0 ? b.reduce((s, v) => s + v, 0) / b.length : 0;
  return {
    variable,
    splitYear,
    periodACount: a.length,
    periodAMean: round3(meanA),
    periodBCount: b.length,
    periodBMean: round3(meanB),
    meanShift: round3(meanB - meanA),
  };
}

export interface DatasetCitationMetadata {
  datasetId: string;
  title: string;
  sourceType: 'synthetic_educational' | 'user_imported';
  suggestedCitation: string;
  licenseOrScope: string;
}

export const DEFAULT_DATASET_CITATIONS: Record<string, DatasetCitationMetadata> = {
  global_temperature_synthetic: {
    datasetId: 'global_temperature_synthetic',
    title: 'ClimateLab Synthetic Global & Latitudinal Temperature Baseline (1880-2025)',
    sourceType: 'synthetic_educational',
    suggestedCitation: 'ClimateLab Studio (2026). Synthetic Educational Global Temperature Dataset (v1.1.0-edu).',
    licenseOrScope: 'Educational synthetic benchmark; not for observational attribution.',
  },
  historical_climate_proxy_synthetic: {
    datasetId: 'historical_climate_proxy_synthetic',
    title: 'ClimateLab Synthetic Historical Multi-Variable Proxy Series (1850-2025)',
    sourceType: 'synthetic_educational',
    suggestedCitation: 'ClimateLab Studio (2026). Synthetic Educational Historical Proxy Dataset (v1.1.0-edu).',
    licenseOrScope: 'Educational synthetic benchmark; not for observational attribution.',
  },
};

export const CURRENT_PROJECT_SCHEMA_VERSION = '1.1.0';

export function migrateProjectSchema(raw: Partial<ClimateProject>): ClimateProject {
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `proj-${Date.now()}`;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Migrated Climate Project';
  const fallback = createDefaultProject(id, name);
  return {
    ...fallback,
    ...raw,
    id,
    name,
    version: CURRENT_PROJECT_SCHEMA_VERSION,
    scenarios: Array.isArray(raw.scenarios) && raw.scenarios.length > 0 ? raw.scenarios : fallback.scenarios,
    greenhouse: { ...fallback.greenhouse, ...(raw.greenhouse || {}) },
    carbon: { ...fallback.carbon, ...(raw.carbon || {}) },
    ocean: { ...fallback.ocean, ...(raw.ocean || {}) },
    precipitation: { ...fallback.precipitation, ...(raw.precipitation || {}) },
    deforestation: { ...fallback.deforestation, ...(raw.deforestation || {}) },
    renewables: { ...fallback.renewables, ...(raw.renewables || {}) },
    biodiversity: { ...fallback.biodiversity, ...(raw.biodiversity || {}) },
    risk: { ...fallback.risk, ...(raw.risk || {}) },
    notes: { ...fallback.notes, ...(raw.notes || {}) },
  };
}

export function buildDatasetImportPreview(csvText: string, maxRows = 5): {
  headers: string[];
  mapping: DatasetColumnMapping;
  previewRows: Record<string, string | number>[];
  skippedRowCount: number;
  totalRows: number;
} {
  const parsed = parseCsvWithDiagnostics(csvText);
  const mapping = inferDatasetColumnMapping(parsed.headers, parsed.rows);
  return {
    headers: parsed.headers,
    mapping,
    previewRows: parsed.rows.slice(0, Math.max(1, maxRows)),
    skippedRowCount: parsed.skippedRows.length,
    totalRows: parsed.rows.length,
  };
}

export function buildDatasetValidationReport(datasetName: string, csvText: string): {
  datasetName: string;
  validRowCount: number;
  skippedRowCount: number;
  skippedRows: CsvRowDiagnostic[];
  headers: string[];
} {
  const parsed = parseCsvWithDiagnostics(csvText);
  return {
    datasetName,
    validRowCount: parsed.rows.length,
    skippedRowCount: parsed.skippedRows.length,
    skippedRows: parsed.skippedRows,
    headers: parsed.headers,
  };
}
