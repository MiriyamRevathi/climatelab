import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, FolderOpen, Plus, Save } from 'lucide-react';
import { ClimateProject, ModuleId } from '../types/climate';
import {
  calculateCarbonFootprint,
  runIntegratedScenario,
  runOceanSeaLevelSimulation,
  runRenewableSimulation,
} from '../engine/climateModels';
import {
  ActionButton,
  CHART_COLORS,
  MetricBlock,
  ModuleHeader,
  Panel,
} from '../components/ui/LabPrimitives';

interface DashboardModuleProps {
  project: ClimateProject;
  projects: ClimateProject[];
  onNavigate: (mod: ModuleId) => void;
  onSelectProject: (id: string) => void;
  onOpenProjectManager: () => void;
  onSaveProject: () => void;
}

export function DashboardModule({
  project,
  projects,
  onNavigate,
  onSelectProject,
  onOpenProjectManager,
  onSaveProject,
}: DashboardModuleProps) {
  const scenarioRuns = useMemo(() => {
    return project.scenarios.slice(0, 4).map((sc) => ({
      scenario: sc,
      result: runIntegratedScenario(sc),
    }));
  }, [project.scenarios]);

  const activeRun =
    scenarioRuns.find((r) => r.scenario.id === project.activeScenarioId) || scenarioRuns[0];

  const comparisonSeries = useMemo(() => {
    const baseTimeline = scenarioRuns[0]?.result.timeline || [];
    return baseTimeline
      .filter((_, idx) => idx % 5 === 0 || idx === baseTimeline.length - 1)
      .map((pt) => {
        const row: Record<string, number> = { year: pt.year };
        scenarioRuns.forEach((run, i) => {
          const match = run.result.timeline.find((p) => p.year === pt.year);
          if (match) {
            row[`temp_${i}`] = match.tempAnomalyC;
            row[`co2_${i}`] = match.co2Ppm;
          }
        });
        return row;
      });
  }, [scenarioRuns]);

  const oceanSummary = useMemo(() => runOceanSeaLevelSimulation(project.ocean), [project.ocean]);
  const carbonSummary = useMemo(() => calculateCarbonFootprint(project.carbon), [project.carbon]);
  const renewableSummary = useMemo(
    () => runRenewableSimulation(project.renewables),
    [project.renewables]
  );

  const linePalette = [
    CHART_COLORS.emerald,
    CHART_COLORS.lavender,
    CHART_COLORS.terracotta,
    CHART_COLORS.amber,
  ];

  const quickLabs: { id: ModuleId; name: string; summary: string; metric: string }[] = [
    {
      id: 'temperature',
      name: 'Global Temperature Explorer',
      summary: 'Synthetic 1880–2025 regional anomaly trends and OLS regression',
      metric: '+1.28 °C baseline',
    },
    {
      id: 'greenhouse',
      name: 'Greenhouse Gas Simulator',
      summary: 'Two-box radiative forcing model for CO₂, CH₄, N₂O, and albedo',
      metric: `${project.greenhouse.co2Ppm} ppm CO₂`,
    },
    {
      id: 'ocean',
      name: 'Ocean & Sea-Level Lab',
      summary: 'Thermosteric expansion, ice-sheet melt, and coastal surge exposure',
      metric: `+${oceanSummary.total2100M.toFixed(2)} m by 2100`,
    },
    {
      id: 'renewables',
      name: 'Renewable Energy Simulator',
      summary: 'Solar/wind capacity factors, storage buffering, and blended LCOE',
      metric: `${renewableSummary.finalRenewableSharePct}% clean grid`,
    },
    {
      id: 'carbon',
      name: 'Carbon Emissions Calculator',
      summary: 'Household, transport, diet, and industrial annual CO₂e accounting',
      metric: `${carbonSummary.netTotalTons} tCO₂e / yr`,
    },
    {
      id: 'reports',
      name: 'Research & Reports Studio',
      summary: 'Generate printable reports, export CSV tables, and archive JSON',
      metric: `${project.scenarios.length} scenarios`,
    },
  ];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Climate Research Overview"
        subtitle={`Active project: ${project.name} — ${project.description}`}
        dataLabel="Coupled Educational Simulation Workbench · Local JSON Workspace"
        actions={
          <>
            <ActionButton variant="secondary" onClick={onOpenProjectManager}>
              <FolderOpen className="w-3.5 h-3.5" />
              Manage Projects
            </ActionButton>
            <ActionButton variant="secondary" onClick={onSaveProject}>
              <Save className="w-3.5 h-3.5" />
              Save Snapshot
            </ActionButton>
            <ActionButton variant="primary" onClick={() => onNavigate('scenarios')}>
              <Plus className="w-3.5 h-3.5" />
              Scenario Builder
            </ActionButton>
          </>
        }
      />

      {/* Top 4 KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Projected 2100 Warming (${activeRun?.scenario.name})`}
          value={`+${activeRun?.result.temp2100C.toFixed(2)}`}
          unit="°C"
          delta={`Peak +${activeRun?.result.peakTempC.toFixed(2)} °C above pre-industrial`}
          tone={
            (activeRun?.result.temp2100C || 0) <= 2.0
              ? 'positive'
              : (activeRun?.result.temp2100C || 0) <= 2.8
              ? 'warning'
              : 'critical'
          }
        />
        <MetricBlock
          label="Atmospheric CO₂ Concentration (2100)"
          value={activeRun?.result.co22100Ppm.toFixed(0) || '424'}
          unit="ppm"
          delta={`${activeRun?.result.cumulativeEmissionsGtCO2.toLocaleString()} GtCO₂ cumulative`}
          tone="neutral"
        />
        <MetricBlock
          label="Ocean & Ice Sea-Level Rise (2100)"
          value={`+${oceanSummary.total2100M.toFixed(2)}`}
          unit="m"
          delta={
            oceanSummary.coastalExceedanceYear
              ? `Surge threshold crossed in ${oceanSummary.coastalExceedanceYear}`
              : `Margin +${oceanSummary.inundationMarginM} m below threshold`
          }
          tone={oceanSummary.coastalExceedanceYear ? 'warning' : 'positive'}
        />
        <MetricBlock
          label="Clean Grid Share (End of Horizon)"
          value={renewableSummary.finalRenewableSharePct.toFixed(1)}
          unit="%"
          delta={`${renewableSummary.cumulativeAvoidedGtCO2} GtCO₂ displaced · $${renewableSummary.finalLcoeUsdMwh}/MWh`}
          tone="positive"
        />
      </div>

      {/* Main Scenario Comparison + Recent Projects */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Panel
          className="xl:col-span-2"
          title="Multi-Scenario Warming Trajectories (2025–2100)"
          description="Coupled Bern carbon-cycle and two-box energy balance trajectories saved in the current project."
          actions={
            <ActionButton variant="subtle" onClick={() => onNavigate('scenarios')}>
              Configure Scenarios
              <ArrowRight className="w-3.5 h-3.5" />
            </ActionButton>
          }
        >
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={comparisonSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis
                  dataKey="year"
                  tick={{ fontSize: 11, fill: '#627069' }}
                  axisLine={{ stroke: '#DFD8EE' }}
                />
                <YAxis
                  unit="°C"
                  tick={{ fontSize: 11, fill: '#627069' }}
                  axisLine={{ stroke: '#DFD8EE' }}
                  domain={[0.8, 'auto']}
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
                {scenarioRuns.map((run, idx) => (
                  <Line
                    key={run.scenario.id}
                    type="monotone"
                    dataKey={`temp_${idx}`}
                    name={run.scenario.name}
                    stroke={linePalette[idx % linePalette.length]}
                    strokeWidth={run.scenario.id === project.activeScenarioId ? 3 : 2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Local JSON Projects"
          description="Stored in local project files with automatic backup recovery."
          actions={
            <ActionButton variant="subtle" onClick={onOpenProjectManager}>
              All Files
            </ActionButton>
          }
        >
          <div className="space-y-2.5">
            {projects.slice(0, 5).map((p) => {
              const active = p.id === project.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EDF5F0] dark:bg-[#192B22] border-[#B6D6C4] dark:border-[#2C5540]'
                      : 'bg-[#FAF9FC] dark:bg-[#141A17] border-[#E5DFF1] dark:border-[#26312C] hover:border-[#CFC5E6] dark:hover:border-[#394A42]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#1C2320] dark:text-[#ECF2EE] truncate">
                      {p.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#6D5B97] dark:text-[#B8A9E3] shrink-0">
                      {p.scenarios.length} scn
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6862] dark:text-[#96A69F] line-clamp-1 mt-0.5">
                    {p.description}
                  </p>
                  <div className="text-[11px] font-mono text-[#738079] dark:text-[#7E9088] mt-1">
                    {active ? 'Currently open' : `Updated ${new Date(p.updatedAt).toLocaleDateString()}`}
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>

      {/* Scenario Comparison Summary Table */}
      <Panel
        title="Scenario Comparison Matrix"
        description="End-of-horizon physical indicators computed by the coupled ClimateLab engine."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E5DFF1] dark:border-[#26312C] text-xs text-[#5B6862] dark:text-[#96A69F]">
                <th className="py-2.5 pr-4 font-medium">Scenario</th>
                <th className="py-2.5 px-3 font-medium text-right">2050 Renewables</th>
                <th className="py-2.5 px-3 font-medium text-right">ECS Assumption</th>
                <th className="py-2.5 px-3 font-medium text-right">2100 CO₂ (ppm)</th>
                <th className="py-2.5 px-3 font-medium text-right">2100 Temp (°C)</th>
                <th className="py-2.5 pl-3 font-medium text-right">Sea-Level Rise (m)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBF7] dark:divide-[#222C27]">
              {scenarioRuns.map(({ scenario, result }) => (
                <tr
                  key={scenario.id}
                  className="hover:bg-[#FAF9FC] dark:hover:bg-[#1C2420] transition-colors"
                >
                  <td className="py-2.5 pr-4 font-medium text-[#1C2320] dark:text-[#ECF2EE]">
                    {scenario.name}
                    {scenario.id === project.activeScenarioId && (
                      <span className="ml-2 text-xs font-normal text-[#1B4332] dark:text-[#34D399]">
                        · Active
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#3E4A44] dark:text-[#C4D1CA]">
                    {scenario.renewableAdoptionRatePct}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#3E4A44] dark:text-[#C4D1CA]">
                    {scenario.ecsCelsius.toFixed(1)} °C
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1C2320] dark:text-[#ECF2EE]">
                    {result.co22100Ppm.toFixed(0)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#1B4332] dark:text-[#34D399]">
                    +{result.temp2100C.toFixed(2)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#3E4A44] dark:text-[#C4D1CA]">
                    +{result.seaLevel2100M.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Direct Laboratory Access Grid */}
      <div>
        <h2 className="text-sm font-semibold text-[#2E3833] dark:text-[#D1DDD6] mb-3">
          Simulation Laboratories
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickLabs.map((lab) => (
            <button
              key={lab.id}
              type="button"
              onClick={() => onNavigate(lab.id)}
              className="group text-left bg-white dark:bg-[#171E1B] border border-[#E5DFF1] dark:border-[#26312C] hover:border-[#1B4332] dark:hover:border-[#34D399] rounded-xl p-4 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1C2320] dark:text-[#ECF2EE] group-hover:text-[#1B4332] dark:group-hover:text-[#34D399] transition-colors">
                  {lab.name}
                </h3>
                <ArrowRight className="w-4 h-4 text-[#6D5B97] dark:text-[#B8A9E3] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="text-xs text-[#5B6862] dark:text-[#96A69F] mt-1 leading-relaxed">
                {lab.summary}
              </p>
              <div className="mt-3 pt-2.5 border-t border-[#EFEBF7] dark:border-[#222C27] text-xs font-mono tabular-nums text-[#1B4332] dark:text-[#34D399]">
                {lab.metric}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
