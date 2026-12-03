export type ModuleId =
  | 'dashboard'
  | 'temperature'
  | 'greenhouse'
  | 'carbon'
  | 'ocean'
  | 'precipitation'
  | 'weather'
  | 'deforestation'
  | 'renewables'
  | 'scenarios'
  | 'biodiversity'
  | 'analytics'
  | 'historical'
  | 'risk'
  | 'reports';

export interface ScenarioParameters {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  startYear: number;
  durationYears: number; // e.g., 75 (2025-2100)
  baselineEmissionsGtCO2: number; // current global GtCO2/yr (~37-40)
  emissionsGrowthRatePct: number; // %/yr before policy decay
  renewableAdoptionRatePct: number; // % of grid by 2050
  deforestationRateMhaYr: number; // positive = deforestation, negative = net reforestation
  populationBillions2050: number; // e.g., 8.5 - 10.5
  ecsCelsius: number; // Equilibrium Climate Sensitivity (1.5 - 5.0 C)
  methaneReductionPct: number; // % reduction by 2050 (-20 to +60)
  albedoShift: number; // surface albedo delta (-0.01 to +0.01)
}

export interface CarbonCalculatorState {
  electricityKwhPerMonth: number;
  gridIntensityKgPerKwh: number;
  naturalGasThermsPerMonth: number;
  carKmPerYear: number;
  vehicleType: 'gasoline' | 'hybrid' | 'ev';
  publicTransitKmPerYear: number;
  shortFlightsPerYear: number;
  longFlightsPerYear: number;
  dietType: 'high_meat' | 'moderate' | 'vegetarian' | 'vegan';
  industrialSteelTons: number;
  industrialCementTons: number;
  industrialElectricityMwh: number;
  solarOffsetPct: number;
  heatPumpConversion: boolean;
}

export interface GreenhouseParams {
  co2Ppm: number;
  ch4Ppb: number;
  n2oPpb: number;
  aerosolForcingWm2: number;
  albedoDelta: number;
  ecsCelsius: number;
  horizonYears: number;
}

export interface OceanParams {
  warming2100C: number;
  ecsCelsius: number;
  greenlandSensitivity: number; // 0.5 - 2.0 multiplier
  antarcticInstability: number; // 0.5 - 2.5 multiplier
  glacierMeltFactor: number; // 0.5 - 1.5
  stormSurgeMeters: number;
  coastalElevationMeters: number;
}

export interface PrecipitationParams {
  region: 'temperate' | 'mediterranean' | 'monsoon' | 'arid' | 'tropical' | 'boreal';
  warmingC: number;
  baselineAnnualMm: number;
  droughtIntensityFactor: number; // 0.5 - 2.0
  evaporationSensitivity: number; // 0.8 - 1.5
}

export interface DeforestationParams {
  biome: 'tropical' | 'temperate' | 'boreal';
  initialForestAreaMha: number;
  annualClearingMha: number;
  annualReforestationMha: number;
  horizonYears: number;
  soilCarbonRetentionPct: number;
}

export interface RenewableParams {
  annualDemandTwh: number;
  demandGrowthPctYr: number;
  solarCapacityGw: number;
  windCapacityGw: number;
  solarCapacityFactorPct: number;
  windCapacityFactorPct: number;
  batteryStorageGwh: number;
  fossilGridIntensityKgKwh: number;
  horizonYears: number;
}

export interface BiodiversityParams {
  warmingC: number;
  habitatLossPct: number;
  conservationProtectionPct: number;
  oceanPhDrop: number;
}

export interface RiskAssessmentParams {
  warmingC: number;
  seaLevelRiseM: number;
  precipitationShiftPct: number;
  urbanDensityIndex: number; // 0.2 - 1.0
  adaptationInvestmentPct: number; // 0 - 100
  regionName: string;
}

export interface ProjectNotes {
  title: string;
  author: string;
  institution: string;
  summary: string;
  methodologyNotes: string;
}

export interface ClimateProject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  version: string;
  activeScenarioId: string;
  scenarios: ScenarioParameters[];
  greenhouse: GreenhouseParams;
  carbon: CarbonCalculatorState;
  ocean: OceanParams;
  precipitation: PrecipitationParams;
  deforestation: DeforestationParams;
  renewables: RenewableParams;
  biodiversity: BiodiversityParams;
  risk: RiskAssessmentParams;
  notes: ProjectNotes;
}

export interface DatasetMetadata {
  name: string;
  filename: string;
  title: string;
  sourceLabel: string; // Always clearly labeled EDUCATIONAL SYNTHETIC DATASET or USER IMPORTED
  isSynthetic: boolean;
  units: string;
  rowCount: number;
  columns: string[];
}

export interface BackupEntry {
  filename: string;
  projectId: string;
  timestamp: string;
  sizeBytes: number;
}

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  standardError: number;
  trendPerDecade: number;
}

export interface SummaryStatistics {
  count: number;
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
  p10: number;
  p90: number;
}

export type ModelReviewStatus = 'educational-draft' | 'peer-checked' | 'validated';

export type ScientificDiagnosticSeverity = 'info' | 'warning' | 'error';

export interface ScientificDiagnostic {
  code: string;
  severity: ScientificDiagnosticSeverity;
  field?: string;
  message: string;
  value?: number;
  expectedRange?: [number, number];
}

export interface ModelVariableSpec {
  name: string;
  symbol: string;
  unit: string;
  min?: number;
  max?: number;
  description: string;
}

export interface ModelGovernanceMetadata {
  id: string;
  title: string;
  version: string;
  reviewStatus: ModelReviewStatus;
  equationSummary: string;
  inputs: ModelVariableSpec[];
  outputs: ModelVariableSpec[];
  assumptions: string[];
  limitations: string[];
  references: string[];
  checklistPassed: {
    equationsDocumented: boolean;
    unitsExplicit: boolean;
    boundsDefined: boolean;
    syntheticDataSeparated: boolean;
  };
}

export interface ModelGovernanceAuditResult {
  passed: boolean;
  modelCount: number;
  issues: string[];
}

export type PhysicalDimension =
  | 'concentration'
  | 'radiative_flux'
  | 'temperature'
  | 'temperature_anomaly'
  | 'energy'
  | 'mass'
  | 'mass_flux'
  | 'length'
  | 'percentage'
  | 'time'
  | 'dimensionless';

export interface UnitDefinition {
  symbol: string;
  label: string;
  dimension: PhysicalDimension;
  siUnit: string;
  scaleToSi: number;
  offsetToSi: number;
  notes?: string;
}

export interface QuantityWithUnit {
  value: number;
  unit: string;
  dimension: PhysicalDimension;
}

export interface ParameterBoundSpec {
  field: string;
  unit: string;
  hardMin: number;
  hardMax: number;
  calibratedMin?: number;
  calibratedMax?: number;
}

export interface InputValidationResult {
  valid: boolean;
  diagnostics: ScientificDiagnostic[];
  errors: ScientificDiagnostic[];
  warnings: ScientificDiagnostic[];
}

export interface ReferenceModelFixture<TInput = Record<string, unknown>, TExpected = Record<string, number>> {
  id: string;
  modelId: string;
  description: string;
  input: TInput;
  expected: TExpected;
  tolerance: number;
  units: Record<string, string>;
}

export interface FixtureVerificationResult {
  passed: boolean;
  total: number;
  failures: string[];
}

export interface ToleranceSpec {
  absTol: number;
  relTol: number;
  justification: string;
}

export interface PrecisionPolicyEntry {
  modelId: string;
  integrationMethod: string;
  displayDecimals: number;
  tolerance: ToleranceSpec;
}

export interface ToleranceComparisonResult {
  passed: boolean;
  absError: number;
  relError: number;
  allowedError: number;
}

export type ModelAssumptionCategory =
  | 'physics'
  | 'boundary_condition'
  | 'calibration'
  | 'scope';

export interface ModelAssumptionEntry {
  id: string;
  modelId: string;
  category: ModelAssumptionCategory;
  statement: string;
  impactOnOutputs: string;
  editableByParameter?: string;
}

export type DatasetOriginKind = 'synthetic_educational' | 'user_imported';

export interface DatasetProvenanceRecord {
  datasetId: string;
  origin: DatasetOriginKind;
  generatorModelVersion: string;
  disclaimer: string;
  baselinePeriod: string;
  unitsByColumn: Record<string, string>;
  isAuthoritativeObservation: boolean;
}

export type UncertaintyLikelihoodScale =
  | 'virtually_certain'
  | 'very_likely'
  | 'likely'
  | 'about_as_likely_as_not'
  | 'unlikely'
  | 'very_unlikely';

export interface UncertaintyTermDefinition {
  term: UncertaintyLikelihoodScale;
  label: string;
  probabilityRangePct: [number, number];
  guidance: string;
}

export interface UncertaintyInterval {
  central: number;
  low: number;
  high: number;
  unit: string;
  method: string;
}

export interface CalculationEnvironmentFingerprint {
  modelId: string;
  modelVersion: string;
  inputHash: string;
  constantsHash: string;
}

export interface ReproducibleRunEnvelope<TInput, TOutput> {
  environment: CalculationEnvironmentFingerprint;
  input: TInput;
  output: TOutput;
}

export type ScientificLayerName =
  | 'engine_ts'
  | 'engine_python'
  | 'synthetic_data'
  | 'ui_presentation'
  | 'local_storage';

export interface ModelBoundarySpec {
  modelId: string;
  layer: ScientificLayerName;
  inScope: string[];
  outOfScope: string[];
  coupledDependencies: string[];
}
