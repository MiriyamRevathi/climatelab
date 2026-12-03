import React, { useMemo, useRef } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DeforestationParams } from '../types/climate';
import { runDeforestationSimulation } from '../engine/climateModels';
import {
  CHART_COLORS,
  ChartToolbar,
  MetricBlock,
  ModelAssumptionsPanel,
  ModuleHeader,
  Panel,
  ParameterSlider,
} from '../components/ui/LabPrimitives';
import { exportChartSvgFromElement, exportRowsAsCsv } from '../utils/exportHelpers';

interface DeforestationModuleProps {
  params: DeforestationParams;
  onChange: (next: DeforestationParams) => void;
}

export function DeforestationModule({ params, onChange }: DeforestationModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const sim = useMemo(() => runDeforestationSimulation(params), [params]);
  const last = sim.series[sim.series.length - 1];

  const update = (patch: Partial<DeforestationParams>) => onChange({ ...params, ...patch });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Deforestation & Reforestation Simulator"
        subtitle="Model forest area trajectories, biome biomass carbon density, soil carbon retention, and Chapman-Richards cohort regrowth to quantify land-use carbon emissions or net sequestration."
        dataLabel="Biome Biomass & Chapman-Richards Regrowth Carbon Model"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                biome: 'tropical',
                initialForestAreaMha: 550,
                annualClearingMha: 4.2,
                annualReforestationMha: 1.8,
                horizonYears: 50,
                soilCarbonRetentionPct: 55,
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                `forest_simulation_${params.biome}.csv`,
                ['year', 'forestAreaMha', 'canopyCoverPct', 'carbonStockGtC', 'annualFluxGtCO2', 'cumulativeNetGtCO2'],
                sim.series as unknown as Record<string, number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'deforestation_carbon.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Final Forest Extent (${last.year})`}
          value={last.forestAreaMha.toFixed(1)}
          unit="Mha"
          delta={`${sim.netAreaChangeMha >= 0 ? '+' : ''}${sim.netAreaChangeMha.toFixed(1)} Mha (${last.canopyCoverPct}% of initial)`}
          tone={sim.netAreaChangeMha >= 0 ? 'positive' : 'warning'}
        />
        <MetricBlock
          label="Remaining Ecosystem Carbon Stock"
          value={last.carbonStockGtC.toFixed(1)}
          unit="GtC"
          delta={sim.biomeLabel}
        />
        <MetricBlock
          label="Cumulative Net Land-Use Flux"
          value={`${sim.netCarbonDeltaGtCO2 >= 0 ? '+' : ''}${sim.netCarbonDeltaGtCO2.toFixed(1)}`}
          unit="GtCO₂"
          delta={sim.netCarbonDeltaGtCO2 > 0 ? 'Net atmospheric CO₂ source' : 'Net atmospheric CO₂ sink'}
          tone={sim.netCarbonDeltaGtCO2 <= 0 ? 'positive' : 'critical'}
        />
        <MetricBlock
          label={`End-of-Horizon Annual Flux (${last.year})`}
          value={`${last.annualFluxGtCO2 >= 0 ? '+' : ''}${last.annualFluxGtCO2.toFixed(2)}`}
          unit="GtCO₂/yr"
          delta={last.annualFluxGtCO2 <= 0 ? 'Active net carbon drawdown' : 'Ongoing land-use emission'}
          tone={last.annualFluxGtCO2 <= 0 ? 'positive' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-4" title="Land-Use & Biome Parameters">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
              Forest Biome Type
            </label>
            <select
              value={params.biome}
              onChange={(e) =>
                update({ biome: e.target.value as DeforestationParams['biome'] })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            >
              <option value="tropical">Tropical Moist (210 tC/ha biomass, fast regrowth)</option>
              <option value="temperate">Temperate Broadleaf (135 tC/ha biomass)</option>
              <option value="boreal">Boreal Coniferous (72 tC/ha biomass, high soil C)</option>
            </select>
          </div>

          <ParameterSlider
            label="Initial Forest Area"
            value={params.initialForestAreaMha}
            min={50}
            max={1200}
            step={25}
            unit="Mha"
            onChange={(v) => update({ initialForestAreaMha: v })}
          />
          <ParameterSlider
            label="Annual Clearing / Deforestation"
            value={params.annualClearingMha}
            min={0}
            max={15}
            step={0.2}
            unit="Mha/yr"
            onChange={(v) => update({ annualClearingMha: v })}
          />
          <ParameterSlider
            label="Annual Reforestation / Restoration"
            value={params.annualReforestationMha}
            min={0}
            max={15}
            step={0.2}
            unit="Mha/yr"
            onChange={(v) => update({ annualReforestationMha: v })}
          />
          <ParameterSlider
            label="Post-Clearing Soil Carbon Retention"
            value={params.soilCarbonRetentionPct}
            min={20}
            max={85}
            step={5}
            unit="%"
            onChange={(v) => update({ soilCarbonRetentionPct: v })}
          />
          <ParameterSlider
            label="Simulation Horizon"
            value={params.horizonYears}
            min={15}
            max={100}
            step={5}
            unit="yr"
            onChange={(v) => update({ horizonYears: v })}
          />
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel
            title="Forest Area (Mha) & Total Carbon Stock (GtC)"
            description="Tracks mature stand loss alongside slow biological carbon accumulation in newly reforested cohorts."
          >
            <div ref={chartRef} className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sim.series} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis yAxisId="area" unit=" Mha" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis
                    yAxisId="carbon"
                    orientation="right"
                    unit=" GtC"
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
                  <Area
                    yAxisId="area"
                    type="monotone"
                    dataKey="forestAreaMha"
                    name="Total Forest Area (Mha)"
                    stroke={CHART_COLORS.forest}
                    fill={CHART_COLORS.sage}
                    fillOpacity={0.45}
                  />
                  <Area
                    yAxisId="carbon"
                    type="monotone"
                    dataKey="carbonStockGtC"
                    name="Total Carbon Stock (GtC)"
                    stroke={CHART_COLORS.lavender}
                    fill={CHART_COLORS.lavender}
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Annual Net Land-Use CO₂ Flux (GtCO₂ / yr)"
            description="Positive bars indicate net CO₂ emitted to the atmosphere; negative bars indicate net biological sequestration."
          >
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sim.series.filter((_, i) => i % Math.max(1, Math.floor(sim.series.length / 25)) === 0)}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit=" Gt" tick={{ fontSize: 11, fill: '#627069' }} />
                  <ReferenceLine y={0} stroke="#738079" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="annualFluxGtCO2" name="Annual Flux (GtCO₂/yr)" radius={[3, 3, 0, 0]}>
                    {sim.series
                      .filter((_, i) => i % Math.max(1, Math.floor(sim.series.length / 25)) === 0)
                      .map((pt) => (
                        <Cell
                          key={pt.year}
                          fill={pt.annualFluxGtCO2 <= 0 ? CHART_COLORS.emerald : CHART_COLORS.terracotta}
                        />
                      ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Chapman-Richards Biomass Regrowth',
            formula: 'B(age) = B_max · (1 - e^(-k · age))^1.35',
            units: 'tC / ha (k depends on biome)',
          },
          {
            name: 'Carbon-to-CO₂ Stoichiometry',
            formula: 'Flux_CO2 = ΔC_stock × (44 / 12)',
            units: 'GtCO₂ / year',
          },
        ]}
        assumptions={[
          'Clearing removes mature carbon density immediately, whereas reforested cohorts sequester carbon gradually over decades.',
          'Note on boreal afforestation: high-latitude forests darken snowy winter surfaces (lower albedo), partially offsetting cooling benefits.',
        ]}
      />
    </div>
  );
}
