import React, { useMemo, useRef, useState } from 'react';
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
import { Check, Plus, Trash2 } from 'lucide-react';
import { ScenarioParameters } from '../types/climate';
import { runIntegratedScenario, validateScenarioInputs } from '../engine/climateModels';
import {
  ActionButton,
  CHART_COLORS,
  ChartToolbar,
  MetricBlock,
  ModelAssumptionsPanel,
  ModuleHeader,
  Panel,
  ParameterSlider,
} from '../components/ui/LabPrimitives';
import { exportChartSvgFromElement, exportObjectAsJson, exportRowsAsCsv } from '../utils/exportHelpers';

interface ScenarioBuilderModuleProps {
  scenarios: ScenarioParameters[];
  activeScenarioId: string;
  onChangeScenarios: (scenarios: ScenarioParameters[], activeId: string) => void;
}

export function ScenarioBuilderModule({
  scenarios,
  activeScenarioId,
  onChangeScenarios,
}: ScenarioBuilderModuleProps) {
  const [selectedId, setSelectedId] = useState(activeScenarioId || scenarios[0]?.id);
  const [chartMetric, setChartMetric] = useState<'tempAnomalyC' | 'co2Ppm' | 'netEmissionsGtCO2'>(
    'tempAnomalyC'
  );
  const chartRef = useRef<HTMLDivElement | null>(null);

  const selected = scenarios.find((s) => s.id === selectedId) || scenarios[0];

  const runs = useMemo(
    () => scenarios.map((sc) => ({ sc, res: runIntegratedScenario(sc) })),
    [scenarios]
  );

  const selectedRun = runs.find((r) => r.sc.id === selected.id) || runs[0];
  const selectedValidation = useMemo(() => validateScenarioInputs(selected), [selected]);

  const mergedChart = useMemo(() => {
    const maxLen = Math.max(...runs.map((r) => r.res.timeline.length));
    const points: Record<string, number>[] = [];
    for (let i = 0; i < maxLen; i += 2) {
      const yr = runs[0].res.timeline[0].year + i;
      const row: Record<string, number> = { year: yr };
      runs.forEach((r, idx) => {
        const pt = r.res.timeline[Math.min(i, r.res.timeline.length - 1)];
        row[`sc_${idx}`] = pt[chartMetric];
      });
      points.push(row);
    }
    return points;
  }, [runs, chartMetric]);

  const updateSelected = (patch: Partial<ScenarioParameters>) => {
    const updated = scenarios.map((s) => (s.id === selected.id ? { ...s, ...patch } : s));
    onChangeScenarios(updated, activeScenarioId);
  };

  const handleCreateScenario = () => {
    const newId = `scn-${Date.now()}`;
    const copy: ScenarioParameters = {
      ...selected,
      id: newId,
      name: `Custom Pathway ${scenarios.length + 1}`,
      description: 'User-configured custom emissions and mitigation experiment.',
      createdAt: new Date().toISOString(),
    };
    const next = [...scenarios, copy];
    onChangeScenarios(next, newId);
    setSelectedId(newId);
  };

  const handleDeleteScenario = (id: string) => {
    if (scenarios.length <= 1) return;
    const next = scenarios.filter((s) => s.id !== id);
    const nextActive = activeScenarioId === id ? next[0].id : activeScenarioId;
    onChangeScenarios(next, nextActive);
    if (selectedId === id) setSelectedId(next[0].id);
  };

  const palette = [
    CHART_COLORS.emerald,
    CHART_COLORS.lavender,
    CHART_COLORS.terracotta,
    CHART_COLORS.amber,
    CHART_COLORS.forest,
  ];

  const metricLabel =
    chartMetric === 'tempAnomalyC'
      ? 'Global Warming Anomaly (°C)'
      : chartMetric === 'co2Ppm'
      ? 'Atmospheric CO₂ Concentration (ppm)'
      : 'Net Global CO₂ Emissions (GtCO₂/yr)';

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Climate Scenario Builder"
        subtitle="Design, save, and compare custom multi-decadal pathways by coupling emissions growth, renewable adoption, land-use flux, methane abatement, population, and climate sensitivity."
        dataLabel="Coupled Bern Carbon-Cycle + Two-Box Energy Balance Pathway Builder"
        actions={
          <>
            <ActionButton variant="primary" onClick={handleCreateScenario}>
              <Plus className="w-3.5 h-3.5" />
              New Scenario
            </ActionButton>
            <ActionButton
              variant="secondary"
              onClick={() => exportObjectAsJson(`${selected.id}.json`, selected)}
            >
              Export Scenario JSON
            </ActionButton>
            <ChartToolbar
              onExportCsv={() =>
                exportRowsAsCsv(
                  `scenario_${selected.id}.csv`,
                  ['year', 'emissionsGtCO2', 'landUseGtCO2', 'netEmissionsGtCO2', 'co2Ppm', 'tempAnomalyC', 'seaLevelRiseM', 'renewableSharePct'],
                  selectedRun.res.timeline as unknown as Record<string, number>[]
                )
              }
              onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'scenario_comparison.svg')}
            />
          </>
        }
      />

      {/* Saved Scenarios Selector Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {scenarios.map((sc) => {
          const isSelected = sc.id === selected.id;
          const isActive = sc.id === activeScenarioId;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSelectedId(sc.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer flex items-center gap-2 ${
                isSelected
                  ? 'bg-[#1B4332] text-white border-[#1B4332] dark:bg-[#10B981] dark:text-[#0B1712] dark:border-[#10B981]'
                  : 'bg-white dark:bg-[#171E1B] text-[#2E3833] dark:text-[#D1DDD6] border-[#DFD8EE] dark:border-[#2C3933] hover:border-[#6D5B97]'
              }`}
            >
              <span>{sc.name}</span>
              {isActive && <span className="opacity-80">· Primary</span>}
            </button>
          );
        })}
      </div>

      {selectedValidation.diagnostics.length > 0 && (
        <div className="px-4 py-2.5 rounded-lg text-xs bg-[#FDF6E7] text-[#7A4B00] border border-[#F0D9A8] dark:bg-[#2C2210] dark:text-[#FBBF24] dark:border-[#4D3B18]">
          {selectedValidation.diagnostics.map((d) => d.message).join(' · ')}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`End-of-Horizon Warming (${selected.startYear + selected.durationYears})`}
          value={`+${selectedRun.res.temp2100C.toFixed(2)}`}
          unit="°C"
          delta={`Peak warming +${selectedRun.res.peakTempC.toFixed(2)} °C`}
          tone={selectedRun.res.temp2100C <= 2.0 ? 'positive' : selectedRun.res.temp2100C <= 2.8 ? 'warning' : 'critical'}
        />
        <MetricBlock
          label="End-of-Horizon CO₂"
          value={selectedRun.res.co22100Ppm.toFixed(0)}
          unit="ppm"
          delta={`Cumulative ${selectedRun.res.cumulativeEmissionsGtCO2.toLocaleString()} GtCO₂`}
        />
        <MetricBlock
          label="Coupled Sea-Level Rise"
          value={`+${selectedRun.res.seaLevel2100M.toFixed(2)}`}
          unit="m"
          delta="Thermosteric + dynamic ice melt"
        />
        <MetricBlock
          label="Active Project Benchmark"
          value={selected.id === activeScenarioId ? 'Active' : 'Draft'}
          delta={
            selected.id === activeScenarioId
              ? 'Featured on Dashboard & Report'
              : 'Click "Set as Active" below'
          }
          tone={selected.id === activeScenarioId ? 'positive' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel
          className="xl:col-span-5 space-y-4"
          title="Scenario Configuration"
          actions={
            <div className="flex items-center gap-1.5">
              {selected.id !== activeScenarioId && (
                <ActionButton
                  variant="primary"
                  onClick={() => onChangeScenarios(scenarios, selected.id)}
                >
                  <Check className="w-3.5 h-3.5" />
                  Set Active
                </ActionButton>
              )}
              {scenarios.length > 1 && (
                <ActionButton variant="danger" onClick={() => handleDeleteScenario(selected.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </ActionButton>
              )}
            </div>
          }
        >
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
                Scenario Name
              </label>
              <input
                type="text"
                value={selected.name}
                onChange={(e) => updateSelected({ name: e.target.value })}
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
                Hypothesis Notes
              </label>
              <input
                type="text"
                value={selected.description}
                onChange={(e) => updateSelected({ description: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
              />
            </div>
          </div>

          <ParameterSlider
            label="Baseline Fossil Emissions Growth"
            value={selected.emissionsGrowthRatePct}
            min={-3.0}
            max={2.8}
            step={0.1}
            unit="%/yr"
            onChange={(v) => updateSelected({ emissionsGrowthRatePct: v })}
          />
          <ParameterSlider
            label="2050 Renewable Energy Share"
            value={selected.renewableAdoptionRatePct}
            min={25}
            max={96}
            step={1}
            unit="%"
            onChange={(v) => updateSelected({ renewableAdoptionRatePct: v })}
          />
          <ParameterSlider
            label="Net Deforestation Rate (neg = reforestation)"
            value={selected.deforestationRateMhaYr}
            min={-10}
            max={12}
            step={0.5}
            unit="Mha/yr"
            onChange={(v) => updateSelected({ deforestationRateMhaYr: v })}
          />
          <ParameterSlider
            label="2050 Global Population Assumption"
            value={selected.populationBillions2050}
            min={8.2}
            max={11.0}
            step={0.1}
            unit="B"
            onChange={(v) => updateSelected({ populationBillions2050: v })}
          />
          <ParameterSlider
            label="Methane (CH₄) Reduction by 2050"
            value={selected.methaneReductionPct}
            min={-25}
            max={65}
            step={5}
            unit="%"
            onChange={(v) => updateSelected({ methaneReductionPct: v })}
          />
          <ParameterSlider
            label="Equilibrium Climate Sensitivity (ECS)"
            value={selected.ecsCelsius}
            min={1.8}
            max={4.8}
            step={0.1}
            unit="°C"
            onChange={(v) => updateSelected({ ecsCelsius: v })}
          />
          <ParameterSlider
            label="Simulation Duration"
            value={selected.durationYears}
            min={25}
            max={125}
            step={5}
            unit="yr"
            onChange={(v) => updateSelected({ durationYears: v })}
          />
        </Panel>

        <Panel
          className="xl:col-span-7"
          title={`Comparative Pathway Chart — ${metricLabel}`}
          actions={
            <div className="flex items-center gap-1 p-1 bg-[#F3F0F8] dark:bg-[#1E2723] rounded-lg">
              {(
                [
                  { id: 'tempAnomalyC', label: 'Temp (°C)' },
                  { id: 'co2Ppm', label: 'CO₂ (ppm)' },
                  { id: 'netEmissionsGtCO2', label: 'Emissions' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartMetric(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    chartMetric === tab.id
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
          <div ref={chartRef} className="h-[440px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mergedChart} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                <YAxis tick={{ fontSize: 11, fill: '#627069' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DFD8EE',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {runs.map((r, idx) => (
                  <Line
                    key={r.sc.id}
                    type="monotone"
                    dataKey={`sc_${idx}`}
                    name={r.sc.name}
                    stroke={palette[idx % palette.length]}
                    strokeWidth={r.sc.id === selected.id ? 3.2 : 1.8}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Bern 4-Pool Atmospheric CO₂ Decay',
            formula: 'IRF(t) = 0.2173 + 0.224·e^(-t/394.4) + 0.2824·e^(-t/36.54) + 0.2763·e^(-t/4.304)',
            units: 'fraction remaining (1 ppm = 7.81 GtCO₂)',
          },
          {
            name: 'Logistic Renewable Adoption S-Curve',
            formula: 'R(t) = R₀ + (R_target - R₀) / (1 + e^(-0.14(t - 15)))',
            units: '% of power & energy grid',
          },
        ]}
        assumptions={[
          'All saved scenarios persist directly in your active project JSON file.',
          'Population scaling adjusts energy demand relative to the 8.1B 2025 baseline.',
        ]}
      />
    </div>
  );
}
