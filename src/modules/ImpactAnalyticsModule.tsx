import React, { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ClimateProject } from '../types/climate';
import {
  runDeforestationSimulation,
  runIntegratedScenario,
  runRenewableSimulation,
} from '../engine/climateModels';
import {
  CHART_COLORS,
  ChartToolbar,
  MetricBlock,
  ModelAssumptionsPanel,
  ModuleHeader,
  Panel,
} from '../components/ui/LabPrimitives';
import { exportChartSvgFromElement, exportRowsAsCsv } from '../utils/exportHelpers';

interface ImpactAnalyticsModuleProps {
  project: ClimateProject;
}

export function ImpactAnalyticsModule({ project }: ImpactAnalyticsModuleProps) {
  const [sensitivityVar, setSensitivityVar] = useState<'ecs' | 'renewables' | 'deforestation'>('ecs');
  const chartRef = useRef<HTMLDivElement | null>(null);

  const activeScenario =
    project.scenarios.find((s) => s.id === project.activeScenarioId) || project.scenarios[0];

  const scenarioComparison = useMemo(() => {
    return project.scenarios.map((sc) => {
      const res = runIntegratedScenario(sc);
      return {
        name: sc.name,
        temp2100C: res.temp2100C,
        co22100Ppm: res.co22100Ppm,
        cumulativeGtCO2: res.cumulativeEmissionsGtCO2,
        seaLevelCm: Math.round(res.seaLevel2100M * 100),
      };
    });
  }, [project.scenarios]);

  // One-at-a-time sensitivity sweep on active scenario
  const sensitivitySweep = useMemo(() => {
    if (sensitivityVar === 'ecs') {
      return [1.8, 2.2, 2.6, 3.0, 3.5, 4.0, 4.5].map((ecs) => {
        const res = runIntegratedScenario({ ...activeScenario, ecsCelsius: ecs });
        return { param: `${ecs.toFixed(1)} °C`, temp2100C: res.temp2100C, seaLevelCm: Math.round(res.seaLevel2100M * 100) };
      });
    }
    if (sensitivityVar === 'renewables') {
      return [30, 45, 60, 75, 85, 95].map((ren) => {
        const res = runIntegratedScenario({ ...activeScenario, renewableAdoptionRatePct: ren });
        return { param: `${ren}%`, temp2100C: res.temp2100C, seaLevelCm: Math.round(res.seaLevel2100M * 100) };
      });
    }
    return [-8, -4, 0, 4, 8, 12].map((def) => {
      const res = runIntegratedScenario({ ...activeScenario, deforestationRateMhaYr: def });
      return { param: `${def >= 0 ? '+' : ''}${def} Mha/yr`, temp2100C: res.temp2100C, seaLevelCm: Math.round(res.seaLevel2100M * 100) };
    });
  }, [activeScenario, sensitivityVar]);

  const forestRun = useMemo(() => runDeforestationSimulation(project.deforestation), [project.deforestation]);
  const renewRun = useMemo(() => runRenewableSimulation(project.renewables), [project.renewables]);
  const activeRun = useMemo(() => runIntegratedScenario(activeScenario), [activeScenario]);

  const crossDomainSeries = useMemo(() => {
    return activeRun.timeline
      .filter((_, i) => i % 5 === 0)
      .map((pt) => ({
        year: pt.year,
        fossilGt: pt.emissionsGtCO2,
        landUseGt: pt.landUseGtCO2,
        renewableSharePct: pt.renewableSharePct,
      }));
  }, [activeRun.timeline]);

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Environmental Impact Analytics"
        subtitle="Cross-module quantitative synthesis pairing emissions trajectories, land-use carbon balances, clean-energy transitions, and one-at-a-time parameter sensitivity sweeps."
        dataLabel={`Cross-Domain Synthesis · Project: ${project.name}`}
        actions={
          <ChartToolbar
            onExportCsv={() =>
              exportRowsAsCsv(
                'environmental_impact_scenarios.csv',
                ['name', 'temp2100C', 'co22100Ppm', 'cumulativeGtCO2', 'seaLevelCm'],
                scenarioComparison as unknown as Record<string, string | number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'impact_sensitivity.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label="Active Pathway Cumulative CO₂"
          value={activeRun.cumulativeEmissionsGtCO2.toLocaleString()}
          unit="GtCO₂"
          delta={`${activeScenario.name} (2025–${activeScenario.startYear + activeScenario.durationYears})`}
        />
        <MetricBlock
          label="Forest Model Cumulative Flux"
          value={`${forestRun.netCarbonDeltaGtCO2 >= 0 ? '+' : ''}${forestRun.netCarbonDeltaGtCO2.toFixed(1)}`}
          unit="GtCO₂"
          delta={`${forestRun.biomeLabel} (${project.deforestation.horizonYears} yr)`}
          tone={forestRun.netCarbonDeltaGtCO2 <= 0 ? 'positive' : 'warning'}
        />
        <MetricBlock
          label="Clean Grid Displaced Carbon"
          value={renewRun.cumulativeAvoidedGtCO2.toFixed(2)}
          unit="GtCO₂"
          delta={`Final grid share ${renewRun.finalRenewableSharePct.toFixed(1)}%`}
          tone="positive"
        />
        <MetricBlock
          label="Scenario Warming Spread"
          value={(
            Math.max(...scenarioComparison.map((s) => s.temp2100C)) -
            Math.min(...scenarioComparison.map((s) => s.temp2100C))
          ).toFixed(2)}
          unit="°C"
          delta={`Across ${scenarioComparison.length} saved pathways`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Panel
          title="One-at-a-Time Parameter Sensitivity Sweep"
          description={`Varies one assumption in "${activeScenario.name}" while holding all other parameters constant.`}
          actions={
            <div className="flex items-center gap-1 p-1 bg-[#F3F0F8] dark:bg-[#1E2723] rounded-lg">
              {(
                [
                  { id: 'ecs', label: 'ECS (°C)' },
                  { id: 'renewables', label: 'Renewables' },
                  { id: 'deforestation', label: 'Land Use' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSensitivityVar(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    sensitivityVar === tab.id
                      ? 'bg-white dark:bg-[#2B3732] text-[#1B4332] dark:text-[#ECF2EE]'
                      : 'text-[#5B6862] dark:text-[#96A69F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          <div ref={chartRef} className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sensitivitySweep} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis dataKey="param" tick={{ fontSize: 11, fill: '#627069' }} />
                <YAxis yAxisId="temp" unit="°C" tick={{ fontSize: 11, fill: '#627069' }} />
                <YAxis
                  yAxisId="slr"
                  orientation="right"
                  unit=" cm"
                  tick={{ fontSize: 11, fill: '#6D5B97' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DFD8EE',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="temp2100C"
                  name="2100 Warming (°C)"
                  stroke={CHART_COLORS.forest}
                  strokeWidth={2.6}
                />
                <Line
                  yAxisId="slr"
                  type="monotone"
                  dataKey="seaLevelCm"
                  name="2100 Sea-Level Rise (cm)"
                  stroke={CHART_COLORS.lavender}
                  strokeWidth={2.2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Fossil vs. Land-Use Emissions & Renewable Share"
          description="Decomposition of annual emissions alongside clean energy expansion in the active scenario."
        >
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={crossDomainSeries} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                <YAxis unit=" Gt" tick={{ fontSize: 11, fill: '#627069' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DFD8EE',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="fossilGt" name="Fossil Emissions (GtCO₂)" fill={CHART_COLORS.sage} radius={[3, 3, 0, 0]} />
                <Bar dataKey="landUseGt" name="Land-Use Flux (GtCO₂)" fill={CHART_COLORS.amber} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Cross-Scenario Environmental Impact Matrix">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5DFF1] dark:border-[#26312C] text-xs text-[#5B6862] dark:text-[#96A69F]">
                <th className="py-2 pr-4 font-medium">Scenario</th>
                <th className="py-2 px-3 font-medium text-right">Cumulative Emissions (GtCO₂)</th>
                <th className="py-2 px-3 font-medium text-right">2100 CO₂ (ppm)</th>
                <th className="py-2 px-3 font-medium text-right">2100 Warming (°C)</th>
                <th className="py-2 pl-3 font-medium text-right">2100 Sea-Level Rise (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBF7] dark:divide-[#222C27]">
              {scenarioComparison.map((row) => (
                <tr key={row.name}>
                  <td className="py-2.5 pr-4 font-medium text-[#1C2320] dark:text-[#ECF2EE]">
                    {row.name}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.cumulativeGtCO2.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.co22100Ppm.toFixed(0)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#1B4332] dark:text-[#34D399]">
                    +{row.temp2100C.toFixed(2)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums">
                    +{row.seaLevelCm} cm
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'One-at-a-Time Sensitivity Response',
            formula: 'S_i = ΔY(θ_i) / Δθ_i | θ_(j≠i) fixed',
            units: 'output change per unit parameter perturbation',
          },
        ]}
        assumptions={[
          'Sensitivity analysis evaluates non-linear interactions across ECS, renewable penetration, and land-use change using the active scenario baseline.',
        ]}
      />
    </div>
  );
}
