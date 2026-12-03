import {
  BiodiversityParams,
  CalculationEnvironmentFingerprint,
  CarbonCalculatorState,
  ClimateProject,
  DatasetProvenanceRecord,
  DeforestationParams,
  FixtureVerificationResult,
  GreenhouseParams,
  InputValidationResult,
  LinearRegressionResult,
  ModelAssumptionEntry,
  ModelBoundarySpec,
  ModelGovernanceAuditResult,
  ModelGovernanceMetadata,
  OceanParams,
  ParameterBoundSpec,
  PhysicalDimension,
  PrecisionPolicyEntry,
  PrecipitationParams,
  QuantityWithUnit,
  ReferenceModelFixture,
  RenewableParams,
  ReproducibleRunEnvelope,
  RiskAssessmentParams,
  ScenarioParameters,
  ScientificDiagnostic,
  SummaryStatistics,
  ToleranceComparisonResult,
  ToleranceSpec,
  UncertaintyInterval,
  UncertaintyLikelihoodScale,
  UncertaintyTermDefinition,
  UnitDefinition,
} from '../types/climate';

/**
 * SCIENTIFIC SIMULATION ENGINE — CLIMATELAB
 * All equations are educational simplified physical/empirical models with explicit units.
 * These are NOT authoritative IPCC/GCM climate forecasts.
 */

export const CLIMATE_MODEL_VERSION = '1.1.0-edu';

export const MODEL_GOVERNANCE_REGISTRY: Record<string, ModelGovernanceMetadata> = {
  radiative_forcing: {
    id: 'radiative_forcing',
    title: 'Myhre/IPCC AR5 Radiative Forcing Model',
    version: CLIMATE_MODEL_VERSION,
    reviewStatus: 'peer-checked',
    equationSummary:
      'RF_CO2 = 5.35 * ln(CO2 / 280); RF_CH4 and RF_N2O use sqrt differences minus Myhre overlap f(M,N); RF_albedo = -(S0/4) * delta_alpha',
    inputs: [
      { name: 'co2Ppm', symbol: 'C', unit: 'ppm', min: 150, max: 2000, description: 'Atmospheric CO2 mole fraction' },
      { name: 'ch4Ppb', symbol: 'M', unit: 'ppb', min: 300, max: 5000, description: 'Atmospheric CH4 mole fraction' },
      { name: 'n2oPpb', symbol: 'N', unit: 'ppb', min: 180, max: 1000, description: 'Atmospheric N2O mole fraction' },
      { name: 'aerosolWm2', symbol: 'F_aer', unit: 'W m^-2', min: -3.0, max: 1.0, description: 'Net aerosol radiative forcing' },
      { name: 'albedoDelta', symbol: 'Delta_alpha', unit: 'dimensionless', min: -0.05, max: 0.05, description: 'Planetary albedo perturbation' },
      { name: 'ecsCelsius', symbol: 'ECS', unit: 'degC', min: 1.0, max: 6.0, description: 'Equilibrium climate sensitivity per 2xCO2' },
    ],
    outputs: [
      { name: 'totalWm2', symbol: 'F_tot', unit: 'W m^-2', description: 'Total effective radiative forcing' },
      { name: 'equilibriumWarmingC', symbol: 'Delta_T_eq', unit: 'degC', description: 'Implied equilibrium surface warming' },
    ],
    assumptions: [
      'Well-mixed greenhouse gas forcing relative to pre-industrial baseline (280 ppm CO2, 722 ppb CH4, 270 ppb N2O).',
      'Linear feedback parameter lambda = F_2x / ECS with F_2x = 3.7 W m^-2.',
    ],
    limitations: [
      'Does not resolve stratospheric adjustments, tropospheric ozone chemistry, or regional forcing heterogeneity.',
      'Educational simplified parameterization; not an authoritative IPCC AR6 ERF dataset.',
    ],
    references: ['Myhre et al. (1998), Geophys. Res. Lett. 25, 2715-2718'],
    checklistPassed: {
      equationsDocumented: true,
      unitsExplicit: true,
      boundsDefined: true,
      syntheticDataSeparated: true,
    },
  },
  two_box_ebm: {
    id: 'two_box_ebm',
    title: 'Two-Box Ocean-Atmosphere Energy Balance Model',
    version: CLIMATE_MODEL_VERSION,
    reviewStatus: 'peer-checked',
    equationSummary:
      'C_m * dT_s/dt = F(t) - lambda*T_s - gamma*(T_s - T_d); C_d * dT_d/dt = gamma*(T_s - T_d)',
    inputs: [
      { name: 'ecsCelsius', symbol: 'ECS', unit: 'degC', min: 1.0, max: 6.0, description: 'Equilibrium climate sensitivity' },
      { name: 'horizonYears', symbol: 'H', unit: 'yr', min: 10, max: 200, description: 'Simulation horizon from 2025' },
    ],
    outputs: [
      { name: 'surfaceTempC', symbol: 'T_s', unit: 'degC', description: 'Global mean surface temperature anomaly' },
      { name: 'deepOceanTempC', symbol: 'T_d', unit: 'degC', description: 'Deep ocean layer temperature anomaly' },
      { name: 'oceanHeatZJ', symbol: 'OHC', unit: 'ZJ', description: 'Total ocean heat content anomaly' },
    ],
    assumptions: [
      'Fixed mixed-layer heat capacity (8.2 W yr m^-2 K^-1), deep-ocean heat capacity (105 W yr m^-2 K^-1), and exchange coefficient (0.67 W m^-2 K^-1).',
      'RK2 midpoint integration at dt = 0.25 yr.',
    ],
    limitations: [
      'Zero-dimensional global energy balance; omits internal variability (ENSO/AMO) and state-dependent feedbacks.',
    ],
    references: ['Held et al. (2010), J. Climate 23', 'Geoffroy et al. (2013), J. Climate 26'],
    checklistPassed: {
      equationsDocumented: true,
      unitsExplicit: true,
      boundsDefined: true,
      syntheticDataSeparated: true,
    },
  },
  integrated_scenario: {
    id: 'integrated_scenario',
    title: 'Coupled Carbon-Cycle & Energy-Balance Scenario Model',
    version: CLIMATE_MODEL_VERSION,
    reviewStatus: 'educational-draft',
    equationSummary: 'Four-pool airborne/ocean/biosphere carbon budget coupled to two-box EBM and emissions policy decay',
    inputs: [
      { name: 'baselineEmissionsGtCO2', symbol: 'E_0', unit: 'GtCO2 yr^-1', min: 0, max: 120, description: 'Initial annual CO2 emissions' },
      { name: 'renewableAdoptionRatePct', symbol: 'R_2050', unit: '%', min: 0, max: 100, description: '2050 clean grid share target' },
      { name: 'ecsCelsius', symbol: 'ECS', unit: 'degC', min: 1.0, max: 6.0, description: 'Equilibrium climate sensitivity' },
    ],
    outputs: [
      { name: 'co2Ppm', symbol: 'C', unit: 'ppm', description: 'Atmospheric CO2 concentration' },
      { name: 'tempAnomalyC', symbol: 'T_s', unit: 'degC', description: 'Global surface warming anomaly' },
      { name: 'seaLevelRiseM', symbol: 'SLR', unit: 'm', description: 'Cumulative sea-level rise relative to 2025 baseline' },
    ],
    assumptions: [
      'Linearized carbon sink decay timescales and stylized policy ramp toward 2050 renewable target.',
    ],
    limitations: [
      'Educational scenario explorer; excludes permafrost carbon feedbacks and full Earth System Model spatial coupling.',
    ],
    references: ['Joos et al. (2013) impulse-response carbon cycle motivation'],
    checklistPassed: {
      equationsDocumented: true,
      unitsExplicit: true,
      boundsDefined: true,
      syntheticDataSeparated: true,
    },
  },
};

export function getModelGovernance(modelId: string): ModelGovernanceMetadata | undefined {
  return MODEL_GOVERNANCE_REGISTRY[modelId];
}

export function listModelGovernance(): ModelGovernanceMetadata[] {
  return Object.values(MODEL_GOVERNANCE_REGISTRY);
}

export function auditModelGovernanceRegistry(
  registry: Record<string, ModelGovernanceMetadata> = MODEL_GOVERNANCE_REGISTRY
): ModelGovernanceAuditResult {
  const issues: string[] = [];
  const entries = Object.values(registry);

  for (const entry of entries) {
    if (!entry.equationSummary.trim()) {
      issues.push(`${entry.id}: missing equationSummary`);
    }
    if (entry.inputs.length === 0 || entry.outputs.length === 0) {
      issues.push(`${entry.id}: inputs and outputs must be non-empty`);
    }
    if (entry.assumptions.length === 0 || entry.limitations.length === 0) {
      issues.push(`${entry.id}: assumptions and limitations must be documented`);
    }
    const { equationsDocumented, unitsExplicit, boundsDefined, syntheticDataSeparated } =
      entry.checklistPassed;
    if (!equationsDocumented || !unitsExplicit || !boundsDefined || !syntheticDataSeparated) {
      issues.push(`${entry.id}: incomplete governance review checklist`);
    }
  }

  return {
    passed: entries.length > 0 && issues.length === 0,
    modelCount: entries.length,
    issues,
  };
}

export const CLIMATE_UNITS: Record<string, UnitDefinition> = {
  ppm: { symbol: 'ppm', label: 'Parts per million', dimension: 'concentration', siUnit: 'mol/mol', scaleToSi: 1e-6, offsetToSi: 0 },
  ppb: { symbol: 'ppb', label: 'Parts per billion', dimension: 'concentration', siUnit: 'mol/mol', scaleToSi: 1e-9, offsetToSi: 0 },
  'W m^-2': { symbol: 'W m^-2', label: 'Watts per square meter', dimension: 'radiative_flux', siUnit: 'W m^-2', scaleToSi: 1, offsetToSi: 0 },
  degC: { symbol: 'degC', label: 'Degrees Celsius', dimension: 'temperature', siUnit: 'K', scaleToSi: 1, offsetToSi: 273.15 },
  K: { symbol: 'K', label: 'Kelvin', dimension: 'temperature', siUnit: 'K', scaleToSi: 1, offsetToSi: 0 },
  delta_degC: { symbol: 'delta_degC', label: 'Temperature anomaly (degC)', dimension: 'temperature_anomaly', siUnit: 'delta_K', scaleToSi: 1, offsetToSi: 0 },
  ZJ: { symbol: 'ZJ', label: 'Zettajoules', dimension: 'energy', siUnit: 'J', scaleToSi: 1e21, offsetToSi: 0 },
  TWh: { symbol: 'TWh', label: 'Terawatt-hours', dimension: 'energy', siUnit: 'J', scaleToSi: 3.6e15, offsetToSi: 0 },
  GtCO2: { symbol: 'GtCO2', label: 'Gigatonnes CO2', dimension: 'mass', siUnit: 'kg', scaleToSi: 1e12, offsetToSi: 0 },
  GtC: { symbol: 'GtC', label: 'Gigatonnes Carbon', dimension: 'mass', siUnit: 'kg', scaleToSi: 3.6667e12, offsetToSi: 0 },
  'GtCO2 yr^-1': { symbol: 'GtCO2 yr^-1', label: 'Annual CO2 emissions', dimension: 'mass_flux', siUnit: 'GtCO2 yr^-1', scaleToSi: 1, offsetToSi: 0 },
  m: { symbol: 'm', label: 'Meters', dimension: 'length', siUnit: 'm', scaleToSi: 1, offsetToSi: 0 },
  mm: { symbol: 'mm', label: 'Millimeters', dimension: 'length', siUnit: 'm', scaleToSi: 1e-3, offsetToSi: 0 },
  '%': { symbol: '%', label: 'Percent', dimension: 'percentage', siUnit: '1', scaleToSi: 0.01, offsetToSi: 0 },
  yr: { symbol: 'yr', label: 'Julian year', dimension: 'time', siUnit: 's', scaleToSi: 3.15576e7, offsetToSi: 0 },
  dimensionless: { symbol: 'dimensionless', label: 'Dimensionless ratio', dimension: 'dimensionless', siUnit: '1', scaleToSi: 1, offsetToSi: 0 },
};

export function getUnitDefinition(unitSymbol: string): UnitDefinition | undefined {
  return CLIMATE_UNITS[unitSymbol];
}

export function convertUnitValue(value: number, fromUnit: string, toUnit: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`Value must be a finite number for unit conversion (received ${value}).`);
  }
  const src = CLIMATE_UNITS[fromUnit];
  const dst = CLIMATE_UNITS[toUnit];
  if (!src) {
    throw new Error(`Unknown unit "${fromUnit}".`);
  }
  if (!dst) {
    throw new Error(`Unknown unit "${toUnit}".`);
  }
  if (src.dimension !== dst.dimension) {
    throw new Error(
      `Incompatible dimensions: cannot convert ${fromUnit} (${src.dimension}) to ${toUnit} (${dst.dimension}).`
    );
  }
  if (fromUnit === toUnit) {
    return value;
  }
  const siValue = value * src.scaleToSi + src.offsetToSi;
  return (siValue - dst.offsetToSi) / dst.scaleToSi;
}

export function co2PpmToAtmosphericGtCO2(co2Ppm: number): number {
  if (!Number.isFinite(co2Ppm) || co2Ppm < 0) {
    throw new Error(`CO2 concentration must be a non-negative finite number (received ${co2Ppm}).`);
  }
  return co2Ppm * PHYSICAL_CONSTANTS.GTCO2_PER_PPM;
}

export function atmosphericGtCO2ToCo2Ppm(gtCo2: number): number {
  if (!Number.isFinite(gtCo2) || gtCo2 < 0) {
    throw new Error(`Atmospheric CO2 mass must be a non-negative finite number (received ${gtCo2}).`);
  }
  return gtCo2 / PHYSICAL_CONSTANTS.GTCO2_PER_PPM;
}

export function createQuantity(value: number, unit: string): QuantityWithUnit {
  if (!Number.isFinite(value)) {
    throw new Error(`Quantity value must be finite (received ${value}).`);
  }
  const def = CLIMATE_UNITS[unit];
  if (!def) {
    throw new Error(`Unknown unit "${unit}".`);
  }
  const dimension: PhysicalDimension = def.dimension;
  return { value, unit, dimension };
}

export function formatQuantityWithUnit(quantity: QuantityWithUnit, decimals = 2): string {
  return `${round(quantity.value, decimals)} ${quantity.unit}`;
}

export const PHYSICAL_PARAMETER_BOUNDS: Record<string, ParameterBoundSpec> = {
  co2Ppm: { field: 'co2Ppm', unit: 'ppm', hardMin: 150, hardMax: 2500, calibratedMin: 180, calibratedMax: 1200 },
  ch4Ppb: { field: 'ch4Ppb', unit: 'ppb', hardMin: 300, hardMax: 6000, calibratedMin: 500, calibratedMax: 3500 },
  n2oPpb: { field: 'n2oPpb', unit: 'ppb', hardMin: 180, hardMax: 1000, calibratedMin: 200, calibratedMax: 600 },
  aerosolForcingWm2: { field: 'aerosolForcingWm2', unit: 'W m^-2', hardMin: -4.0, hardMax: 1.0, calibratedMin: -2.5, calibratedMax: 0.5 },
  albedoDelta: { field: 'albedoDelta', unit: 'dimensionless', hardMin: -0.1, hardMax: 0.1, calibratedMin: -0.03, calibratedMax: 0.03 },
  ecsCelsius: { field: 'ecsCelsius', unit: 'degC', hardMin: 0.8, hardMax: 8.0, calibratedMin: 1.5, calibratedMax: 5.5 },
  horizonYears: { field: 'horizonYears', unit: 'yr', hardMin: 1, hardMax: 300, calibratedMin: 10, calibratedMax: 200 },
  baselineEmissionsGtCO2: { field: 'baselineEmissionsGtCO2', unit: 'GtCO2 yr^-1', hardMin: 0, hardMax: 150, calibratedMin: 10, calibratedMax: 80 },
  renewableAdoptionRatePct: { field: 'renewableAdoptionRatePct', unit: '%', hardMin: 0, hardMax: 100, calibratedMin: 0, calibratedMax: 100 },
  warming2100C: { field: 'warming2100C', unit: 'delta_degC', hardMin: -2.0, hardMax: 10.0, calibratedMin: 0.5, calibratedMax: 6.0 },
  coastalElevationMeters: { field: 'coastalElevationMeters', unit: 'm', hardMin: 0, hardMax: 100, calibratedMin: 0.2, calibratedMax: 20 },
};

export function validateParameterBounds(
  field: string,
  value: number,
  bound: ParameterBoundSpec
): ScientificDiagnostic | null {
  if (!Number.isFinite(value)) {
    return {
      code: 'NON_FINITE_INPUT',
      severity: 'error',
      field,
      value,
      expectedRange: [bound.hardMin, bound.hardMax],
      message: `${field} must be a finite number (${bound.unit}).`,
    };
  }
  if (value < bound.hardMin || value > bound.hardMax) {
    return {
      code: 'OUT_OF_PHYSICAL_BOUNDS',
      severity: 'error',
      field,
      value,
      expectedRange: [bound.hardMin, bound.hardMax],
      message: `${field} = ${value} ${bound.unit} is outside physical bounds [${bound.hardMin}, ${bound.hardMax}].`,
    };
  }
  if (
    bound.calibratedMin !== undefined &&
    bound.calibratedMax !== undefined &&
    (value < bound.calibratedMin || value > bound.calibratedMax)
  ) {
    return {
      code: 'OUTSIDE_CALIBRATED_RANGE',
      severity: 'warning',
      field,
      value,
      expectedRange: [bound.calibratedMin, bound.calibratedMax],
      message: `${field} = ${value} ${bound.unit} lies outside calibrated educational range [${bound.calibratedMin}, ${bound.calibratedMax}].`,
    };
  }
  return null;
}

function summarizeValidation(diagnostics: ScientificDiagnostic[]): InputValidationResult {
  const errors = diagnostics.filter((d) => d.severity === 'error');
  const warnings = diagnostics.filter((d) => d.severity === 'warning');
  return {
    valid: errors.length === 0,
    diagnostics,
    errors,
    warnings,
  };
}

export function validateGreenhouseInputs(params: GreenhouseParams): InputValidationResult {
  const checks: Array<[string, number, ParameterBoundSpec]> = [
    ['co2Ppm', params.co2Ppm, PHYSICAL_PARAMETER_BOUNDS.co2Ppm],
    ['ch4Ppb', params.ch4Ppb, PHYSICAL_PARAMETER_BOUNDS.ch4Ppb],
    ['n2oPpb', params.n2oPpb, PHYSICAL_PARAMETER_BOUNDS.n2oPpb],
    ['aerosolForcingWm2', params.aerosolForcingWm2, PHYSICAL_PARAMETER_BOUNDS.aerosolForcingWm2],
    ['albedoDelta', params.albedoDelta, PHYSICAL_PARAMETER_BOUNDS.albedoDelta],
    ['ecsCelsius', params.ecsCelsius, PHYSICAL_PARAMETER_BOUNDS.ecsCelsius],
    ['horizonYears', params.horizonYears, PHYSICAL_PARAMETER_BOUNDS.horizonYears],
  ];
  const diagnostics = checks
    .map(([field, val, bound]) => validateParameterBounds(field, val, bound))
    .filter((d): d is ScientificDiagnostic => d !== null);
  return summarizeValidation(diagnostics);
}

export function validateScenarioInputs(scenario: ScenarioParameters): InputValidationResult {
  const checks: Array<[string, number, ParameterBoundSpec]> = [
    ['baselineEmissionsGtCO2', scenario.baselineEmissionsGtCO2, PHYSICAL_PARAMETER_BOUNDS.baselineEmissionsGtCO2],
    ['renewableAdoptionRatePct', scenario.renewableAdoptionRatePct, PHYSICAL_PARAMETER_BOUNDS.renewableAdoptionRatePct],
    ['ecsCelsius', scenario.ecsCelsius, PHYSICAL_PARAMETER_BOUNDS.ecsCelsius],
    ['durationYears', scenario.durationYears, PHYSICAL_PARAMETER_BOUNDS.horizonYears],
    ['albedoShift', scenario.albedoShift, PHYSICAL_PARAMETER_BOUNDS.albedoDelta],
  ];
  const diagnostics = checks
    .map(([field, val, bound]) => validateParameterBounds(field, val, bound))
    .filter((d): d is ScientificDiagnostic => d !== null);
  return summarizeValidation(diagnostics);
}

export function validateOceanInputs(params: OceanParams): InputValidationResult {
  const checks: Array<[string, number, ParameterBoundSpec]> = [
    ['warming2100C', params.warming2100C, PHYSICAL_PARAMETER_BOUNDS.warming2100C],
    ['ecsCelsius', params.ecsCelsius, PHYSICAL_PARAMETER_BOUNDS.ecsCelsius],
    ['coastalElevationMeters', params.coastalElevationMeters, PHYSICAL_PARAMETER_BOUNDS.coastalElevationMeters],
  ];
  const diagnostics = checks
    .map(([field, val, bound]) => validateParameterBounds(field, val, bound))
    .filter((d): d is ScientificDiagnostic => d !== null);
  return summarizeValidation(diagnostics);
}

export const DETERMINISTIC_REFERENCE_FIXTURES: ReferenceModelFixture[] = [
  {
    id: 'rf_preindustrial_baseline',
    modelId: 'radiative_forcing',
    description: 'Pre-industrial reference state yields zero net radiative forcing and zero equilibrium warming.',
    input: { co2Ppm: 280, ch4Ppb: 722, n2oPpb: 270, aerosolWm2: 0, albedoDelta: 0, ecsCelsius: 3.0 },
    expected: { co2Wm2: 0, ch4Wm2: 0, n2oWm2: 0, totalWm2: 0, equilibriumWarmingC: 0 },
    tolerance: 1e-3,
    units: { co2Wm2: 'W m^-2', totalWm2: 'W m^-2', equilibriumWarmingC: 'delta_degC' },
  },
  {
    id: 'rf_doubled_co2',
    modelId: 'radiative_forcing',
    description: 'Doubled CO2 (560 ppm) yields 5.35 * ln(2) ~= 3.708 W m^-2 forcing and ~3.007 degC equilibrium warming at ECS=3.0.',
    input: { co2Ppm: 560, ch4Ppb: 722, n2oPpb: 270, aerosolWm2: 0, albedoDelta: 0, ecsCelsius: 3.0 },
    expected: { co2Wm2: 3.708, totalWm2: 3.708, equilibriumWarmingC: 3.007 },
    tolerance: 2e-3,
    units: { co2Wm2: 'W m^-2', totalWm2: 'W m^-2', equilibriumWarmingC: 'delta_degC' },
  },
  {
    id: 'ols_exact_affine',
    modelId: 'linear_regression',
    description: 'Exact linear series y = 2x + 1 produces slope=2, intercept=1, rSquared=1.',
    input: { xs: [1, 2, 3, 4], ys: [3, 5, 7, 9] },
    expected: { slope: 2, intercept: 1, rSquared: 1, trendPerDecade: 20 },
    tolerance: 1e-4,
    units: { slope: 'unit/yr', intercept: 'unit', rSquared: 'dimensionless', trendPerDecade: 'unit/decade' },
  },
];

export function verifyReferenceFixtures(): FixtureVerificationResult {
  const failures: string[] = [];

  for (const fixture of DETERMINISTIC_REFERENCE_FIXTURES) {
    let actual: Record<string, number> = {};
    if (fixture.modelId === 'radiative_forcing') {
      const inp = fixture.input as Record<string, number>;
      const res = calculateRadiativeForcing(
        inp.co2Ppm,
        inp.ch4Ppb,
        inp.n2oPpb,
        inp.aerosolWm2,
        inp.albedoDelta,
        inp.ecsCelsius
      );
      actual = { ...res };
    } else if (fixture.modelId === 'linear_regression') {
      const inp = fixture.input as { xs: number[]; ys: number[] };
      const res = computeLinearRegression(inp.xs, inp.ys);
      actual = { ...res };
    } else {
      failures.push(`${fixture.id}: unsupported modelId "${fixture.modelId}"`);
      continue;
    }

    for (const [key, expectedVal] of Object.entries(fixture.expected)) {
      const got = actual[key];
      if (!Number.isFinite(got) || Math.abs(got - expectedVal) > fixture.tolerance) {
        failures.push(
          `${fixture.id}.${key}: expected ${expectedVal} +/- ${fixture.tolerance}, got ${got}`
        );
      }
    }
  }

  return {
    passed: failures.length === 0,
    total: DETERMINISTIC_REFERENCE_FIXTURES.length,
    failures,
  };
}

export const NUMERICAL_PRECISION_POLICY: Record<string, PrecisionPolicyEntry> = {
  radiative_forcing: {
    modelId: 'radiative_forcing',
    integrationMethod: 'Closed-form analytical log/sqrt',
    displayDecimals: 3,
    tolerance: {
      absTol: 1e-3,
      relTol: 1e-4,
      justification: 'Outputs are rounded to 3 decimal places in calculateRadiativeForcing.',
    },
  },
  two_box_ebm: {
    modelId: 'two_box_ebm',
    integrationMethod: 'RK2 midpoint integration (dt = 0.25 yr)',
    displayDecimals: 2,
    tolerance: {
      absTol: 5e-3,
      relTol: 1e-3,
      justification: 'Accounts for O(dt^2) RK2 discretization error at dt = 0.25 yr.',
    },
  },
  integrated_scenario: {
    modelId: 'integrated_scenario',
    integrationMethod: 'Annual coupled 4-pool carbon + EBM step (dt = 1 yr)',
    displayDecimals: 2,
    tolerance: {
      absTol: 1e-2,
      relTol: 5e-3,
      justification: 'Annual carbon decay step and coupled radiative feedback tolerance.',
    },
  },
  linear_regression: {
    modelId: 'linear_regression',
    integrationMethod: 'Exact ordinary least squares normal equations',
    displayDecimals: 4,
    tolerance: {
      absTol: 1e-4,
      relTol: 1e-6,
      justification: 'Closed-form algebraic evaluation rounded to 4 decimal places.',
    },
  },
};

export function withinTolerance(
  actual: number,
  expected: number,
  spec: ToleranceSpec
): ToleranceComparisonResult {
  if (!Number.isFinite(actual) || !Number.isFinite(expected)) {
    return {
      passed: false,
      absError: Number.POSITIVE_INFINITY,
      relError: Number.POSITIVE_INFINITY,
      allowedError: spec.absTol,
    };
  }
  const absError = Math.abs(actual - expected);
  const allowedError = spec.absTol + spec.relTol * Math.abs(expected);
  const relError = Math.abs(expected) > 1e-12 ? absError / Math.abs(expected) : absError;
  return {
    passed: absError <= allowedError,
    absError,
    relError,
    allowedError,
  };
}

export function assertFiniteSeries(label: string, values: number[]): void {
  for (let i = 0; i < values.length; i++) {
    if (!Number.isFinite(values[i])) {
      throw new Error(`Non-finite value in ${label} at index ${i}: ${values[i]}`);
    }
  }
}

export const MODEL_ASSUMPTIONS_REGISTRY: ModelAssumptionEntry[] = [
  {
    id: 'rf-preindustrial-baseline',
    modelId: 'radiative_forcing',
    category: 'boundary_condition',
    statement: 'Pre-industrial reference concentrations are fixed at 280 ppm CO2, 722 ppb CH4, and 270 ppb N2O.',
    impactOnOutputs: 'Shifts zero-forcing reference point across all greenhouse gas comparisons.',
  },
  {
    id: 'rf-linear-feedback',
    modelId: 'radiative_forcing',
    category: 'physics',
    statement: 'Climate feedback parameter lambda = 3.7 / ECS assumes state-independent linear feedback.',
    impactOnOutputs: 'Equilibrium warming scales linearly with total radiative forcing and ECS.',
    editableByParameter: 'ecsCelsius',
  },
  {
    id: 'ebm-heat-capacities',
    modelId: 'two_box_ebm',
    category: 'calibration',
    statement: 'Mixed-layer heat capacity (8.2 W yr m^-2 K^-1) and deep-ocean heat capacity (105 W yr m^-2 K^-1) represent global-mean effective depths.',
    impactOnOutputs: 'Controls transient climate response lag relative to equilibrium warming.',
  },
  {
    id: 'ebm-2025-initial-state',
    modelId: 'two_box_ebm',
    category: 'boundary_condition',
    statement: 'Initial 2025 temperatures are set to 1.25 degC surface and 0.22 degC deep ocean with 2.75 W m^-2 baseline forcing.',
    impactOnOutputs: 'Anchors transient trajectories to contemporary warming commitments.',
  },
  {
    id: 'scn-no-permafrost-tipping',
    modelId: 'integrated_scenario',
    category: 'scope',
    statement: 'Four-pool carbon cycle omits nonlinear permafrost methane/CO2 release and wildfire carbon tipping points.',
    impactOnOutputs: 'May underestimate late-century warming in high-emission scenarios above +3 degC.',
  },
  {
    id: 'ocean-additive-components',
    modelId: 'ocean_sea_level',
    category: 'scope',
    statement: 'Sea-level rise sums thermosteric, mountain glacier, Greenland, and Antarctic terms without rapid marine ice-cliff collapse.',
    impactOnOutputs: 'Represents smooth educational projections rather than extreme tail-risk ice-sheet disintegration.',
    editableByParameter: 'antarcticInstability',
  },
];

export function getModelAssumptions(modelId?: string): ModelAssumptionEntry[] {
  if (!modelId) {
    return MODEL_ASSUMPTIONS_REGISTRY;
  }
  return MODEL_ASSUMPTIONS_REGISTRY.filter((entry) => entry.modelId === modelId);
}

export function listAssumptionModelIds(): string[] {
  return Array.from(new Set(MODEL_ASSUMPTIONS_REGISTRY.map((entry) => entry.modelId)));
}

export const SYNTHETIC_DATASET_PROVENANCE: Record<string, DatasetProvenanceRecord> = {
  global_temperature_synthetic: {
    datasetId: 'global_temperature_synthetic',
    origin: 'synthetic_educational',
    generatorModelVersion: CLIMATE_MODEL_VERSION,
    disclaimer: 'Synthetic educational dataset generated for offline instruction; not official NASA/NOAA/HadCRUT observations.',
    baselinePeriod: '1880-1910 synthetic pre-industrial reference',
    unitsByColumn: {
      year: 'yr',
      globalAnomalyC: 'delta_degC',
      arcticAnomalyC: 'delta_degC',
      tropicsAnomalyC: 'delta_degC',
      northernMidLatC: 'delta_degC',
      southernOceanC: 'delta_degC',
      co2Ppm: 'ppm',
    },
    isAuthoritativeObservation: false,
  },
  synoptic_weather_station_synthetic: {
    datasetId: 'synoptic_weather_station_synthetic',
    origin: 'synthetic_educational',
    generatorModelVersion: CLIMATE_MODEL_VERSION,
    disclaimer: 'Synthetic 30-day synoptic weather station telemetry for short-term meteorology teaching; NOT a multi-decadal climate projection.',
    baselinePeriod: '30-day synthetic station window',
    unitsByColumn: {
      day: 'day',
      tempC: 'degC',
      humidityPct: '%',
      windSpeedMs: 'm s^-1',
      pressureHpa: 'hPa',
      precipMm: 'mm',
    },
    isAuthoritativeObservation: false,
  },
  historical_climate_proxy_synthetic: {
    datasetId: 'historical_climate_proxy_synthetic',
    origin: 'synthetic_educational',
    generatorModelVersion: CLIMATE_MODEL_VERSION,
    disclaimer: 'Synthetic educational multi-variable proxy series (1850-2025); not official paleoclimate or instrumental archive.',
    baselinePeriod: '1850-1900 synthetic baseline',
    unitsByColumn: {
      year: 'yr',
      tempAnomalyC: 'delta_degC',
      co2Ppm: 'ppm',
      ch4Ppb: 'ppb',
      seaLevelMm: 'mm',
      solarIrradianceWm2: 'W m^-2',
    },
    isAuthoritativeObservation: false,
  },
};

export function getDatasetProvenance(datasetId: string): DatasetProvenanceRecord | undefined {
  return SYNTHETIC_DATASET_PROVENANCE[datasetId];
}

export function assertSyntheticDatasetLabeled(record: DatasetProvenanceRecord): void {
  if (record.origin === 'synthetic_educational') {
    if (record.isAuthoritativeObservation) {
      throw new Error(`${record.datasetId}: synthetic educational dataset must never be marked as authoritative observation.`);
    }
    if (!record.disclaimer.toLowerCase().includes('synthetic')) {
      throw new Error(`${record.datasetId}: synthetic dataset disclaimer must explicitly mention synthetic origin.`);
    }
  }
}

export const UNCERTAINTY_TERMINOLOGY_GUIDE: UncertaintyTermDefinition[] = [
  {
    term: 'virtually_certain',
    label: 'Virtually Certain',
    probabilityRangePct: [99, 100],
    guidance: 'Outcomes holding across the full calibrated physical parameter envelope.',
  },
  {
    term: 'very_likely',
    label: 'Very Likely',
    probabilityRangePct: [90, 100],
    guidance: 'Outcomes supported across 90%+ of sampled parameter combinations.',
  },
  {
    term: 'likely',
    label: 'Likely',
    probabilityRangePct: [66, 100],
    guidance: 'Outcomes consistent with the central IPCC-style ECS range (2.0-4.0 degC).',
  },
  {
    term: 'about_as_likely_as_not',
    label: 'About as Likely as Not',
    probabilityRangePct: [33, 66],
    guidance: 'Outcomes strongly sensitive to uncertain feedback or policy parameters.',
  },
  {
    term: 'unlikely',
    label: 'Unlikely',
    probabilityRangePct: [0, 33],
    guidance: 'Outcomes realized only in low-probability parameter tails.',
  },
  {
    term: 'very_unlikely',
    label: 'Very Unlikely',
    probabilityRangePct: [0, 10],
    guidance: 'Extreme tail outcomes requiring boundary-case forcing or sensitivity.',
  },
];

export function classifyConfidenceLikelihood(probability01: number): UncertaintyLikelihoodScale {
  if (!Number.isFinite(probability01) || probability01 < 0 || probability01 > 1) {
    throw new Error(`Probability must be a finite number between 0 and 1 (received ${probability01}).`);
  }
  if (probability01 >= 0.99) return 'virtually_certain';
  if (probability01 >= 0.9) return 'very_likely';
  if (probability01 >= 0.66) return 'likely';
  if (probability01 >= 0.33) return 'about_as_likely_as_not';
  if (probability01 > 0.1) return 'unlikely';
  return 'very_unlikely';
}

export function buildUncertaintyInterval(
  central: number,
  low: number,
  high: number,
  unit: string,
  method: string
): UncertaintyInterval {
  if (!Number.isFinite(central) || !Number.isFinite(low) || !Number.isFinite(high)) {
    throw new Error('Uncertainty interval bounds and central value must be finite numbers.');
  }
  if (low > central || central > high) {
    throw new Error(`Uncertainty interval must satisfy low <= central <= high (received ${low}, ${central}, ${high}).`);
  }
  return { central, low, high, unit, method };
}

export function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableSerialize(v)}`).join(',')}}`;
}

export function computeDeterministicHash(value: unknown): string {
  const serialized = stableSerialize(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < serialized.length; i++) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function createCalculationEnvironmentFingerprint(
  modelId: string,
  input: unknown
): CalculationEnvironmentFingerprint {
  return {
    modelId,
    modelVersion: CLIMATE_MODEL_VERSION,
    inputHash: computeDeterministicHash(input),
    constantsHash: computeDeterministicHash(PHYSICAL_CONSTANTS),
  };
}

export function runWithReproducibilityEnvelope<TInput, TOutput>(
  modelId: string,
  input: TInput,
  compute: (input: TInput) => TOutput
): ReproducibleRunEnvelope<TInput, TOutput> {
  return {
    environment: createCalculationEnvironmentFingerprint(modelId, input),
    input,
    output: compute(input),
  };
}

export const SCIENTIFIC_MODEL_BOUNDARIES: Record<string, ModelBoundarySpec> = {
  radiative_forcing: {
    modelId: 'radiative_forcing',
    layer: 'engine_ts',
    inScope: ['Well-mixed GHG forcing (CO2, CH4, N2O)', 'Aerosol forcing', 'Surface albedo perturbation'],
    outOfScope: ['3D radiative transfer', 'Stratospheric ozone chemistry', 'Cloud microphysics'],
    coupledDependencies: [],
  },
  two_box_ebm: {
    modelId: 'two_box_ebm',
    layer: 'engine_ts',
    inScope: ['Global mixed-layer and deep-ocean heat balance', 'Ocean heat content trajectory'],
    outOfScope: ['Regional spatial patterns', 'ENSO/AMOC internal variability'],
    coupledDependencies: ['radiative_forcing'],
  },
  integrated_scenario: {
    modelId: 'integrated_scenario',
    layer: 'engine_ts',
    inScope: ['4-pool carbon cycle', 'Policy emissions ramp', 'Coupled two-box warming and sea level'],
    outOfScope: ['Permafrost carbon tipping points', 'Economic general-equilibrium feedback'],
    coupledDependencies: ['radiative_forcing', 'two_box_ebm'],
  },
};

export function getModelBoundary(modelId: string): ModelBoundarySpec | undefined {
  return SCIENTIFIC_MODEL_BOUNDARIES[modelId];
}

export function checkScientificArchitectureBoundaries(): { passed: boolean; issues: string[] } {
  const issues: string[] = [];
  for (const spec of Object.values(SCIENTIFIC_MODEL_BOUNDARIES)) {
    if (spec.inScope.length === 0 || spec.outOfScope.length === 0) {
      issues.push(`${spec.modelId}: must declare both inScope and outOfScope boundaries`);
    }
    for (const dep of spec.coupledDependencies) {
      if (!SCIENTIFIC_MODEL_BOUNDARIES[dep]) {
        issues.push(`${spec.modelId}: missing boundary spec for dependency "${dep}"`);
      }
    }
  }
  return { passed: issues.length === 0, issues };
}

export const PHYSICAL_CONSTANTS = {
  CO2_PREINDUSTRIAL_PPM: 280.0,
  CH4_PREINDUSTRIAL_PPB: 722.0,
  N2O_PREINDUSTRIAL_PPB: 270.0,
  SOLAR_CONSTANT_WM2: 1361.0,
  FORCING_2X_CO2_WM2: 3.7,
  GTCO2_PER_PPM: 7.81,
  C_MIXED_LAYER: 8.2, // W yr m^-2 K^-1
  C_DEEP_OCEAN: 105.0, // W yr m^-2 K^-1
  OCEAN_EXCHANGE_GAMMA: 0.67, // W m^-2 K^-1
  W_YR_M2_TO_ZJ: 16.1, // Global ocean heat content conversion (5.1e14 m^2 * 3.1557e7 s / 1e21)
  CO2_TO_C_RATIO: 3.6667, // 44 / 12
};

// Myhre et al. (1998) / IPCC AR5 overlap helper for CH4 and N2O
export function computeMethaneN2OOverlap(m: number, n: number): number {
  const mn = Math.max(m * n, 1e-6);
  return (
    0.47 *
    Math.log(
      1 +
        2.01e-5 * Math.pow(mn, 0.75) +
        5.31e-15 * m * Math.pow(mn, 1.52)
    )
  );
}

export interface RadiativeForcingBreakdown {
  co2Wm2: number;
  ch4Wm2: number;
  n2oWm2: number;
  aerosolWm2: number;
  albedoWm2: number;
  totalWm2: number;
  equilibriumWarmingC: number;
}

export function validateForcingComponents(breakdown: RadiativeForcingBreakdown): {
  valid: boolean;
  residualWm2: number;
} {
  const values = [
    breakdown.co2Wm2,
    breakdown.ch4Wm2,
    breakdown.n2oWm2,
    breakdown.aerosolWm2,
    breakdown.albedoWm2,
    breakdown.totalWm2,
    breakdown.equilibriumWarmingC,
  ];
  if (!values.every((v) => Number.isFinite(v))) {
    return { valid: false, residualWm2: Number.POSITIVE_INFINITY };
  }
  const sum =
    breakdown.co2Wm2 +
    breakdown.ch4Wm2 +
    breakdown.n2oWm2 +
    breakdown.aerosolWm2 +
    breakdown.albedoWm2;
  const residualWm2 = round(Math.abs(breakdown.totalWm2 - sum), 6);
  return { valid: residualWm2 <= 5e-3, residualWm2 };
}

export function calculateRadiativeForcing(
  co2Ppm: number,
  ch4Ppb: number,
  n2oPpb: number,
  aerosolWm2: number,
  albedoDelta: number,
  ecsCelsius: number
): RadiativeForcingBreakdown {
  const safeCo2 = Math.max(150, co2Ppm);
  const safeCh4 = Math.max(300, ch4Ppb);
  const safeN2o = Math.max(180, n2oPpb);

  const co2Wm2 = 5.35 * Math.log(safeCo2 / PHYSICAL_CONSTANTS.CO2_PREINDUSTRIAL_PPM);

  const ch4Wm2 =
    0.036 * (Math.sqrt(safeCh4) - Math.sqrt(PHYSICAL_CONSTANTS.CH4_PREINDUSTRIAL_PPB)) -
    (computeMethaneN2OOverlap(safeCh4, PHYSICAL_CONSTANTS.N2O_PREINDUSTRIAL_PPB) -
      computeMethaneN2OOverlap(
        PHYSICAL_CONSTANTS.CH4_PREINDUSTRIAL_PPB,
        PHYSICAL_CONSTANTS.N2O_PREINDUSTRIAL_PPB
      ));

  const n2oWm2 =
    0.12 * (Math.sqrt(safeN2o) - Math.sqrt(PHYSICAL_CONSTANTS.N2O_PREINDUSTRIAL_PPB)) -
    (computeMethaneN2OOverlap(PHYSICAL_CONSTANTS.CH4_PREINDUSTRIAL_PPB, safeN2o) -
      computeMethaneN2OOverlap(
        PHYSICAL_CONSTANTS.CH4_PREINDUSTRIAL_PPB,
        PHYSICAL_CONSTANTS.N2O_PREINDUSTRIAL_PPB
      ));

  const albedoWm2 = -(PHYSICAL_CONSTANTS.SOLAR_CONSTANT_WM2 / 4) * albedoDelta;
  const totalWm2 = co2Wm2 + ch4Wm2 + n2oWm2 + aerosolWm2 + albedoWm2;

  const lambda = PHYSICAL_CONSTANTS.FORCING_2X_CO2_WM2 / Math.max(1.0, ecsCelsius);
  const equilibriumWarmingC = totalWm2 / lambda;

  return {
    co2Wm2: round(co2Wm2, 3),
    ch4Wm2: round(ch4Wm2, 3),
    n2oWm2: round(n2oWm2, 3),
    aerosolWm2: round(aerosolWm2, 3),
    albedoWm2: round(albedoWm2, 3),
    totalWm2: round(totalWm2, 3),
    equilibriumWarmingC: round(equilibriumWarmingC, 3),
  };
}

export interface TwoBoxStep {
  year: number;
  forcingWm2: number;
  surfaceTempC: number;
  deepOceanTempC: number;
  oceanHeatZJ: number;
  equilibriumTempC: number;
}

/**
 * Coupled Two-Box Energy Balance Model (Held et al. 2010 / Geoffroy et al. 2013)
 * Integrates surface mixed-layer and deep-ocean thermal reservoirs via RK2.
 */
export function runTwoBoxGreenhouseSimulation(params: GreenhouseParams): {
  forcing: RadiativeForcingBreakdown;
  series: TwoBoxStep[];
} {
  const forcing = calculateRadiativeForcing(
    params.co2Ppm,
    params.ch4Ppb,
    params.n2oPpb,
    params.aerosolForcingWm2,
    params.albedoDelta,
    params.ecsCelsius
  );

  const lambda = PHYSICAL_CONSTANTS.FORCING_2X_CO2_WM2 / Math.max(1.0, params.ecsCelsius);
  const Cm = PHYSICAL_CONSTANTS.C_MIXED_LAYER;
  const Cd = PHYSICAL_CONSTANTS.C_DEEP_OCEAN;
  const gamma = PHYSICAL_CONSTANTS.OCEAN_EXCHANGE_GAMMA;

  // Baseline 2025 initial state (~1.25 C surface, ~0.22 C deep ocean)
  let ts = 1.25;
  let td = 0.22;
  const baseForcing2025 = 2.75; // approx net anthropogenic forcing in 2025
  const horizon = Math.max(10, Math.min(200, Math.round(params.horizonYears)));
  const startYear = 2025;
  const dt = 0.25; // quarter-year steps for numerical stability
  const stepsPerYear = Math.round(1 / dt);

  const series: TwoBoxStep[] = [];

  for (let yr = 0; yr <= horizon; yr++) {
    const frac = Math.min(1, yr / Math.max(25, horizon * 0.65));
    const currentF = baseForcing2025 + (forcing.totalWm2 - baseForcing2025) * frac;
    const ohcZJ = (Cm * ts + Cd * td) * PHYSICAL_CONSTANTS.W_YR_M2_TO_ZJ;

    series.push({
      year: startYear + yr,
      forcingWm2: round(currentF, 3),
      surfaceTempC: round(ts, 3),
      deepOceanTempC: round(td, 3),
      oceanHeatZJ: round(ohcZJ, 1),
      equilibriumTempC: round(currentF / lambda, 3),
    });

    for (let s = 0; s < stepsPerYear; s++) {
      const dts1 = (currentF - lambda * ts - gamma * (ts - td)) / Cm;
      const dtd1 = (gamma * (ts - td)) / Cd;
      const tsMid = ts + 0.5 * dt * dts1;
      const tdMid = td + 0.5 * dt * dtd1;
      const dts2 = (currentF - lambda * tsMid - gamma * (tsMid - tdMid)) / Cm;
      const dtd2 = (gamma * (tsMid - tdMid)) / Cd;
      ts += dt * dts2;
      td += dt * dtd2;
    }
  }

  return { forcing, series };
}

export interface ScenarioTimelinePoint {
  year: number;
  emissionsGtCO2: number;
  landUseGtCO2: number;
  netEmissionsGtCO2: number;
  co2Ppm: number;
  ch4Ppb: number;
  forcingWm2: number;
  tempAnomalyC: number;
  seaLevelRiseM: number;
  renewableSharePct: number;
  cumulativeGtCO2: number;
}

/**
 * Integrated Scenario Simulation coupling:
 * - Population & renewable transition emissions curve
 * - Land-use deforestation/reforestation carbon flux
 * - 4-pool Bern Carbon-Cycle impulse response (Joos et al. 2013)
 * - Radiative forcing + Two-Box Energy Balance Model
 * - Thermosteric + Ice-Sheet sea-level projection
 */
export function runIntegratedScenario(scenario: ScenarioParameters): {
  timeline: ScenarioTimelinePoint[];
  peakTempC: number;
  temp2100C: number;
  co22100Ppm: number;
  seaLevel2100M: number;
  cumulativeEmissionsGtCO2: number;
} {
  const startYear = scenario.startYear || 2025;
  const duration = Math.max(15, Math.min(125, Math.round(scenario.durationYears)));

  // Bern 4-pool fractions & decay lifetimes (years)
  const a0 = 0.2173;
  const a1 = 0.224;
  const a2 = 0.2824;
  const a3 = 0.2763;
  const tau1 = 394.4;
  const tau2 = 36.54;
  const tau3 = 4.304;

  // Initialize excess CO2 above 280 ppm (~144 ppm in 2025 => 424 ppm)
  const initialExcessPpm = 144.0;
  let pool0 = initialExcessPpm * 0.48;
  let pool1 = initialExcessPpm * 0.28;
  let pool2 = initialExcessPpm * 0.17;
  let pool3 = initialExcessPpm * 0.07;

  let ts = 1.25;
  let td = 0.22;
  let slrIce = 0.05; // baseline 2025 ice contribution since 1995-2014
  let cumulativeGtCO2 = 0;

  const lambda = PHYSICAL_CONSTANTS.FORCING_2X_CO2_WM2 / Math.max(1.2, scenario.ecsCelsius);
  const Cm = PHYSICAL_CONSTANTS.C_MIXED_LAYER;
  const Cd = PHYSICAL_CONSTANTS.C_DEEP_OCEAN;
  const gamma = PHYSICAL_CONSTANTS.OCEAN_EXCHANGE_GAMMA;

  const timeline: ScenarioTimelinePoint[] = [];

  for (let i = 0; i <= duration; i++) {
    const year = startYear + i;
    const progressTo2050 = Math.min(1, i / 25);
    const progressFull = i / Math.max(1, duration);

    // Population scaling factor relative to 8.1B in 2025
    const popFactor =
      1 + ((scenario.populationBillions2050 - 8.1) / 8.1) * Math.min(1.15, i / 25);

    // Renewable energy share S-curve from 30% in 2025 toward target
    const targetRen = Math.max(15, Math.min(98, scenario.renewableAdoptionRatePct));
    const renewableShare =
      30 + (targetRen - 30) * (1 / (1 + Math.exp(-0.14 * (i - 15))));

    // Fossil displacement factor from renewables (power + electrification ~65% of emissions)
    const cleanDisplacement = Math.max(0.08, 1 - ((renewableShare - 30) / 100) * 0.88);

    // Growth rate modulated over time
    const growthMult = Math.pow(
      1 + (scenario.emissionsGrowthRatePct / 100) * Math.exp(-0.022 * i),
      i
    );

    const fossilEmissions = Math.max(
      1.2,
      scenario.baselineEmissionsGtCO2 * popFactor * growthMult * cleanDisplacement
    );

    // Land use flux: ~1 Mha tropical/mixed forest ~ 0.55 GtCO2
    const landUseGtCO2 = scenario.deforestationRateMhaYr * 0.55 * (1 - 0.15 * progressFull);
    const netEmissions = Math.max(-8, fossilEmissions + landUseGtCO2);
    cumulativeGtCO2 += Math.max(0, netEmissions);

    const co2Ppm = PHYSICAL_CONSTANTS.CO2_PREINDUSTRIAL_PPM + pool0 + pool1 + pool2 + pool3;

    // CH4 trajectory from 1925 ppb in 2025
    const ch4Ppb = Math.max(
      900,
      1925 * (1 - (scenario.methaneReductionPct / 100) * progressTo2050) +
        (scenario.emissionsGrowthRatePct > 1.2 ? 120 * progressFull : 0)
    );
    const n2oPpb = 336 + 22 * progressFull * cleanDisplacement;

    // Aerosol forcing gradually cleans up as fossil fuels decline (-0.55 -> -0.15 W/m2)
    const aerosolWm2 = -0.55 * cleanDisplacement - 0.08;

    const forcing = calculateRadiativeForcing(
      co2Ppm,
      ch4Ppb,
      n2oPpb,
      aerosolWm2,
      scenario.albedoShift,
      scenario.ecsCelsius
    );

    // Sea-level rise: thermosteric from ocean heat + dynamic ice melt
    const ohcDelta = Math.max(0, (Cm * ts + Cd * td) * PHYSICAL_CONSTANTS.W_YR_M2_TO_ZJ - 380);
    const slrThermosteric = ohcDelta * 0.00012; // ~0.12 m per 1000 ZJ
    const totalSlr = Math.max(0, slrThermosteric + slrIce);

    timeline.push({
      year,
      emissionsGtCO2: round(fossilEmissions, 2),
      landUseGtCO2: round(landUseGtCO2, 2),
      netEmissionsGtCO2: round(netEmissions, 2),
      co2Ppm: round(co2Ppm, 1),
      ch4Ppb: round(ch4Ppb, 0),
      forcingWm2: round(forcing.totalWm2, 2),
      tempAnomalyC: round(ts, 2),
      seaLevelRiseM: round(totalSlr, 3),
      renewableSharePct: round(renewableShare, 1),
      cumulativeGtCO2: round(cumulativeGtCO2, 0),
    });

    // Advance Carbon Cycle (1 year step)
    const emittedPpm = netEmissions / PHYSICAL_CONSTANTS.GTCO2_PER_PPM;
    pool0 = Math.max(0, pool0 + a0 * emittedPpm);
    pool1 = Math.max(0, pool1 * Math.exp(-1 / tau1) + a1 * emittedPpm);
    pool2 = Math.max(0, pool2 * Math.exp(-1 / tau2) + a2 * emittedPpm);
    pool3 = Math.max(0, pool3 * Math.exp(-1 / tau3) + a3 * emittedPpm);

    // Advance Two-Box EBM (4 substeps per year)
    const dt = 0.25;
    for (let s = 0; s < 4; s++) {
      const dts1 = (forcing.totalWm2 - lambda * ts - gamma * (ts - td)) / Cm;
      const dtd1 = (gamma * (ts - td)) / Cd;
      const tsMid = ts + 0.5 * dt * dts1;
      const tdMid = td + 0.5 * dt * dtd1;
      ts += dt * ((forcing.totalWm2 - lambda * tsMid - gamma * (tsMid - tdMid)) / Cm);
      td += dt * ((gamma * (tsMid - tdMid)) / Cd);
    }

    // Advance Ice-Sheet melt rate (mm/yr -> m/yr)
    const meltRateMPerYr =
      (0.0012 * Math.max(0, ts) + 0.0014 * Math.pow(Math.max(0, ts - 1.2), 1.45));
    slrIce += meltRateMPerYr;
  }

  const last = timeline[timeline.length - 1];
  const peakTempC = Math.max(...timeline.map((p) => p.tempAnomalyC));

  return {
    timeline,
    peakTempC: round(peakTempC, 2),
    temp2100C: last.tempAnomalyC,
    co22100Ppm: last.co2Ppm,
    seaLevel2100M: last.seaLevelRiseM,
    cumulativeEmissionsGtCO2: last.cumulativeGtCO2,
  };
}

/**
 * Module 4: Carbon Emissions Calculator (IPCC/EPA emission factors)
 */
export interface CarbonFootprintReport {
  householdKg: number;
  transportKg: number;
  dietKg: number;
  industrialKg: number;
  grossTotalTons: number;
  renewableOffsetTons: number;
  netTotalTons: number;
  perCapitaBenchmarkTons: number;
  breakdown: { category: string; tons: number; sharePct: number }[];
  comparisonScenarios: { label: string; tons: number }[];
}

export function calculateCarbonFootprint(state: CarbonCalculatorState): CarbonFootprintReport {
  const annualKwh = state.electricityKwhPerMonth * 12;
  const electricityKg = annualKwh * state.gridIntensityKgPerKwh;
  // 1 therm natural gas = 5.3 kg CO2; heat pump cuts heating carbon by ~65%
  const heatingBaseKg = state.naturalGasThermsPerMonth * 12 * 5.3;
  const heatingKg = state.heatPumpConversion ? heatingBaseKg * 0.35 : heatingBaseKg;
  const householdKg = electricityKg + heatingKg;

  // Vehicle emission factors (kg CO2 / km)
  const vehicleFactor =
    state.vehicleType === 'gasoline'
      ? 0.192
      : state.vehicleType === 'hybrid'
      ? 0.115
      : 0.16 * state.gridIntensityKgPerKwh; // EV ~0.16 kWh/km
  const carKg = state.carKmPerYear * vehicleFactor;
  const transitKg = state.publicTransitKmPerYear * 0.045;
  const flightsKg = state.shortFlightsPerYear * 255 + state.longFlightsPerYear * 1120;
  const transportKg = carKg + transitKg + flightsKg;

  const dietMap: Record<CarbonCalculatorState['dietType'], number> = {
    high_meat: 3300,
    moderate: 2100,
    vegetarian: 1550,
    vegan: 1050,
  };
  const dietKg = dietMap[state.dietType];

  // Industrial: steel (~1.85 tCO2/t), cement (~0.82 tCO2/t), industrial power
  const industrialKg =
    state.industrialSteelTons * 1850 +
    state.industrialCementTons * 820 +
    state.industrialElectricityMwh * 1000 * state.gridIntensityKgPerKwh;

  const grossTotalKg = householdKg + transportKg + dietKg + industrialKg;
  const solarOffsetKg =
    (electricityKg + state.industrialElectricityMwh * 1000 * state.gridIntensityKgPerKwh) *
    (Math.min(100, Math.max(0, state.solarOffsetPct)) / 100);
  const netTotalKg = Math.max(0, grossTotalKg - solarOffsetKg);

  const grossTotalTons = grossTotalKg / 1000;
  const renewableOffsetTons = solarOffsetKg / 1000;
  const netTotalTons = netTotalKg / 1000;

  const denom = Math.max(0.001, grossTotalTons);
  const breakdown = [
    { category: 'Household Energy', tons: round(householdKg / 1000, 2), sharePct: round((householdKg / 1000 / denom) * 100, 1) },
    { category: 'Transportation', tons: round(transportKg / 1000, 2), sharePct: round((transportKg / 1000 / denom) * 100, 1) },
    { category: 'Food & Diet', tons: round(dietKg / 1000, 2), sharePct: round((dietKg / 1000 / denom) * 100, 1) },
    { category: 'Industrial Operations', tons: round(industrialKg / 1000, 2), sharePct: round((industrialKg / 1000 / denom) * 100, 1) },
  ];

  // Renewable electrification comparison
  const allRenewableHouseholdTons = ((annualKwh * 0.04) + (heatingBaseKg * 0.25)) / 1000;
  const evTransportTons = ((state.carKmPerYear * 0.16 * 0.05) + transitKg + flightsKg * 0.7) / 1000;

  return {
    householdKg: round(householdKg, 1),
    transportKg: round(transportKg, 1),
    dietKg: round(dietKg, 1),
    industrialKg: round(industrialKg, 1),
    grossTotalTons: round(grossTotalTons, 2),
    renewableOffsetTons: round(renewableOffsetTons, 2),
    netTotalTons: round(netTotalTons, 2),
    perCapitaBenchmarkTons: 4.7,
    breakdown,
    comparisonScenarios: [
      { label: 'Current Profile (Gross)', tons: round(grossTotalTons, 2) },
      { label: 'With Configured Offsets', tons: round(netTotalTons, 2) },
      {
        label: '80% Clean Grid + EV',
        tons: round(
          allRenewableHouseholdTons + evTransportTons + dietKg / 1000 + (industrialKg * 0.65) / 1000,
          2
        ),
      },
      { label: 'Global Per-Capita Avg', tons: 4.7 },
      { label: '2050 Sustainable Target', tons: 2.0 },
    ],
  };
}

/**
 * Module 5: Ocean Warming & Sea-Level Rise Lab
 */
export interface OceanSimulationPoint {
  year: number;
  oceanTempC: number;
  oceanHeatZJ: number;
  thermostericM: number;
  glaciersM: number;
  greenlandM: number;
  antarcticaM: number;
  totalRiseM: number;
  surgePeakM: number;
}

export function runOceanSeaLevelSimulation(params: OceanParams): {
  series: OceanSimulationPoint[];
  total2100M: number;
  coastalExceedanceYear: number | null;
  inundationMarginM: number;
} {
  const series: OceanSimulationPoint[] = [];
  let therm = 0.03;
  let glac = 0.02;
  let greenland = 0.015;
  let antarctica = 0.01;
  let coastalExceedanceYear: number | null = null;

  for (let i = 0; i <= 75; i++) {
    const year = 2025 + i;
    const f = i / 75;
    // Smooth warming trajectory from 1.25 C toward warming2100C
    const temp = 1.25 + (params.warming2100C - 1.25) * Math.pow(f, 1.12);
    const oceanSurfaceTemp = 0.88 * temp;
    const ohcZJ = 380 + 260 * (temp - 1.0) * (1 + 0.7 * f) * (params.ecsCelsius / 3.0);

    // Annual increments (m/yr)
    const dTherm = 0.0014 + 0.0015 * Math.max(0, temp - 0.8);
    const dGlac = 0.0009 * params.glacierMeltFactor * Math.max(0.2, temp) * (1 - 0.3 * f);
    const dGreen =
      0.0007 * params.greenlandSensitivity * Math.pow(Math.max(0, temp - 0.7), 1.35);
    const dAnt =
      0.00045 *
      params.antarcticInstability *
      (Math.pow(Math.max(0, temp - 1.1), 1.65) + (temp > 2.2 ? 0.0018 * (temp - 2.2) : 0));

    if (i > 0) {
      therm += dTherm;
      glac += dGlac;
      greenland += dGreen;
      antarctica += dAnt;
    }

    const totalRiseM = therm + glac + greenland + antarctica;
    const surgePeakM = totalRiseM + params.stormSurgeMeters * (1 + 0.06 * Math.max(0, temp - 1.2));

    if (coastalExceedanceYear === null && surgePeakM >= params.coastalElevationMeters) {
      coastalExceedanceYear = year;
    }

    series.push({
      year,
      oceanTempC: round(oceanSurfaceTemp, 2),
      oceanHeatZJ: round(ohcZJ, 0),
      thermostericM: round(therm, 3),
      glaciersM: round(glac, 3),
      greenlandM: round(greenland, 3),
      antarcticaM: round(antarctica, 3),
      totalRiseM: round(totalRiseM, 3),
      surgePeakM: round(surgePeakM, 3),
    });
  }

  const last = series[series.length - 1];
  return {
    series,
    total2100M: last.totalRiseM,
    coastalExceedanceYear,
    inundationMarginM: round(params.coastalElevationMeters - last.surgePeakM, 2),
  };
}

/**
 * Module 6: Rainfall & Precipitation Lab
 * Clausius-Clapeyron moisture scaling + Thornthwaite-style PET & SPEI-like index
 */
export interface MonthlyPrecipitationPoint {
  month: string;
  baselineMm: number;
  projectedMm: number;
  petMm: number;
  waterBalanceMm: number;
  anomalyPct: number;
}

const REGION_SEASONAL_PROFILES: Record<
  PrecipitationParams['region'],
  { weights: number[]; warmingShiftPctPerC: number; basePetMm: number[]; label: string }
> = {
  temperate: {
    weights: [0.078, 0.068, 0.079, 0.082, 0.091, 0.095, 0.092, 0.089, 0.084, 0.084, 0.08, 0.078],
    warmingShiftPctPerC: 2.2,
    basePetMm: [18, 22, 38, 62, 92, 118, 128, 115, 82, 52, 28, 19],
    label: 'Temperate Mid-Latitude',
  },
  mediterranean: {
    weights: [0.145, 0.125, 0.105, 0.075, 0.045, 0.018, 0.008, 0.012, 0.048, 0.105, 0.148, 0.166],
    warmingShiftPctPerC: -6.8,
    basePetMm: [28, 35, 58, 86, 125, 162, 185, 174, 126, 82, 46, 30],
    label: 'Mediterranean Subtropical',
  },
  monsoon: {
    weights: [0.018, 0.02, 0.028, 0.042, 0.085, 0.175, 0.225, 0.195, 0.125, 0.052, 0.02, 0.015],
    warmingShiftPctPerC: 5.8,
    basePetMm: [65, 78, 115, 145, 162, 138, 118, 114, 115, 108, 84, 68],
    label: 'South Asian Monsoon',
  },
  arid: {
    weights: [0.11, 0.11, 0.095, 0.065, 0.045, 0.03, 0.06, 0.085, 0.075, 0.09, 0.11, 0.125],
    warmingShiftPctPerC: -5.4,
    basePetMm: [55, 72, 112, 152, 198, 232, 245, 225, 178, 128, 82, 58],
    label: 'Semi-Arid Continental',
  },
  tropical: {
    weights: [0.095, 0.092, 0.098, 0.095, 0.088, 0.075, 0.065, 0.068, 0.076, 0.082, 0.084, 0.082],
    warmingShiftPctPerC: 4.5,
    basePetMm: [115, 118, 124, 122, 120, 116, 118, 124, 125, 122, 118, 116],
    label: 'Equatorial Tropical',
  },
  boreal: {
    weights: [0.062, 0.052, 0.055, 0.06, 0.082, 0.112, 0.135, 0.128, 0.105, 0.085, 0.066, 0.058],
    warmingShiftPctPerC: 6.4,
    basePetMm: [2, 4, 12, 34, 72, 108, 120, 96, 56, 24, 8, 3],
    label: 'High-Latitude Boreal',
  },
};

export function runPrecipitationSimulation(params: PrecipitationParams): {
  monthly: MonthlyPrecipitationPoint[];
  annualBaselineMm: number;
  annualProjectedMm: number;
  annualPetMm: number;
  droughtIndexSpei: number;
  droughtClassification: string;
  extremeRainfallBoostPct: number;
  regionLabel: string;
} {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const profile = REGION_SEASONAL_PROFILES[params.region];
  const warmingDelta = Math.max(0, params.warmingC - 1.0);
  // Clausius-Clapeyron extreme precipitation scaling (~7% per C)
  const extremeRainfallBoostPct = round((Math.pow(1.07, params.warmingC) - 1) * 100, 1);

  let annualProjected = 0;
  let annualPet = 0;

  const monthly: MonthlyPrecipitationPoint[] = months.map((month, idx) => {
    const baselineMm = params.baselineAnnualMm * profile.weights[idx];
    // Dry months dry further under drought factor, wet months intensify
    const isDrySeason = profile.weights[idx] < 0.07;
    const seasonalMod = isDrySeason
      ? -params.droughtIntensityFactor * 6.5 * warmingDelta
      : profile.warmingShiftPctPerC * warmingDelta;
    const projectedMm = Math.max(2, baselineMm * (1 + seasonalMod / 100));
    const petMm =
      profile.basePetMm[idx] * (1 + 0.055 * params.evaporationSensitivity * params.warmingC);

    annualProjected += projectedMm;
    annualPet += petMm;

    return {
      month,
      baselineMm: round(baselineMm, 1),
      projectedMm: round(projectedMm, 1),
      petMm: round(petMm, 1),
      waterBalanceMm: round(projectedMm - petMm, 1),
      anomalyPct: round(((projectedMm - baselineMm) / Math.max(1, baselineMm)) * 100, 1),
    };
  });

  // Simplified standardized water balance proxy (SPEI-like)
  const baselineBalance = params.baselineAnnualMm - profile.basePetMm.reduce((a, b) => a + b, 0);
  const projectedBalance = annualProjected - annualPet;
  const spei = clamp((projectedBalance - baselineBalance) / 260, -3.0, 2.5);

  let droughtClassification = 'Near Normal';
  if (spei <= -2.0) droughtClassification = 'Extreme Drought Risk';
  else if (spei <= -1.3) droughtClassification = 'Severe Drought Risk';
  else if (spei <= -0.7) droughtClassification = 'Moderate Moisture Deficit';
  else if (spei >= 0.8) droughtClassification = 'Elevated Wet Anomaly';

  return {
    monthly,
    annualBaselineMm: round(params.baselineAnnualMm, 0),
    annualProjectedMm: round(annualProjected, 0),
    annualPetMm: round(annualPet, 0),
    droughtIndexSpei: round(spei, 2),
    droughtClassification,
    extremeRainfallBoostPct,
    regionLabel: profile.label,
  };
}

/**
 * Module 7: Synoptic Weather Calculations (Magnus-Tetens Dew Point & Heat Index)
 */
export function calculateDewPointC(tempC: number, relativeHumidityPct: number): number {
  const rh = clamp(relativeHumidityPct, 1, 100);
  const a = 17.625;
  const b = 243.04;
  const alpha = Math.log(rh / 100) + (a * tempC) / (b + tempC);
  return round((b * alpha) / (a - alpha), 1);
}

export function calculateApparentTempC(tempC: number, rhPct: number, windMs: number): number {
  const e = (rhPct / 100) * 6.105 * Math.exp((17.27 * tempC) / (237.7 + tempC));
  return round(tempC + 0.33 * e - 0.7 * windMs - 4.0, 1);
}

/**
 * Module 8: Deforestation & Reforestation Biomass Simulator
 */
export interface ForestSimulationPoint {
  year: number;
  forestAreaMha: number;
  canopyCoverPct: number;
  carbonStockGtC: number;
  annualFluxGtCO2: number; // positive = emission, negative = sequestration
  cumulativeNetGtCO2: number;
}

const BIOME_CARBON_DENSITY_TC_HA: Record<
  DeforestationParams['biome'],
  { biomass: number; soil: number; regrowthRate: number; label: string }
> = {
  tropical: { biomass: 210, soil: 75, regrowthRate: 0.068, label: 'Tropical Moist Forest' },
  temperate: { biomass: 135, soil: 105, regrowthRate: 0.048, label: 'Temperate Broadleaf Forest' },
  boreal: { biomass: 72, soil: 165, regrowthRate: 0.028, label: 'Boreal Coniferous Forest' },
};

export function runDeforestationSimulation(params: DeforestationParams): {
  series: ForestSimulationPoint[];
  netAreaChangeMha: number;
  netCarbonDeltaGtCO2: number;
  biomeLabel: string;
} {
  const biome = BIOME_CARBON_DENSITY_TC_HA[params.biome];
  const horizon = Math.max(10, Math.min(100, Math.round(params.horizonYears)));
  let matureArea = params.initialForestAreaMha;
  const cohorts: { areaMha: number; age: number }[] = [];
  const initialTotalDensity = biome.biomass + biome.soil; // tC/ha
  let cumulativeNetGtCO2 = 0;

  const series: ForestSimulationPoint[] = [];

  for (let i = 0; i <= horizon; i++) {
    const year = 2025 + i;
    // Compute cohort biomass via Chapman-Richards growth curve
    let regrownCarbonGtC = 0;
    let regrownArea = 0;
    for (const c of cohorts) {
      regrownArea += c.areaMha;
      const frac = Math.pow(1 - Math.exp(-biome.regrowthRate * c.age), 1.35);
      // 1 Mha * tC/ha = 1e6 tC = 0.001 GtC
      regrownCarbonGtC += c.areaMha * (biome.biomass * frac + biome.soil * 0.72) * 0.001;
    }

    const totalArea = matureArea + regrownArea;
    const matureCarbonGtC = matureArea * initialTotalDensity * 0.001;
    const totalCarbonGtC = matureCarbonGtC + regrownCarbonGtC;

    // Annual flux calculation
    const clearingCarbonLossGtC =
      Math.min(matureArea, params.annualClearingMha) *
      (biome.biomass + biome.soil * (1 - params.soilCarbonRetentionPct / 100)) *
      0.001;

    // Annual incremental growth across cohorts
    let growthSequestrationGtC = 0;
    for (const c of cohorts) {
      const fNow = Math.pow(1 - Math.exp(-biome.regrowthRate * c.age), 1.35);
      const fNext = Math.pow(1 - Math.exp(-biome.regrowthRate * (c.age + 1)), 1.35);
      growthSequestrationGtC += c.areaMha * biome.biomass * (fNext - fNow) * 0.001;
    }

    const annualFluxGtCO2 =
      (clearingCarbonLossGtC - growthSequestrationGtC) * PHYSICAL_CONSTANTS.CO2_TO_C_RATIO;
    if (i > 0) cumulativeNetGtCO2 += annualFluxGtCO2;

    series.push({
      year,
      forestAreaMha: round(totalArea, 2),
      canopyCoverPct: round(
        clamp((totalArea / Math.max(1, params.initialForestAreaMha)) * 100, 0, 160),
        1
      ),
      carbonStockGtC: round(totalCarbonGtC, 3),
      annualFluxGtCO2: round(annualFluxGtCO2, 3),
      cumulativeNetGtCO2: round(cumulativeNetGtCO2, 2),
    });

    // Advance 1 year
    matureArea = Math.max(0, matureArea - params.annualClearingMha);
    for (const c of cohorts) c.age += 1;
    if (params.annualReforestationMha > 0) {
      cohorts.push({ areaMha: params.annualReforestationMha, age: 1 });
    }
  }

  const last = series[series.length - 1];
  return {
    series,
    netAreaChangeMha: round(last.forestAreaMha - params.initialForestAreaMha, 2),
    netCarbonDeltaGtCO2: round(last.cumulativeNetGtCO2, 2),
    biomeLabel: biome.label,
  };
}

/**
 * Module 9: Renewable Energy Grid Simulator
 */
export interface RenewableSimulationPoint {
  year: number;
  demandTwh: number;
  solarTwh: number;
  windTwh: number;
  fossilTwh: number;
  renewableSharePct: number;
  avoidedMtCO2: number;
  blendedLcoeUsdMwh: number;
}

export function runRenewableSimulation(params: RenewableParams): {
  series: RenewableSimulationPoint[];
  finalRenewableSharePct: number;
  cumulativeAvoidedGtCO2: number;
  curtailmentRiskPct: number;
  finalLcoeUsdMwh: number;
} {
  const horizon = Math.max(5, Math.min(50, Math.round(params.horizonYears)));
  const hoursPerYear = 8760;
  const series: RenewableSimulationPoint[] = [];
  let cumulativeAvoidedMt = 0;

  for (let i = 0; i <= horizon; i++) {
    const year = 2025 + i;
    const f = i / Math.max(1, horizon);
    const demandTwh = params.annualDemandTwh * Math.pow(1 + params.demandGrowthPctYr / 100, i);

    // Ramp deployed capacity smoothly from 25% baseline to target capacity
    const ramp = 0.25 + 0.75 * f;
    const solarGw = params.solarCapacityGw * ramp;
    const windGw = params.windCapacityGw * ramp;

    // GW * 8760 h * CF / 1000 = TWh
    const rawSolarTwh = (solarGw * hoursPerYear * (params.solarCapacityFactorPct / 100)) / 1000;
    const rawWindTwh = (windGw * hoursPerYear * (params.windCapacityFactorPct / 100)) / 1000;

    // Storage improves utilization of variable renewables
    const dailyDemandGwh = (demandTwh * 1000) / 365;
    const storageHoursCoverage = params.batteryStorageGwh / Math.max(1, dailyDemandGwh / 24);
    const integrationCap = Math.min(0.98, 0.76 + 0.025 * Math.min(10, storageHoursCoverage));

    const usableCleanTwh = Math.min(demandTwh * integrationCap, rawSolarTwh + rawWindTwh);
    const ratio = rawSolarTwh + rawWindTwh > 0 ? usableCleanTwh / (rawSolarTwh + rawWindTwh) : 1;
    const solarTwh = rawSolarTwh * ratio;
    const windTwh = rawWindTwh * ratio;
    const fossilTwh = Math.max(0, demandTwh - usableCleanTwh);
    const renewableSharePct = (usableCleanTwh / Math.max(1, demandTwh)) * 100;

    // 1 TWh = 1e9 kWh; kg/kWh * 1e9 / 1e9 = MtCO2
    const avoidedMtCO2 = usableCleanTwh * params.fossilGridIntensityKgKwh;
    cumulativeAvoidedMt += avoidedMtCO2;

    // Learning-curve LCOE ($/MWh)
    const solarLcoe = 38 * Math.pow(0.982, i);
    const windLcoe = 44 * Math.pow(0.988, i);
    const fossilLcoe = 78 * Math.pow(1.012, i);
    const storageAdder = (params.batteryStorageGwh / Math.max(1, demandTwh)) * 18;
    const blendedLcoe =
      (solarTwh * solarLcoe + windTwh * windLcoe + fossilTwh * fossilLcoe) /
        Math.max(1, demandTwh) +
      storageAdder;

    series.push({
      year,
      demandTwh: round(demandTwh, 1),
      solarTwh: round(solarTwh, 1),
      windTwh: round(windTwh, 1),
      fossilTwh: round(fossilTwh, 1),
      renewableSharePct: round(renewableSharePct, 1),
      avoidedMtCO2: round(avoidedMtCO2, 1),
      blendedLcoeUsdMwh: round(blendedLcoe, 1),
    });
  }

  const last = series[series.length - 1];
  const rawMaxTwh =
    ((params.solarCapacityGw * params.solarCapacityFactorPct +
      params.windCapacityGw * params.windCapacityFactorPct) *
      8.76) /
    100;
  const curtailmentRiskPct =
    rawMaxTwh > last.demandTwh * 0.9
      ? clamp(((rawMaxTwh - last.demandTwh * 0.9) / rawMaxTwh) * 100 - params.batteryStorageGwh * 0.12, 0, 35)
      : 1.5;

  return {
    series,
    finalRenewableSharePct: last.renewableSharePct,
    cumulativeAvoidedGtCO2: round(cumulativeAvoidedMt / 1000, 2),
    curtailmentRiskPct: round(curtailmentRiskPct, 1),
    finalLcoeUsdMwh: last.blendedLcoeUsdMwh,
  };
}

/**
 * Module 11: Biodiversity & Ecosystem Impact Explorer
 * Species-Area Relationship S/S0 = (A/A0)^z + thermal & acidification vulnerability
 */
export interface BiomeBiodiversityResult {
  biome: string;
  habitatIntactPct: number;
  thermalSuitabilityPct: number;
  speciesRetentionPct: number;
  riskTier: 'Low' | 'Moderate' | 'High' | 'Critical';
  keyIndicator: string;
}

export function runBiodiversityModel(params: BiodiversityParams): {
  biomes: BiomeBiodiversityResult[];
  meanSpeciesIndex: number;
  atRiskBiomeCount: number;
} {
  const definitions = [
    { name: 'Tropical Coral Reefs', thermalThreshold: 1.4, thermalSlope: 46, phWeight: 95, z: 0.28, indicator: 'Calcification & bleaching frequency' },
    { name: 'Arctic Tundra & Sea Ice', thermalThreshold: 1.6, thermalSlope: 32, phWeight: 10, z: 0.24, indicator: 'Permafrost & sea-ice obligate fauna' },
    { name: 'Tropical Rainforest', thermalThreshold: 2.0, thermalSlope: 24, phWeight: 0, z: 0.3, indicator: 'Canopy endemic species richness' },
    { name: 'Alpine & Montane Meadows', thermalThreshold: 1.5, thermalSlope: 34, phWeight: 0, z: 0.27, indicator: 'Upslope range contraction' },
    { name: 'Temperate Broadleaf Forest', thermalThreshold: 2.4, thermalSlope: 18, phWeight: 0, z: 0.22, indicator: 'Phenological mismatch & migration' },
    { name: 'Coastal Wetlands & Mangroves', thermalThreshold: 1.9, thermalSlope: 22, phWeight: 25, z: 0.26, indicator: 'Estuarine salinity & tidal nursery area' },
  ];

  const effectiveHabitatLoss =
    params.habitatLossPct * (1 - 0.55 * (params.conservationProtectionPct / 100));

  const biomes: BiomeBiodiversityResult[] = definitions.map((b) => {
    const intactFrac = clamp(1 - effectiveHabitatLoss / 100, 0.1, 1);
    const sarRetention = Math.pow(intactFrac, b.z) * 100;

    const excessTemp = Math.max(0, params.warmingC - b.thermalThreshold * 0.65);
    const thermalLoss = clamp(excessTemp * b.thermalSlope * 0.72, 0, 88);
    const phLoss = clamp(params.oceanPhDrop * b.phWeight, 0, 45);
    const thermalSuitabilityPct = clamp(100 - thermalLoss - phLoss, 8, 100);

    const speciesRetentionPct = clamp((sarRetention * thermalSuitabilityPct) / 100, 6, 100);

    let riskTier: BiomeBiodiversityResult['riskTier'] = 'Low';
    if (speciesRetentionPct < 45) riskTier = 'Critical';
    else if (speciesRetentionPct < 65) riskTier = 'High';
    else if (speciesRetentionPct < 82) riskTier = 'Moderate';

    return {
      biome: b.name,
      habitatIntactPct: round(intactFrac * 100, 1),
      thermalSuitabilityPct: round(thermalSuitabilityPct, 1),
      speciesRetentionPct: round(speciesRetentionPct, 1),
      riskTier,
      keyIndicator: b.indicator,
    };
  });

  const meanSpeciesIndex = round(
    biomes.reduce((acc, b) => acc + b.speciesRetentionPct, 0) / biomes.length,
    1
  );
  const atRiskBiomeCount = biomes.filter(
    (b) => b.riskTier === 'High' || b.riskTier === 'Critical'
  ).length;

  return { biomes, meanSpeciesIndex, atRiskBiomeCount };
}

/**
 * Module 14: Multi-Hazard Climate Risk Assessment
 */
export interface HazardScore {
  hazard: string;
  exposureIndex: number; // 0-100
  mitigatedIndex: number; // 0-100 after adaptation
  level: 'Low' | 'Moderate' | 'Elevated' | 'Severe';
  primaryDriver: string;
}

export function runClimateRiskAssessment(params: RiskAssessmentParams): {
  hazards: HazardScore[];
  compositeUnmitigated: number;
  compositeMitigated: number;
  extremeHeatDaysPerYear: number;
} {
  const adaptFactor = 1 - (params.adaptationInvestmentPct / 100) * 0.45;
  const urbanBoost = 0.75 + 0.5 * params.urbanDensityIndex;

  const rawHeat = clamp((params.warmingC - 0.6) * 29 * urbanBoost, 8, 98);
  const rawDrought = clamp(
    (params.warmingC * 22 + Math.max(0, -params.precipitationShiftPct) * 2.1),
    6,
    96
  );
  const rawFlood = clamp(
    (params.warmingC * 16 + Math.max(0, params.precipitationShiftPct) * 1.9) * urbanBoost,
    8,
    95
  );
  const rawCoastal = clamp(params.seaLevelRiseM * 78 + params.warmingC * 9, 5, 99);
  const rawWildfire = clamp(
    params.warmingC * 24 + Math.max(0, -params.precipitationShiftPct) * 1.4,
    8,
    97
  );

  const classify = (score: number): HazardScore['level'] => {
    if (score >= 75) return 'Severe';
    if (score >= 52) return 'Elevated';
    if (score >= 30) return 'Moderate';
    return 'Low';
  };

  const items = [
    { hazard: 'Extreme Heat Stress', raw: rawHeat, driver: 'Wet-bulb & urban heat island amplification' },
    { hazard: 'Agricultural Drought', raw: rawDrought, driver: 'Evaporative demand & soil moisture deficit' },
    { hazard: 'Inland Pluvial Flooding', raw: rawFlood, driver: 'Clausius-Clapeyron extreme rainfall runoff' },
    { hazard: 'Coastal Surge & Inundation', raw: rawCoastal, driver: 'Mean sea-level rise + storm tide' },
    { hazard: 'Wildfire Weather Exposure', raw: rawWildfire, driver: 'Vapor pressure deficit & dry-season length' },
  ];

  const hazards: HazardScore[] = items.map((item) => {
    const mitigated = clamp(item.raw * adaptFactor, 4, 96);
    return {
      hazard: item.hazard,
      exposureIndex: round(item.raw, 1),
      mitigatedIndex: round(mitigated, 1),
      level: classify(mitigated),
      primaryDriver: item.driver,
    };
  });

  const compositeUnmitigated = round(
    hazards.reduce((s, h) => s + h.exposureIndex, 0) / hazards.length,
    1
  );
  const compositeMitigated = round(
    hazards.reduce((s, h) => s + h.mitigatedIndex, 0) / hazards.length,
    1
  );
  const extremeHeatDaysPerYear = Math.round(
    clamp(6 + Math.pow(Math.max(0, params.warmingC), 2.15) * 9.5 * urbanBoost, 4, 145)
  );

  return {
    hazards,
    compositeUnmitigated,
    compositeMitigated,
    extremeHeatDaysPerYear,
  };
}

/**
 * Statistical Analysis Toolkit: OLS Linear Regression, Exponential Fit, Moving Averages, Z-Score Anomalies
 */
export function computeLinearRegression(xs: number[], ys: number[]): LinearRegressionResult {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) {
    return { slope: 0, intercept: 0, rSquared: 0, standardError: 0, trendPerDecade: 0 };
  }

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;
  const rSquared = sxx > 0 && syy > 0 ? (sxy * sxy) / (sxx * syy) : 0;

  let sse = 0;
  for (let i = 0; i < n; i++) {
    const resid = ys[i] - (slope * xs[i] + intercept);
    sse += resid * resid;
  }
  const standardError = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;

  return {
    slope: round(slope, 5),
    intercept: round(intercept, 4),
    rSquared: round(rSquared, 4),
    standardError: round(standardError, 4),
    trendPerDecade: round(slope * 10, 4),
  };
}

export function computeSummaryStatistics(values: number[]): SummaryStatistics {
  if (values.length === 0) {
    return { count: 0, mean: 0, median: 0, stdDev: 0, min: 0, max: 0, p10: 0, p90: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
  const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
  const p10 = sorted[Math.floor(0.1 * (n - 1))];
  const p90 = sorted[Math.floor(0.9 * (n - 1))];

  return {
    count: n,
    mean: round(mean, 3),
    median: round(median, 3),
    stdDev: round(Math.sqrt(variance), 3),
    min: round(sorted[0], 3),
    max: round(sorted[n - 1], 3),
    p10: round(p10, 3),
    p90: round(p90, 3),
  };
}

export function computeMovingAverage(values: number[], windowSize: number): (number | null)[] {
  const w = Math.max(1, Math.round(windowSize));
  return values.map((_, idx) => {
    if (idx < w - 1) return null;
    let sum = 0;
    for (let j = idx - w + 1; j <= idx; j++) sum += values[j];
    return round(sum / w, 3);
  });
}

export function detectAnomalies(
  values: number[],
  zThreshold = 1.8
): { index: number; value: number; zScore: number }[] {
  if (!Number.isFinite(zThreshold) || zThreshold <= 0) {
    throw new Error(`zThreshold must be a positive finite number (received ${zThreshold}).`);
  }
  const stats = computeSummaryStatistics(values);
  if (stats.stdDev < 1e-9) return [];
  const anomalies: { index: number; value: number; zScore: number }[] = [];
  values.forEach((v, idx) => {
    const z = (v - stats.mean) / stats.stdDev;
    if (Math.abs(z) >= zThreshold) {
      anomalies.push({ index: idx, value: round(v, 3), zScore: round(z, 2) });
    }
  });
  return anomalies;
}

export function round(val: number, decimals = 2): number {
  const f = Math.pow(10, decimals);
  const rounded = Math.round(val * f) / f;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export interface TwoBoxConservationReport {
  conserved: boolean;
  actualOhcDeltaZJ: number;
  expectedFluxIntegralZJ: number;
  discrepancyZJ: number;
  surfaceAboveDeep: boolean;
}

export function checkTwoBoxEnergyConservation(
  series: TwoBoxStep[],
  ecsCelsius: number
): TwoBoxConservationReport {
  if (series.length < 2) {
    return {
      conserved: true,
      actualOhcDeltaZJ: 0,
      expectedFluxIntegralZJ: 0,
      discrepancyZJ: 0,
      surfaceAboveDeep: true,
    };
  }
  const lambda = PHYSICAL_CONSTANTS.FORCING_2X_CO2_WM2 / Math.max(1.0, ecsCelsius);
  let integralWm2Yr = 0;
  for (let i = 0; i < series.length - 1; i++) {
    const avgTs = 0.5 * (series[i].surfaceTempC + series[i + 1].surfaceTempC);
    integralWm2Yr += series[i].forcingWm2 - lambda * avgTs;
  }
  const expectedFluxIntegralZJ = round(integralWm2Yr * PHYSICAL_CONSTANTS.W_YR_M2_TO_ZJ, 1);
  const actualOhcDeltaZJ = round(
    series[series.length - 1].oceanHeatZJ - series[0].oceanHeatZJ,
    1
  );
  const discrepancyZJ = round(Math.abs(actualOhcDeltaZJ - expectedFluxIntegralZJ), 2);
  const surfaceAboveDeep = series.every((pt) => pt.surfaceTempC >= pt.deepOceanTempC);
  return {
    conserved: discrepancyZJ <= 10.0 && surfaceAboveDeep,
    actualOhcDeltaZJ,
    expectedFluxIntegralZJ,
    discrepancyZJ,
    surfaceAboveDeep,
  };
}

export interface SensitivityRunSummary {
  ecsCelsius: number;
  finalSurfaceTempC: number;
  finalOceanHeatZJ: number;
  monotonic: boolean;
}

export function runClimateSensitivityEnvelope(
  params: GreenhouseParams,
  ecsValues: number[] = [1.5, 3.0, 4.5]
): {
  runs: SensitivityRunSummary[];
  monotonicWithEcs: boolean;
  spreadC: number;
} {
  const sortedEcs = [...ecsValues].sort((a, b) => a - b);
  const runs: SensitivityRunSummary[] = sortedEcs.map((ecs) => {
    const sim = runTwoBoxGreenhouseSimulation({ ...params, ecsCelsius: ecs });
    const last = sim.series[sim.series.length - 1];
    const monotonic = sim.series.every((pt, idx) => idx === 0 || pt.surfaceTempC >= sim.series[idx - 1].surfaceTempC - 1e-3);
    return {
      ecsCelsius: ecs,
      finalSurfaceTempC: last.surfaceTempC,
      finalOceanHeatZJ: last.oceanHeatZJ,
      monotonic,
    };
  });
  let monotonicWithEcs = true;
  for (let i = 1; i < runs.length; i++) {
    if (runs[i].finalSurfaceTempC < runs[i - 1].finalSurfaceTempC) {
      monotonicWithEcs = false;
    }
  }
  const spreadC =
    runs.length >= 2 ? round(runs[runs.length - 1].finalSurfaceTempC - runs[0].finalSurfaceTempC, 3) : 0;
  return { runs, monotonicWithEcs, spreadC };
}

export const BERN_CARBON_POOL_FRACTIONS = [0.2173, 0.224, 0.2824, 0.2763] as const;

export function verifyBernCarbonMassBalance(scenario: ScenarioParameters): {
  fractionSum: number;
  fractionsValid: boolean;
  netAtmosphericGainPpm: number;
  cumulativeEmittedPpm: number;
  airborneFraction: number;
  massConserved: boolean;
} {
  const fractionSum = round(
    BERN_CARBON_POOL_FRACTIONS.reduce((acc, v) => acc + v, 0),
    6
  );
  const fractionsValid = Math.abs(fractionSum - 1.0) <= 1e-6;
  const result = runIntegratedScenario(scenario);
  const startCo2 = result.timeline[0].co2Ppm;
  const endCo2 = result.timeline[result.timeline.length - 1].co2Ppm;
  const netAtmosphericGainPpm = round(endCo2 - startCo2, 2);
  const cumulativeEmittedPpm = round(
    result.cumulativeEmissionsGtCO2 / PHYSICAL_CONSTANTS.GTCO2_PER_PPM,
    2
  );
  const airborneFraction =
    cumulativeEmittedPpm > 1e-6 ? round(netAtmosphericGainPpm / cumulativeEmittedPpm, 4) : 0;
  const massConserved =
    fractionsValid &&
    result.timeline.every((pt) => pt.co2Ppm >= PHYSICAL_CONSTANTS.CO2_PREINDUSTRIAL_PPM) &&
    netAtmosphericGainPpm <= cumulativeEmittedPpm + 1.0;

  return {
    fractionSum,
    fractionsValid,
    netAtmosphericGainPpm,
    cumulativeEmittedPpm,
    airborneFraction,
    massConserved,
  };
}

export function checkScenarioTimestepStability(scenario: ScenarioParameters): {
  stable: boolean;
  maxAnnualTempStepC: number;
  maxAnnualCo2StepPpm: number;
  allFinite: boolean;
} {
  const res = runIntegratedScenario(scenario);
  let maxAnnualTempStepC = 0;
  let maxAnnualCo2StepPpm = 0;
  for (let i = 1; i < res.timeline.length; i++) {
    maxAnnualTempStepC = Math.max(
      maxAnnualTempStepC,
      Math.abs(res.timeline[i].tempAnomalyC - res.timeline[i - 1].tempAnomalyC)
    );
    maxAnnualCo2StepPpm = Math.max(
      maxAnnualCo2StepPpm,
      Math.abs(res.timeline[i].co2Ppm - res.timeline[i - 1].co2Ppm)
    );
  }
  const allFinite = res.timeline.every(
    (pt) => Number.isFinite(pt.tempAnomalyC) && Number.isFinite(pt.co2Ppm) && Number.isFinite(pt.seaLevelRiseM)
  );
  return {
    stable: allFinite && maxAnnualTempStepC < 0.25 && maxAnnualCo2StepPpm < 15.0,
    maxAnnualTempStepC: round(maxAnnualTempStepC, 4),
    maxAnnualCo2StepPpm: round(maxAnnualCo2StepPpm, 3),
    allFinite,
  };
}

export interface ConfidenceIntervalEstimate {
  estimate: number;
  marginOfError: number;
  low: number;
  high: number;
  n: number;
}

export function computeMeanConfidenceInterval95(values: number[]): ConfidenceIntervalEstimate {
  const n = values.length;
  if (n === 0) {
    return { estimate: 0, marginOfError: 0, low: 0, high: 0, n: 0 };
  }
  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (n === 1) {
    return { estimate: round(mean, 4), marginOfError: 0, low: round(mean, 4), high: round(mean, 4), n: 1 };
  }
  const sampleVar = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);
  const se = Math.sqrt(sampleVar / n);
  const tCrit = n >= 30 ? 1.96 : 2.2;
  const moe = tCrit * se;
  return {
    estimate: round(mean, 4),
    marginOfError: round(moe, 4),
    low: round(mean - moe, 4),
    high: round(mean + moe, 4),
    n,
  };
}

export const STANDARD_BENCHMARK_SCENARIOS: ScenarioParameters[] = [
  {
    id: 'bench-low-transition',
    name: 'Benchmark Clean Transition',
    description: 'Rapid decarbonization benchmark pathway.',
    createdAt: '2026-01-01T00:00:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 37,
    emissionsGrowthRatePct: -1.8,
    renewableAdoptionRatePct: 90,
    deforestationRateMhaYr: -3.0,
    populationBillions2050: 9.1,
    ecsCelsius: 3.0,
    methaneReductionPct: 45,
    albedoShift: 0,
  },
  {
    id: 'bench-mid-policy',
    name: 'Benchmark Current Policy',
    description: 'Moderate transition benchmark pathway.',
    createdAt: '2026-01-01T00:00:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 38,
    emissionsGrowthRatePct: 0.4,
    renewableAdoptionRatePct: 58,
    deforestationRateMhaYr: 3.2,
    populationBillions2050: 9.7,
    ecsCelsius: 3.0,
    methaneReductionPct: 12,
    albedoShift: 0,
  },
  {
    id: 'bench-high-fossil',
    name: 'Benchmark High-Fossil',
    description: 'High fossil-expansion stress benchmark.',
    createdAt: '2026-01-01T00:00:00Z',
    startYear: 2025,
    durationYears: 75,
    baselineEmissionsGtCO2: 41,
    emissionsGrowthRatePct: 1.8,
    renewableAdoptionRatePct: 32,
    deforestationRateMhaYr: 6.5,
    populationBillions2050: 10.2,
    ecsCelsius: 3.0,
    methaneReductionPct: -10,
    albedoShift: 0,
  },
];

export function runBenchmarkScenarioSuite(): {
  orderedWarming: boolean;
  orderedCo2: boolean;
  results: Array<{ id: string; temp2100C: number; co22100Ppm: number; seaLevel2100M: number }>;
} {
  const results = STANDARD_BENCHMARK_SCENARIOS.map((scn) => {
    const out = runIntegratedScenario(scn);
    return {
      id: scn.id,
      temp2100C: out.temp2100C,
      co22100Ppm: out.co22100Ppm,
      seaLevel2100M: out.seaLevel2100M,
    };
  });
  const orderedWarming =
    results[0].temp2100C < results[1].temp2100C && results[1].temp2100C < results[2].temp2100C;
  const orderedCo2 =
    results[0].co22100Ppm < results[1].co22100Ppm && results[1].co22100Ppm < results[2].co22100Ppm;
  return { orderedWarming, orderedCo2, results };
}

export type MissingValueStrategy = 'drop' | 'zero' | 'linear_interpolate';

export function cleanNumericSeries(
  values: Array<number | null | undefined>,
  strategy: MissingValueStrategy = 'drop'
): { cleaned: number[]; missingCount: number } {
  const missingCount = values.filter((v) => v === null || v === undefined || !Number.isFinite(v)).length;
  if (strategy === 'drop') {
    return {
      cleaned: values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)),
      missingCount,
    };
  }
  if (strategy === 'zero') {
    return {
      cleaned: values.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)),
      missingCount,
    };
  }
  const out = values.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : Number.NaN));
  for (let i = 0; i < out.length; i++) {
    if (!Number.isFinite(out[i])) {
      let prevIdx = i - 1;
      while (prevIdx >= 0 && !Number.isFinite(out[prevIdx])) prevIdx--;
      let nextIdx = i + 1;
      while (nextIdx < out.length && !Number.isFinite(out[nextIdx])) nextIdx++;
      if (prevIdx >= 0 && nextIdx < out.length) {
        const frac = (i - prevIdx) / (nextIdx - prevIdx);
        out[i] = round(out[prevIdx] + frac * (out[nextIdx] - out[prevIdx]), 4);
      } else if (prevIdx >= 0) {
        out[i] = out[prevIdx];
      } else if (nextIdx < out.length) {
        out[i] = out[nextIdx];
      } else {
        out[i] = 0;
      }
    }
  }
  return { cleaned: out, missingCount };
}

export type TemperatureDisplayUnit = 'C' | 'K' | 'F';

export function convertTemperatureAnomalyDelta(
  deltaCelsius: number,
  targetUnit: TemperatureDisplayUnit
): number {
  if (!Number.isFinite(deltaCelsius)) {
    throw new Error(`Temperature anomaly must be finite (received ${deltaCelsius}).`);
  }
  if (targetUnit === 'F') {
    return round(deltaCelsius * 1.8, 3);
  }
  return round(deltaCelsius, 3);
}

export function rebaselineAnomalySeries(
  years: number[],
  values: number[],
  baselineStartYear: number,
  baselineEndYear: number
): { baselineMean: number; rebaselined: number[]; sampleCount: number } {
  const n = Math.min(years.length, values.length);
  const slice: number[] = [];
  for (let i = 0; i < n; i++) {
    if (years[i] >= baselineStartYear && years[i] <= baselineEndYear && Number.isFinite(values[i])) {
      slice.push(values[i]);
    }
  }
  if (slice.length === 0) {
    throw new Error(`No observations found inside baseline window ${baselineStartYear}-${baselineEndYear}.`);
  }
  const baselineMean = slice.reduce((a, b) => a + b, 0) / slice.length;
  const rebaselined = values.slice(0, n).map((v) => round(v - baselineMean, 3));
  return {
    baselineMean: round(baselineMean, 3),
    rebaselined,
    sampleCount: slice.length,
  };
}

export interface RegressionWithDiagnosticsResult extends LinearRegressionResult {
  slopeStandardError: number;
  trendPerDecadeCi95Low: number;
  trendPerDecadeCi95High: number;
  residualStdDev: number;
}

export function computeRegressionWithDiagnostics(
  xs: number[],
  ys: number[]
): RegressionWithDiagnosticsResult {
  const base = computeLinearRegression(xs, ys);
  const n = Math.min(xs.length, ys.length);
  if (n <= 2) {
    return {
      ...base,
      slopeStandardError: 0,
      trendPerDecadeCi95Low: base.trendPerDecade,
      trendPerDecadeCi95High: base.trendPerDecade,
      residualStdDev: 0,
    };
  }
  const meanX = xs.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const sxx = xs.slice(0, n).reduce((acc, x) => acc + Math.pow(x - meanX, 2), 0);
  const slopeSe = sxx > 0 ? base.standardError / Math.sqrt(sxx) : 0;
  const moeDecade = 1.96 * slopeSe * 10;
  return {
    ...base,
    slopeStandardError: round(slopeSe, 5),
    trendPerDecadeCi95Low: round(base.trendPerDecade - moeDecade, 4),
    trendPerDecadeCi95High: round(base.trendPerDecade + moeDecade, 4),
    residualStdDev: base.standardError,
  };
}

export function computeExponentialMovingAverage(values: number[], span: number): number[] {
  if (values.length === 0) return [];
  const safeSpan = Math.max(1, Math.round(span));
  const alpha = 2 / (safeSpan + 1);
  const out: number[] = [round(values[0], 3)];
  for (let i = 1; i < values.length; i++) {
    out.push(round(alpha * values[i] + (1 - alpha) * out[i - 1], 3));
  }
  return out;
}

export const GREENHOUSE_PARAMETER_METADATA: Record<
  keyof GreenhouseParams,
  { label: string; unit: string; min: number; max: number }
> = {
  co2Ppm: { label: 'Atmospheric CO2', unit: 'ppm', min: 280, max: 1200 },
  ch4Ppb: { label: 'Atmospheric CH4', unit: 'ppb', min: 722, max: 4000 },
  n2oPpb: { label: 'Atmospheric N2O', unit: 'ppb', min: 270, max: 450 },
  aerosolForcingWm2: { label: 'Aerosol Forcing', unit: 'W m^-2', min: -1.2, max: 0.2 },
  albedoDelta: { label: 'Surface Albedo Delta', unit: 'dimensionless', min: -0.01, max: 0.01 },
  ecsCelsius: { label: 'Equilibrium Climate Sensitivity', unit: 'degC', min: 1.5, max: 5.0 },
  horizonYears: { label: 'Simulation Horizon', unit: 'yr', min: 20, max: 150 },
};

export interface ForcingContributionItem {
  component: string;
  forcingWm2: number;
  absSharePct: number;
}

export function computeForcingContributionShares(
  breakdown: RadiativeForcingBreakdown
): ForcingContributionItem[] {
  const items = [
    { component: 'CO2', forcingWm2: breakdown.co2Wm2 },
    { component: 'CH4', forcingWm2: breakdown.ch4Wm2 },
    { component: 'N2O', forcingWm2: breakdown.n2oWm2 },
    { component: 'Aerosols', forcingWm2: breakdown.aerosolWm2 },
    { component: 'Albedo', forcingWm2: breakdown.albedoWm2 },
  ];
  const totalAbs = items.reduce((s, it) => s + Math.abs(it.forcingWm2), 0);
  return items.map((it) => ({
    component: it.component,
    forcingWm2: it.forcingWm2,
    absSharePct: totalAbs > 1e-9 ? round((Math.abs(it.forcingWm2) / totalAbs) * 100, 1) : 0,
  }));
}

export interface ScenarioPresetWithProvenance {
  presetId: string;
  label: string;
  provenanceNote: string;
  parameters: ScenarioParameters;
}

export const SCENARIO_PRESETS_WITH_PROVENANCE: ScenarioPresetWithProvenance[] = STANDARD_BENCHMARK_SCENARIOS.map(
  (scn) => ({
    presetId: scn.id,
    label: scn.name,
    provenanceNote: `Educational ClimateLab benchmark (${CLIMATE_MODEL_VERSION}); not an official IPCC SSP archive.`,
    parameters: { ...scn },
  })
);

export function cloneScenarioParameters(
  source: ScenarioParameters,
  newId: string,
  newName?: string
): ScenarioParameters {
  return {
    ...source,
    id: newId,
    name: newName || `${source.name} (Clone)`,
    createdAt: new Date().toISOString(),
  };
}

export function compareScenarioOutcomes(a: ScenarioParameters, b: ScenarioParameters): {
  deltaTemp2100C: number;
  deltaCo22100Ppm: number;
  deltaSeaLevel2100M: number;
  deltaCumulativeGtCO2: number;
} {
  const runA = runIntegratedScenario(a);
  const runB = runIntegratedScenario(b);
  return {
    deltaTemp2100C: round(runB.temp2100C - runA.temp2100C, 3),
    deltaCo22100Ppm: round(runB.co22100Ppm - runA.co22100Ppm, 1),
    deltaSeaLevel2100M: round(runB.seaLevel2100M - runA.seaLevel2100M, 3),
    deltaCumulativeGtCO2: round(runB.cumulativeEmissionsGtCO2 - runA.cumulativeEmissionsGtCO2, 0),
  };
}

export function validateScenarioHorizonConfig(startYear: number, durationYears: number): {
  valid: boolean;
  endYear: number;
  message?: string;
} {
  if (!Number.isFinite(startYear) || !Number.isFinite(durationYears)) {
    return { valid: false, endYear: startYear, message: 'Start year and duration must be finite numbers.' };
  }
  if (durationYears < 15 || durationYears > 125) {
    return { valid: false, endYear: startYear + durationYears, message: 'Duration must lie within 15-125 years.' };
  }
  return { valid: true, endYear: Math.round(startYear + durationYears) };
}

export function sweepScenarioNumericParameter(
  baseScenario: ScenarioParameters,
  parameter: 'ecsCelsius' | 'renewableAdoptionRatePct' | 'emissionsGrowthRatePct',
  values: number[]
): Array<{ value: number; temp2100C: number; co22100Ppm: number; seaLevel2100M: number }> {
  return values.map((val) => {
    const out = runIntegratedScenario({ ...baseScenario, [parameter]: val });
    return {
      value: val,
      temp2100C: out.temp2100C,
      co22100Ppm: out.co22100Ppm,
      seaLevel2100M: out.seaLevel2100M,
    };
  });
}

export interface ScenarioUncertaintyPoint {
  year: number;
  centralTempC: number;
  lowTempC: number;
  highTempC: number;
}

export function computeScenarioEcsUncertaintyBand(
  scenario: ScenarioParameters,
  lowEcs = 2.0,
  highEcs = 4.5
): ScenarioUncertaintyPoint[] {
  const lowRun = runIntegratedScenario({ ...scenario, ecsCelsius: lowEcs }).timeline;
  const midRun = runIntegratedScenario(scenario).timeline;
  const highRun = runIntegratedScenario({ ...scenario, ecsCelsius: highEcs }).timeline;
  return midRun.map((pt, idx) => ({
    year: pt.year,
    centralTempC: pt.tempAnomalyC,
    lowTempC: lowRun[idx]?.tempAnomalyC ?? pt.tempAnomalyC,
    highTempC: highRun[idx]?.tempAnomalyC ?? pt.tempAnomalyC,
  }));
}

const SCENARIO_RESULT_CACHE = new Map<string, ReturnType<typeof runIntegratedScenario>>();

export function runCachedIntegratedScenario(
  scenario: ScenarioParameters
): ReturnType<typeof runIntegratedScenario> & { cacheKey: string; cacheHit: boolean } {
  const cacheKey = computeDeterministicHash(scenario);
  const existing = SCENARIO_RESULT_CACHE.get(cacheKey);
  if (existing) {
    return { ...existing, cacheKey, cacheHit: true };
  }
  const computed = runIntegratedScenario(scenario);
  SCENARIO_RESULT_CACHE.set(cacheKey, computed);
  return { ...computed, cacheKey, cacheHit: false };
}

export function clearScenarioResultCache(): void {
  SCENARIO_RESULT_CACHE.clear();
}

export function buildScenarioReproducibilityPayload(scenario: ScenarioParameters) {
  return runWithReproducibilityEnvelope('integrated_scenario', scenario, (inp) =>
    runIntegratedScenario(inp)
  );
}

export const HOUSEHOLD_EMISSION_FACTORS = {
  naturalGasKgPerTherm: { value: 5.3, unit: 'kgCO2 / therm', source: 'EPA stationary combustion educational factor' },
  heatPumpResidualFraction: { value: 0.35, unit: 'dimensionless', source: 'Educational electrification approximation' },
  gasolineCarKgPerKm: { value: 0.192, unit: 'kgCO2 / km', source: 'Average passenger car benchmark' },
  hybridCarKgPerKm: { value: 0.115, unit: 'kgCO2 / km', source: 'Hybrid passenger car benchmark' },
  evKwhPerKm: { value: 0.16, unit: 'kWh / km', source: 'Battery EV efficiency benchmark' },
  publicTransitKgPerKm: { value: 0.045, unit: 'kgCO2 / km', source: 'Shared transit educational factor' },
  shortFlightKg: { value: 255, unit: 'kgCO2 / flight', source: 'Short-haul educational factor' },
  longFlightKg: { value: 1120, unit: 'kgCO2 / flight', source: 'Long-haul educational factor' },
} as const;

export interface CarbonFactorOverrides {
  gasolineKgPerKm?: number;
  naturalGasKgPerTherm?: number;
  evKwhPerKm?: number;
}

export function calculateCarbonFootprintWithOverrides(
  state: CarbonCalculatorState,
  overrides: CarbonFactorOverrides = {}
): CarbonFootprintReport {
  const base = calculateCarbonFootprint(state);
  const gasFactor = overrides.naturalGasKgPerTherm ?? HOUSEHOLD_EMISSION_FACTORS.naturalGasKgPerTherm.value;
  const carFactor = overrides.gasolineKgPerKm ?? HOUSEHOLD_EMISSION_FACTORS.gasolineCarKgPerKm.value;
  const evEff = overrides.evKwhPerKm ?? HOUSEHOLD_EMISSION_FACTORS.evKwhPerKm.value;

  const gasDeltaKg =
    state.naturalGasThermsPerMonth *
    12 *
    (gasFactor - HOUSEHOLD_EMISSION_FACTORS.naturalGasKgPerTherm.value) *
    (state.heatPumpConversion ? 0.35 : 1);
  let transportDeltaKg = 0;
  if (state.vehicleType === 'gasoline') {
    transportDeltaKg = state.carKmPerYear * (carFactor - HOUSEHOLD_EMISSION_FACTORS.gasolineCarKgPerKm.value);
  } else if (state.vehicleType === 'ev') {
    transportDeltaKg =
      state.carKmPerYear * (evEff - HOUSEHOLD_EMISSION_FACTORS.evKwhPerKm.value) * state.gridIntensityKgPerKwh;
  }
  const adjustedGrossTons = round(Math.max(0, base.grossTotalTons + (gasDeltaKg + transportDeltaKg) / 1000), 2);
  const adjustedNetTons = round(Math.max(0, adjustedGrossTons - base.renewableOffsetTons), 2);
  return {
    ...base,
    householdKg: round(Math.max(0, base.householdKg + gasDeltaKg), 1),
    transportKg: round(Math.max(0, base.transportKg + transportDeltaKg), 1),
    grossTotalTons: adjustedGrossTons,
    netTotalTons: adjustedNetTons,
  };
}

export function computeCarbonFootprintUncertainty(
  state: CarbonCalculatorState,
  relativeSpreadPct = 12
): UncertaintyInterval {
  if (!Number.isFinite(relativeSpreadPct) || relativeSpreadPct < 0 || relativeSpreadPct > 50) {
    throw new Error(`relativeSpreadPct must be between 0 and 50 (received ${relativeSpreadPct}).`);
  }
  const report = calculateCarbonFootprint(state);
  const f = relativeSpreadPct / 100;
  return buildUncertaintyInterval(
    report.netTotalTons,
    round(report.netTotalTons * (1 - f), 2),
    round(report.netTotalTons * (1 + f), 2),
    'tCO2e yr^-1',
    'emission_factor_spread'
  );
}

export function computeOceanHeatUptakeDiagnostics(params: OceanParams): {
  initialOhcZJ: number;
  finalOhcZJ: number;
  netUptakeZJ: number;
  meanAnnualUptakeZJYr: number;
} {
  const sim = runOceanSeaLevelSimulation(params);
  const first = sim.series[0];
  const last = sim.series[sim.series.length - 1];
  const netUptakeZJ = round(last.oceanHeatZJ - first.oceanHeatZJ, 1);
  return {
    initialOhcZJ: first.oceanHeatZJ,
    finalOhcZJ: last.oceanHeatZJ,
    netUptakeZJ,
    meanAnnualUptakeZJYr: round(netUptakeZJ / Math.max(1, sim.series.length - 1), 2),
  };
}

export function decomposeSeaLevelContributions2100(params: OceanParams): {
  total2100M: number;
  thermostericPct: number;
  glaciersPct: number;
  greenlandPct: number;
  antarcticaPct: number;
} {
  const sim = runOceanSeaLevelSimulation(params);
  const last = sim.series[sim.series.length - 1];
  const denom = Math.max(1e-6, last.totalRiseM);
  return {
    total2100M: last.totalRiseM,
    thermostericPct: round((last.thermostericM / denom) * 100, 1),
    glaciersPct: round((last.glaciersM / denom) * 100, 1),
    greenlandPct: round((last.greenlandM / denom) * 100, 1),
    antarcticaPct: round((last.antarcticaM / denom) * 100, 1),
  };
}

export function validateCoastalSurgeParams(params: OceanParams): InputValidationResult {
  const base = validateOceanInputs(params);
  const extra: ScientificDiagnostic[] = [];
  if (!Number.isFinite(params.stormSurgeMeters) || params.stormSurgeMeters < 0 || params.stormSurgeMeters > 12) {
    extra.push({
      code: 'OUT_OF_PHYSICAL_BOUNDS',
      severity: 'error',
      field: 'stormSurgeMeters',
      value: params.stormSurgeMeters,
      expectedRange: [0, 12],
      message: 'stormSurgeMeters must lie between 0 and 12 m.',
    });
  }
  const all = [...base.diagnostics, ...extra];
  return {
    valid: all.every((d) => d.severity !== 'error'),
    diagnostics: all,
    errors: all.filter((d) => d.severity === 'error'),
    warnings: all.filter((d) => d.severity === 'warning'),
  };
}

export function listPrecipitationRegimeProfiles(): Array<{
  region: PrecipitationParams['region'];
  label: string;
  warmingShiftPctPerC: number;
  weightSum: number;
}> {
  return (Object.keys(REGION_SEASONAL_PROFILES) as PrecipitationParams['region'][]).map((region) => {
    const p = REGION_SEASONAL_PROFILES[region];
    return {
      region,
      label: p.label,
      warmingShiftPctPerC: p.warmingShiftPctPerC,
      weightSum: round(p.weights.reduce((a, b) => a + b, 0), 4),
    };
  });
}

export function computeClausiusClapeyronScalingRange(
  warmingC: number,
  rateLowPctPerC = 6.0,
  rateHighPctPerC = 7.5
): UncertaintyInterval {
  if (!Number.isFinite(warmingC) || warmingC < 0) {
    throw new Error(`warmingC must be non-negative finite (received ${warmingC}).`);
  }
  const low = round((Math.pow(1 + rateLowPctPerC / 100, warmingC) - 1) * 100, 1);
  const central = round((Math.pow(1.07, warmingC) - 1) * 100, 1);
  const high = round((Math.pow(1 + rateHighPctPerC / 100, warmingC) - 1) * 100, 1);
  return buildUncertaintyInterval(central, low, high, '%', 'clausius_clapeyron_rate_bounds');
}

export function computeAnnualWaterBalanceDiagnostics(params: PrecipitationParams): {
  annualWaterBalanceMm: number;
  aridityRatioPToPet: number;
  speiProxy: number;
  droughtClassification: string;
} {
  const sim = runPrecipitationSimulation(params);
  const annualWaterBalanceMm = round(sim.annualProjectedMm - sim.annualPetMm, 1);
  const aridityRatioPToPet = round(sim.annualProjectedMm / Math.max(1, sim.annualPetMm), 3);
  return {
    annualWaterBalanceMm,
    aridityRatioPToPet,
    speiProxy: sim.droughtIndexSpei,
    droughtClassification: sim.droughtClassification,
  };
}

export const BIOME_CARBON_PROVENANCE_METADATA = (
  Object.keys(BIOME_CARBON_DENSITY_TC_HA) as DeforestationParams['biome'][]
).map((biome) => ({
  biome,
  label: BIOME_CARBON_DENSITY_TC_HA[biome].label,
  biomassDensityTcPerHa: BIOME_CARBON_DENSITY_TC_HA[biome].biomass,
  soilDensityTcPerHa: BIOME_CARBON_DENSITY_TC_HA[biome].soil,
  regrowthRatePerYr: BIOME_CARBON_DENSITY_TC_HA[biome].regrowthRate,
  unit: 'tC / ha',
  provenance: 'Illustrative biome-average educational carbon density parameters',
}));

export function validateForestCohortBalance(params: DeforestationParams): {
  valid: boolean;
  nonNegativeArea: boolean;
  nonNegativeCarbon: boolean;
  finalForestAreaMha: number;
} {
  const sim = runDeforestationSimulation(params);
  const nonNegativeArea = sim.series.every((pt) => pt.forestAreaMha >= 0);
  const nonNegativeCarbon = sim.series.every((pt) => pt.carbonStockGtC >= 0);
  const last = sim.series[sim.series.length - 1];
  return {
    valid: nonNegativeArea && nonNegativeCarbon,
    nonNegativeArea,
    nonNegativeCarbon,
    finalForestAreaMha: last.forestAreaMha,
  };
}

export function compareDeforestationScenarios(
  baseline: DeforestationParams,
  alternative: DeforestationParams
): {
  areaDifferenceMha: number;
  avoidedEmissionsGtCO2: number;
} {
  const baseRun = runDeforestationSimulation(baseline);
  const altRun = runDeforestationSimulation(alternative);
  return {
    areaDifferenceMha: round(altRun.netAreaChangeMha - baseRun.netAreaChangeMha, 2),
    avoidedEmissionsGtCO2: round(baseRun.netCarbonDeltaGtCO2 - altRun.netCarbonDeltaGtCO2, 2),
  };
}

export function verifyRenewableDispatchBalance(params: RenewableParams): {
  balanced: boolean;
  maxResidualTwh: number;
} {
  const sim = runRenewableSimulation(params);
  let maxResidualTwh = 0;
  for (const pt of sim.series) {
    const residual = Math.abs(pt.demandTwh - (pt.solarTwh + pt.windTwh + pt.fossilTwh));
    maxResidualTwh = Math.max(maxResidualTwh, residual);
  }
  return {
    balanced: maxResidualTwh <= 0.5,
    maxResidualTwh: round(maxResidualTwh, 3),
  };
}

export function computeStorageRoundTripLosses(
  batteryStorageGwh: number,
  usableCleanTwh: number,
  roundTripEfficiency = 0.88
): {
  cycledTwhEstimate: number;
  roundTripLossTwh: number;
  netDeliveredTwh: number;
} {
  if (!Number.isFinite(roundTripEfficiency) || roundTripEfficiency <= 0 || roundTripEfficiency > 1) {
    throw new Error(`roundTripEfficiency must lie in (0, 1] (received ${roundTripEfficiency}).`);
  }
  const annualStorageThroughputTwh = Math.min(usableCleanTwh * 0.35, (batteryStorageGwh * 365) / 1000);
  const roundTripLossTwh = annualStorageThroughputTwh * (1 - roundTripEfficiency);
  return {
    cycledTwhEstimate: round(annualStorageThroughputTwh, 2),
    roundTripLossTwh: round(roundTripLossTwh, 2),
    netDeliveredTwh: round(Math.max(0, usableCleanTwh - roundTripLossTwh), 2),
  };
}

export const RENEWABLE_LCOE_ASSUMPTIONS = {
  solarBaseUsdMwh: 38,
  solarAnnualLearningFactor: 0.982,
  windBaseUsdMwh: 44,
  windAnnualLearningFactor: 0.988,
  fossilBaseUsdMwh: 78,
  fossilAnnualEscalationFactor: 1.012,
  storageCostWeightUsdMwhPerRatio: 18,
  notes: 'Stylized learning-curve LCOE educational parameterization; varies strongly by region and WACC.',
} as const;

export function validateBiodiversityInputs(params: BiodiversityParams): InputValidationResult {
  const checks: Array<[string, number, ParameterBoundSpec]> = [
    ['warmingC', params.warmingC, { field: 'warmingC', unit: 'delta_degC', hardMin: 0, hardMax: 8, calibratedMin: 0.5, calibratedMax: 5 }],
    ['habitatLossPct', params.habitatLossPct, { field: 'habitatLossPct', unit: '%', hardMin: 0, hardMax: 100 }],
    ['conservationProtectionPct', params.conservationProtectionPct, { field: 'conservationProtectionPct', unit: '%', hardMin: 0, hardMax: 100 }],
    ['oceanPhDrop', params.oceanPhDrop, { field: 'oceanPhDrop', unit: 'pH', hardMin: 0, hardMax: 1.0 }],
  ];
  const diagnostics = checks
    .map(([field, val, bound]) => validateParameterBounds(field, val, bound))
    .filter((d): d is ScientificDiagnostic => d !== null);
  return summarizeValidation(diagnostics);
}

export function sweepBiodiversityThermalPhSensitivity(
  base: BiodiversityParams,
  warmingLevelsC: number[] = [1.5, 2.5, 3.5]
): Array<{ warmingC: number; meanSpeciesIndex: number; atRiskBiomeCount: number }> {
  return warmingLevelsC.map((w) => {
    const res = runBiodiversityModel({ ...base, warmingC: w });
    return {
      warmingC: w,
      meanSpeciesIndex: res.meanSpeciesIndex,
      atRiskBiomeCount: res.atRiskBiomeCount,
    };
  });
}

export function buildBiodiversityExportRows(params: BiodiversityParams): Array<{
  biome: string;
  habitatIntactPct: number;
  thermalSuitabilityPct: number;
  speciesRetentionPct: number;
  riskTier: string;
  warmingC: number;
  oceanPhDrop: number;
}> {
  const res = runBiodiversityModel(params);
  return res.biomes.map((b) => ({
    biome: b.biome,
    habitatIntactPct: b.habitatIntactPct,
    thermalSuitabilityPct: b.thermalSuitabilityPct,
    speciesRetentionPct: b.speciesRetentionPct,
    riskTier: b.riskTier,
    warmingC: params.warmingC,
    oceanPhDrop: params.oceanPhDrop,
  }));
}

export function validateRiskAssessmentInputs(params: RiskAssessmentParams): InputValidationResult {
  const checks: Array<[string, number, ParameterBoundSpec]> = [
    ['warmingC', params.warmingC, { field: 'warmingC', unit: 'delta_degC', hardMin: 0, hardMax: 8 }],
    ['seaLevelRiseM', params.seaLevelRiseM, { field: 'seaLevelRiseM', unit: 'm', hardMin: 0, hardMax: 5 }],
    ['precipitationShiftPct', params.precipitationShiftPct, { field: 'precipitationShiftPct', unit: '%', hardMin: -80, hardMax: 80 }],
    ['urbanDensityIndex', params.urbanDensityIndex, { field: 'urbanDensityIndex', unit: 'dimensionless', hardMin: 0.2, hardMax: 1.0 }],
    ['adaptationInvestmentPct', params.adaptationInvestmentPct, { field: 'adaptationInvestmentPct', unit: '%', hardMin: 0, hardMax: 100 }],
  ];
  const diagnostics = checks
    .map(([field, val, bound]) => validateParameterBounds(field, val, bound))
    .filter((d): d is ScientificDiagnostic => d !== null);
  return summarizeValidation(diagnostics);
}

export const HAZARD_WEIGHTING_METADATA = {
  scale: [0, 100] as const,
  weightingScheme: 'equal_arithmetic_mean',
  hazardCount: 5,
  weightPerHazard: 0.2,
  maxAdaptationReductionFraction: 0.45,
  disclaimer: 'Composite risk indices are educational normalized proxies (0-100), not actuarial loss probabilities.',
} as const;

export function evaluateCompoundHazardAmplification(params: RiskAssessmentParams): {
  compoundHotDryActive: boolean;
  compoundFloodSurgeActive: boolean;
  compoundMultiplier: number;
  adjustedCompositeMitigated: number;
} {
  const base = runClimateRiskAssessment(params);
  const heat = base.hazards.find((h) => h.hazard.includes('Heat'))?.mitigatedIndex ?? 0;
  const drought = base.hazards.find((h) => h.hazard.includes('Drought'))?.mitigatedIndex ?? 0;
  const flood = base.hazards.find((h) => h.hazard.includes('Flooding'))?.mitigatedIndex ?? 0;
  const coastal = base.hazards.find((h) => h.hazard.includes('Coastal'))?.mitigatedIndex ?? 0;

  const compoundHotDryActive = heat >= 50 && drought >= 50;
  const compoundFloodSurgeActive = flood >= 50 && coastal >= 50;
  const compoundMultiplier =
    1 + (compoundHotDryActive ? 0.08 : 0) + (compoundFloodSurgeActive ? 0.08 : 0);

  return {
    compoundHotDryActive,
    compoundFloodSurgeActive,
    compoundMultiplier: round(compoundMultiplier, 2),
    adjustedCompositeMitigated: round(clamp(base.compositeMitigated * compoundMultiplier, 0, 100), 1),
  };
}

export function computeAdaptationBenefitSummary(params: RiskAssessmentParams): {
  riskPointsAvoided: number;
  relativeReductionPct: number;
  residualRiskIndex: number;
  assumedEffectivenessCapPct: number;
} {
  const res = runClimateRiskAssessment(params);
  const riskPointsAvoided = round(res.compositeUnmitigated - res.compositeMitigated, 1);
  const relativeReductionPct =
    res.compositeUnmitigated > 0 ? round((riskPointsAvoided / res.compositeUnmitigated) * 100, 1) : 0;
  return {
    riskPointsAvoided,
    relativeReductionPct,
    residualRiskIndex: res.compositeMitigated,
    assumedEffectivenessCapPct: 45,
  };
}

export interface TornadoSensitivityBar {
  driver: string;
  lowOutcome: number;
  highOutcome: number;
  swing: number;
}

export function runRiskTornadoSensitivity(params: RiskAssessmentParams): TornadoSensitivityBar[] {
  const sweeps: Array<{ driver: string; low: RiskAssessmentParams; high: RiskAssessmentParams }> = [
    {
      driver: 'Global Warming (1.5 vs 3.5 degC)',
      low: { ...params, warmingC: 1.5 },
      high: { ...params, warmingC: 3.5 },
    },
    {
      driver: 'Sea-Level Rise (0.3 vs 1.1 m)',
      low: { ...params, seaLevelRiseM: 0.3 },
      high: { ...params, seaLevelRiseM: 1.1 },
    },
    {
      driver: 'Adaptation Investment (80% vs 10%)',
      low: { ...params, adaptationInvestmentPct: 80 },
      high: { ...params, adaptationInvestmentPct: 10 },
    },
    {
      driver: 'Urban Density Index (0.3 vs 0.95)',
      low: { ...params, urbanDensityIndex: 0.3 },
      high: { ...params, urbanDensityIndex: 0.95 },
    },
  ];
  return sweeps
    .map((s) => {
      const lowOutcome = runClimateRiskAssessment(s.low).compositeMitigated;
      const highOutcome = runClimateRiskAssessment(s.high).compositeMitigated;
      return {
        driver: s.driver,
        lowOutcome,
        highOutcome,
        swing: round(Math.abs(highOutcome - lowOutcome), 1),
      };
    })
    .sort((a, b) => b.swing - a.swing);
}

export function normalizeImpactIndicators(scenario: ScenarioParameters): {
  warmingC: QuantityWithUnit;
  seaLevelCm: QuantityWithUnit;
  cumulativeEmissionsGtCO2: QuantityWithUnit;
} {
  const out = runIntegratedScenario(scenario);
  return {
    warmingC: createQuantity(out.temp2100C, 'delta_degC'),
    seaLevelCm: createQuantity(round(out.seaLevel2100M * 100, 1), 'dimensionless'),
    cumulativeEmissionsGtCO2: createQuantity(out.cumulativeEmissionsGtCO2, 'GtCO2'),
  };
}

export function reconcileProjectEmissions(project: ClimateProject): {
  scenarioCumulativeGtCO2: number;
  renewablesAvoidedGtCO2: number;
  forestNetCarbonGtCO2: number;
  householdNetTonsYr: number;
} {
  const active =
    project.scenarios.find((s) => s.id === project.activeScenarioId) || project.scenarios[0];
  const scnOut = runIntegratedScenario(active);
  const renOut = runRenewableSimulation(project.renewables);
  const forestOut = runDeforestationSimulation(project.deforestation);
  const carbonOut = calculateCarbonFootprint(project.carbon);
  return {
    scenarioCumulativeGtCO2: scnOut.cumulativeEmissionsGtCO2,
    renewablesAvoidedGtCO2: renOut.cumulativeAvoidedGtCO2,
    forestNetCarbonGtCO2: forestOut.netCarbonDeltaGtCO2,
    householdNetTonsYr: carbonOut.netTotalTons,
  };
}

export function propagateRiskUncertaintyEnvelope(
  params: RiskAssessmentParams,
  warmingSpreadC = 0.5
): UncertaintyInterval {
  const spread = Math.max(0, warmingSpreadC);
  const low = runClimateRiskAssessment({ ...params, warmingC: Math.max(0, params.warmingC - spread) }).compositeMitigated;
  const central = runClimateRiskAssessment(params).compositeMitigated;
  const high = runClimateRiskAssessment({ ...params, warmingC: params.warmingC + spread }).compositeMitigated;
  return buildUncertaintyInterval(central, Math.min(low, central), Math.max(high, central), 'index_0_100', 'warming_spread_propagation');
}

export function rankHazardsByMitigatedRisk(params: RiskAssessmentParams): Array<
  HazardScore & { rank: number; adaptationDelta: number }
> {
  const res = runClimateRiskAssessment(params);
  return [...res.hazards]
    .sort((a, b) => b.mitigatedIndex - a.mitigatedIndex)
    .map((h, idx) => ({
      ...h,
      rank: idx + 1,
      adaptationDelta: round(h.exposureIndex - h.mitigatedIndex, 1),
    }));
}

export function generateRiskModelValidationReport(params: RiskAssessmentParams): {
  inputValid: boolean;
  adaptationMonotonic: boolean;
  warmingMonotonic: boolean;
  passed: boolean;
} {
  const inputValid = validateRiskAssessmentInputs(params).valid;
  const noAdapt = runClimateRiskAssessment({ ...params, adaptationInvestmentPct: 0 }).compositeMitigated;
  const fullAdapt = runClimateRiskAssessment({ ...params, adaptationInvestmentPct: 100 }).compositeMitigated;
  const cooler = runClimateRiskAssessment({ ...params, warmingC: 1.5 }).compositeUnmitigated;
  const hotter = runClimateRiskAssessment({ ...params, warmingC: 3.5 }).compositeUnmitigated;
  const adaptationMonotonic = fullAdapt <= noAdapt;
  const warmingMonotonic = hotter >= cooler;
  return {
    inputValid,
    adaptationMonotonic,
    warmingMonotonic,
    passed: inputValid && adaptationMonotonic && warmingMonotonic,
  };
}

export function buildDashboardCrossModuleSnapshot(project: ClimateProject): {
  activeScenarioName: string;
  temp2100C: number;
  co22100Ppm: number;
  seaLevel2100M: number;
  cleanGridSharePct: number;
  residualRiskIndex: number;
} {
  const active =
    project.scenarios.find((s) => s.id === project.activeScenarioId) || project.scenarios[0];
  const scn = runIntegratedScenario(active);
  const ocean = runOceanSeaLevelSimulation(project.ocean);
  const ren = runRenewableSimulation(project.renewables);
  const risk = runClimateRiskAssessment(project.risk);
  return {
    activeScenarioName: active.name,
    temp2100C: scn.temp2100C,
    co22100Ppm: scn.co22100Ppm,
    seaLevel2100M: ocean.total2100M,
    cleanGridSharePct: ren.finalRenewableSharePct,
    residualRiskIndex: risk.compositeMitigated,
  };
}

export function buildReportParameterAppendix(project: ClimateProject): {
  projectId: string;
  modelVersion: string;
  projectHash: string;
  scenarioCount: number;
  activeScenarioId: string;
} {
  return {
    projectId: project.id,
    modelVersion: CLIMATE_MODEL_VERSION,
    projectHash: computeDeterministicHash({
      scenarios: project.scenarios,
      greenhouse: project.greenhouse,
      carbon: project.carbon,
      ocean: project.ocean,
      precipitation: project.precipitation,
      deforestation: project.deforestation,
      renewables: project.renewables,
      biodiversity: project.biodiversity,
      risk: project.risk,
    }),
    scenarioCount: project.scenarios.length,
    activeScenarioId: project.activeScenarioId,
  };
}

export function validatePrintableReportReadiness(project: ClimateProject): {
  ready: boolean;
  missingFields: string[];
} {
  const missingFields: string[] = [];
  if (!project.notes.title.trim()) missingFields.push('notes.title');
  if (!project.notes.summary.trim()) missingFields.push('notes.summary');
  if (!project.notes.methodologyNotes.trim()) missingFields.push('notes.methodologyNotes');
  if (project.scenarios.length === 0) missingFields.push('scenarios');
  return { ready: missingFields.length === 0, missingFields };
}

export function validateReportExportBundle(project: ClimateProject): {
  validJson: boolean;
  scenarioRowsValid: boolean;
  appendixHash: string;
} {
  const serialized = JSON.stringify(project);
  const parsed = JSON.parse(serialized) as ClimateProject;
  const appendix = buildReportParameterAppendix(parsed);
  const scenarioRowsValid = parsed.scenarios.every((sc) => {
    const out = runIntegratedScenario(sc);
    return Number.isFinite(out.temp2100C) && Number.isFinite(out.co22100Ppm);
  });
  return {
    validJson: serialized.length > 0 && parsed.id === project.id,
    scenarioRowsValid,
    appendixHash: appendix.projectHash,
  };
}
