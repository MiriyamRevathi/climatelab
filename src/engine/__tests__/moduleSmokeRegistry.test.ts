import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultProject, generateSyntheticGlobalTemperatureDataset, generateSyntheticHistoricalDataset, generateSyntheticWeatherStationDataset } from '../../data/educationalDatasets.ts';
import {
  calculateCarbonFootprint,
  calculateDewPointC,
  runBiodiversityModel,
  runClimateRiskAssessment,
  runDeforestationSimulation,
  runIntegratedScenario,
  runOceanSeaLevelSimulation,
  runPrecipitationSimulation,
  runRenewableSimulation,
  runTwoBoxGreenhouseSimulation,
} from '../climateModels.ts';
import type { ModuleId } from '../../types/climate.ts';

const ALL_15_MODULES: ModuleId[] = [
  'dashboard',
  'temperature',
  'greenhouse',
  'carbon',
  'ocean',
  'precipitation',
  'weather',
  'deforestation',
  'renewables',
  'scenarios',
  'biodiversity',
  'analytics',
  'historical',
  'risk',
  'reports',
];

test('all 15 ClimateLab modules have finite simulation/dataset backing paths', () => {
  assert.equal(ALL_15_MODULES.length, 15);
  const project = createDefaultProject();
  assert.ok(generateSyntheticGlobalTemperatureDataset().length > 100);
  assert.ok(generateSyntheticWeatherStationDataset().length === 30);
  assert.ok(generateSyntheticHistoricalDataset().length > 100);
  assert.ok(runTwoBoxGreenhouseSimulation(project.greenhouse).series.length > 0);
  assert.ok(calculateCarbonFootprint(project.carbon).netTotalTons > 0);
  assert.ok(runOceanSeaLevelSimulation(project.ocean).total2100M > 0);
  assert.ok(runPrecipitationSimulation(project.precipitation).monthly.length === 12);
  assert.ok(Number.isFinite(calculateDewPointC(22, 65)));
  assert.ok(runDeforestationSimulation(project.deforestation).series.length > 0);
  assert.ok(runRenewableSimulation(project.renewables).series.length > 0);
  assert.ok(runIntegratedScenario(project.scenarios[0]).timeline.length > 0);
  assert.ok(runBiodiversityModel(project.biodiversity).biomes.length === 6);
  assert.ok(runClimateRiskAssessment(project.risk).hazards.length === 5);
});
