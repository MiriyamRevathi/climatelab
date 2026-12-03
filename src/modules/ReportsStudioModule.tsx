import React, { useMemo } from 'react';
import { Download, FileJson, FileSpreadsheet, Printer } from 'lucide-react';
import { ClimateProject, ProjectNotes } from '../types/climate';
import {
  calculateCarbonFootprint,
  runBiodiversityModel,
  runClimateRiskAssessment,
  runDeforestationSimulation,
  runIntegratedScenario,
  runOceanSeaLevelSimulation,
  runRenewableSimulation,
  CLIMATE_MODEL_VERSION,
  getModelAssumptions,
  runTwoBoxGreenhouseSimulation,
} from '../engine/climateModels';
import { ActionButton, ModuleHeader, Panel } from '../components/ui/LabPrimitives';
import { exportObjectAsJson, exportRowsAsCsv } from '../utils/exportHelpers';

interface ReportsStudioModuleProps {
  project: ClimateProject;
  onChangeNotes: (notes: ProjectNotes) => void;
  onSaveProject: () => void;
}

export function ReportsStudioModule({
  project,
  onChangeNotes,
  onSaveProject,
}: ReportsStudioModuleProps) {
  const scenarioSummaries = useMemo(() => {
    return project.scenarios.map((sc) => {
      const res = runIntegratedScenario(sc);
      return {
        id: sc.id,
        name: sc.name,
        ecsC: sc.ecsCelsius,
        renewable2050Pct: sc.renewableAdoptionRatePct,
        deforestationMhaYr: sc.deforestationRateMhaYr,
        co22100Ppm: res.co22100Ppm,
        temp2100C: res.temp2100C,
        peakTempC: res.peakTempC,
        seaLevel2100M: res.seaLevel2100M,
        cumulativeGtCO2: res.cumulativeEmissionsGtCO2,
      };
    });
  }, [project.scenarios]);

  const greenhouse = useMemo(
    () => runTwoBoxGreenhouseSimulation(project.greenhouse),
    [project.greenhouse]
  );
  const ocean = useMemo(() => runOceanSeaLevelSimulation(project.ocean), [project.ocean]);
  const carbon = useMemo(() => calculateCarbonFootprint(project.carbon), [project.carbon]);
  const forest = useMemo(
    () => runDeforestationSimulation(project.deforestation),
    [project.deforestation]
  );
  const renewables = useMemo(
    () => runRenewableSimulation(project.renewables),
    [project.renewables]
  );
  const biodiversity = useMemo(
    () => runBiodiversityModel(project.biodiversity),
    [project.biodiversity]
  );
  const risk = useMemo(() => runClimateRiskAssessment(project.risk), [project.risk]);

  const updateNote = (patch: Partial<ProjectNotes>) =>
    onChangeNotes({ ...project.notes, ...patch });

  return (
    <div className="space-y-6">
      <div className="no-print">
        <ModuleHeader
          title="Research & Reports Studio"
          subtitle="Compile your active simulations into a printable scientific research report, export full scenario CSV tables, or archive complete project JSON bundles locally."
          dataLabel={`Report Composer · Project File: ${project.id}.json`}
          actions={
            <>
              <ActionButton
                variant="secondary"
                onClick={() =>
                  exportRowsAsCsv(
                    `${project.id}_scenarios_summary.csv`,
                    [
                      'id',
                      'name',
                      'ecsC',
                      'renewable2050Pct',
                      'deforestationMhaYr',
                      'co22100Ppm',
                      'temp2100C',
                      'peakTempC',
                      'seaLevel2100M',
                      'cumulativeGtCO2',
                    ],
                    scenarioSummaries
                  )
                }
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export Summary CSV
              </ActionButton>
              <ActionButton
                variant="secondary"
                onClick={() => exportObjectAsJson(`${project.id}.json`, project)}
              >
                <FileJson className="w-3.5 h-3.5" />
                Export Project JSON
              </ActionButton>
              <ActionButton variant="primary" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </ActionButton>
            </>
          }
        />
      </div>

      {/* Report Metadata Editor (hidden when printing) */}
      <Panel
        className="no-print space-y-4"
        title="Report Metadata & Researcher Notes"
        actions={
          <ActionButton variant="secondary" onClick={onSaveProject}>
            <Download className="w-3.5 h-3.5" />
            Save Notes to Project
          </ActionButton>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
              Report Title
            </label>
            <input
              type="text"
              value={project.notes.title}
              onChange={(e) => updateNote({ title: e.target.value })}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
              Lead Researcher
            </label>
            <input
              type="text"
              value={project.notes.author}
              onChange={(e) => updateNote({ author: e.target.value })}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
              Institution / Laboratory
            </label>
            <input
              type="text"
              value={project.notes.institution}
              onChange={(e) => updateNote({ institution: e.target.value })}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
              Executive Abstract
            </label>
            <textarea
              rows={3}
              value={project.notes.summary}
              onChange={(e) => updateNote({ summary: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
              Methodology & Caveats
            </label>
            <textarea
              rows={3}
              value={project.notes.methodologyNotes}
              onChange={(e) => updateNote({ methodologyNotes: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            />
          </div>
        </div>
      </Panel>

      {/* Printable Scientific Report Sheet */}
      <article className="bg-white dark:bg-[#171E1B] border border-[#E5DFF1] dark:border-[#26312C] rounded-xl p-8 space-y-6">
        <header className="border-b border-[#E5DFF1] dark:border-[#26312C] pb-5 space-y-2">
          <div className="text-xs font-mono text-[#6D5B97] dark:text-[#B8A9E3]">
            CLIMATELAB SCIENTIFIC SIMULATION REPORT · {new Date().toISOString().slice(0, 10)}
          </div>
          <h2 className="text-2xl font-bold text-[#1C2320] dark:text-[#ECF2EE]">
            {project.notes.title || project.name}
          </h2>
          <div className="text-xs text-[#5B6862] dark:text-[#96A69F] flex flex-wrap gap-3">
            <span>Author: {project.notes.author}</span>
            <span>·</span>
            <span>{project.notes.institution}</span>
            <span>·</span>
            <span className="font-mono">Project ID: {project.id}</span>
          </div>
        </header>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-[#1B4332] dark:text-[#34D399]">
            1. Executive Summary
          </h3>
          <p className="text-sm text-[#3E4A44] dark:text-[#C4D1CA] leading-relaxed">
            {project.notes.summary}
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1B4332] dark:text-[#34D399]">
            2. Coupled Climate Scenario Outcomes
          </h3>
          <p className="text-[11px] font-mono text-[#5B6862] dark:text-[#96A69F]">
            Table 1. Multi-scenario 2100 forcing, concentration, warming, and sea-level summary.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DFD8EE] dark:border-[#2C3933] text-[#5B6862] dark:text-[#96A69F]">
                  <th className="py-2 pr-3 font-medium">Scenario</th>
                  <th className="py-2 px-2 text-right font-medium">ECS (°C)</th>
                  <th className="py-2 px-2 text-right font-medium">2050 Ren (%)</th>
                  <th className="py-2 px-2 text-right font-medium">Cum. CO₂ (Gt)</th>
                  <th className="py-2 px-2 text-right font-medium">2100 CO₂ (ppm)</th>
                  <th className="py-2 px-2 text-right font-medium">2100 Temp (°C)</th>
                  <th className="py-2 pl-2 text-right font-medium">SLR (m)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEBF7] dark:divide-[#222C27]">
                {scenarioSummaries.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 font-medium text-[#1C2320] dark:text-[#ECF2EE]">
                      {s.name}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{s.ecsC.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{s.renewable2050Pct}%</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{s.cumulativeGtCO2.toLocaleString()}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">{s.co22100Ppm.toFixed(0)}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold">
                      +{s.temp2100C.toFixed(2)}
                    </td>
                    <td className="py-2 pl-2 text-right font-mono tabular-nums">+{s.seaLevel2100M.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1B4332] dark:text-[#34D399]">
            3. Laboratory Module Snapshot
          </h3>
          <p className="text-[11px] font-mono text-[#5B6862] dark:text-[#96A69F]">
            Table 2. Cross-laboratory snapshot metrics for the active project configuration.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-[#FAF9FC] dark:bg-[#131916] border border-[#E5DFF1] dark:border-[#26312C]">
              <div className="font-semibold text-[#1C2320] dark:text-[#ECF2EE]">Radiative Forcing & EBM</div>
              <div className="font-mono mt-1 text-[#3E4A44] dark:text-[#B8C7BF]">
                Net Forcing: {greenhouse.forcing.totalWm2} W/m² · Equilibrium: +{greenhouse.forcing.equilibriumWarmingC} °C
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#FAF9FC] dark:bg-[#131916] border border-[#E5DFF1] dark:border-[#26312C]">
              <div className="font-semibold text-[#1C2320] dark:text-[#ECF2EE]">Ocean & Coastal Sea Level</div>
              <div className="font-mono mt-1 text-[#3E4A44] dark:text-[#B8C7BF]">
                2100 SLR: +{ocean.total2100M.toFixed(2)} m · Surge Margin: {ocean.inundationMarginM >= 0 ? `+${ocean.inundationMarginM}` : ocean.inundationMarginM} m
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#FAF9FC] dark:bg-[#131916] border border-[#E5DFF1] dark:border-[#26312C]">
              <div className="font-semibold text-[#1C2320] dark:text-[#ECF2EE]">Carbon Ledger & Clean Grid</div>
              <div className="font-mono mt-1 text-[#3E4A44] dark:text-[#B8C7BF]">
                Footprint: {carbon.netTotalTons} tCO₂e/yr · Clean Grid: {renewables.finalRenewableSharePct}% (${renewables.finalLcoeUsdMwh}/MWh)
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#FAF9FC] dark:bg-[#131916] border border-[#E5DFF1] dark:border-[#26312C]">
              <div className="font-semibold text-[#1C2320] dark:text-[#ECF2EE]">Biosphere & Multi-Hazard Risk</div>
              <div className="font-mono mt-1 text-[#3E4A44] dark:text-[#B8C7BF]">
                Species Index: {biodiversity.meanSpeciesIndex}% · Land Flux: {forest.netCarbonDeltaGtCO2} GtCO₂ · Residual Risk: {risk.compositeMitigated}/100
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-1.5 pt-3 border-t border-[#E5DFF1] dark:border-[#26312C]">
          <h3 className="text-sm font-semibold text-[#1B4332] dark:text-[#34D399]">
            4. Scientific Methodology & Educational Scope
          </h3>
          <p className="text-xs text-[#5B6862] dark:text-[#96A69F] leading-relaxed">
            {project.notes.methodologyNotes}
          </p>
          <div className="text-[11px] font-mono text-[#6D5B97] dark:text-[#B8A9E3] pt-1">
            Engine Version: {CLIMATE_MODEL_VERSION} · Documented Assumptions: {getModelAssumptions().length}
          </div>
        </section>
      </article>
    </div>
  );
}
