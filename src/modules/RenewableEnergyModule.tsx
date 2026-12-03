import React, { useMemo, useRef } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RenewableParams } from '../types/climate';
import { runRenewableSimulation } from '../engine/climateModels';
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

interface RenewableEnergyModuleProps {
  params: RenewableParams;
  onChange: (next: RenewableParams) => void;
}

export function RenewableEnergyModule({ params, onChange }: RenewableEnergyModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const sim = useMemo(() => runRenewableSimulation(params), [params]);
  const last = sim.series[sim.series.length - 1];

  const update = (patch: Partial<RenewableParams>) => onChange({ ...params, ...patch });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Renewable Energy Grid Simulator"
        subtitle="Configure utility-scale solar PV, wind capacity, regional capacity factors, battery storage duration, and electricity demand growth to model grid decarbonization and blended LCOE."
        dataLabel="Capacity Factor Dispatch & Learning-Curve LCOE Model"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                annualDemandTwh: 4200,
                demandGrowthPctYr: 1.4,
                solarCapacityGw: 1450,
                windCapacityGw: 720,
                solarCapacityFactorPct: 21,
                windCapacityFactorPct: 36,
                batteryStorageGwh: 320,
                fossilGridIntensityKgKwh: 0.58,
                horizonYears: 25,
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                'renewable_grid_transition.csv',
                ['year', 'demandTwh', 'solarTwh', 'windTwh', 'fossilTwh', 'renewableSharePct', 'avoidedMtCO2', 'blendedLcoeUsdMwh'],
                sim.series as unknown as Record<string, number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'renewable_energy_mix.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Renewable Grid Share (${last.year})`}
          value={sim.finalRenewableSharePct.toFixed(1)}
          unit="%"
          delta={`Solar ${last.solarTwh} TWh · Wind ${last.windTwh} TWh`}
          tone={sim.finalRenewableSharePct >= 75 ? 'positive' : 'warning'}
        />
        <MetricBlock
          label="Cumulative CO₂ Displaced"
          value={sim.cumulativeAvoidedGtCO2.toFixed(2)}
          unit="GtCO₂"
          delta={`${last.avoidedMtCO2} MtCO₂/yr avoided in ${last.year}`}
          tone="positive"
        />
        <MetricBlock
          label={`Blended System LCOE (${last.year})`}
          value={`$${sim.finalLcoeUsdMwh.toFixed(1)}`}
          unit="/ MWh"
          delta="Includes learning curve & storage integration"
        />
        <MetricBlock
          label="Variable Curtailment Risk"
          value={sim.curtailmentRiskPct.toFixed(1)}
          unit="%"
          delta={`Battery buffer: ${params.batteryStorageGwh} GWh`}
          tone={sim.curtailmentRiskPct > 12 ? 'warning' : 'positive'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-4" title="Generation & Storage Controls">
          <ParameterSlider
            label="Baseline Annual Electricity Demand"
            value={params.annualDemandTwh}
            min={500}
            max={12000}
            step={100}
            unit="TWh"
            onChange={(v) => update({ annualDemandTwh: v })}
          />
          <ParameterSlider
            label="Annual Demand Growth Rate"
            value={params.demandGrowthPctYr}
            min={-1.0}
            max={4.0}
            step={0.1}
            unit="%/yr"
            onChange={(v) => update({ demandGrowthPctYr: v })}
          />
          <ParameterSlider
            label="Target Solar PV Capacity"
            value={params.solarCapacityGw}
            min={100}
            max={4500}
            step={50}
            unit="GW"
            onChange={(v) => update({ solarCapacityGw: v })}
          />
          <ParameterSlider
            label="Solar Capacity Factor"
            value={params.solarCapacityFactorPct}
            min={12}
            max={32}
            step={1}
            unit="%"
            onChange={(v) => update({ solarCapacityFactorPct: v })}
          />
          <ParameterSlider
            label="Target Wind Capacity"
            value={params.windCapacityGw}
            min={100}
            max={2500}
            step={40}
            unit="GW"
            onChange={(v) => update({ windCapacityGw: v })}
          />
          <ParameterSlider
            label="Wind Capacity Factor"
            value={params.windCapacityFactorPct}
            min={22}
            max={52}
            step={1}
            unit="%"
            onChange={(v) => update({ windCapacityFactorPct: v })}
          />
          <ParameterSlider
            label="Grid Battery Storage"
            value={params.batteryStorageGwh}
            min={20}
            max={1500}
            step={20}
            unit="GWh"
            onChange={(v) => update({ batteryStorageGwh: v })}
          />
          <ParameterSlider
            label="Displaced Fossil Grid Intensity"
            value={params.fossilGridIntensityKgKwh}
            min={0.3}
            max={0.95}
            step={0.02}
            unit="kg/kWh"
            onChange={(v) => update({ fossilGridIntensityKgKwh: v })}
          />
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel
            title="Electricity Generation Mix Trajectory (TWh / yr)"
            description="Stacked annual output from Solar PV, Wind, and residual Fossil generation meeting projected demand."
          >
            <div ref={chartRef} className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sim.series} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit=" TWh" tick={{ fontSize: 11, fill: '#627069' }} />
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
                    type="monotone"
                    dataKey="solarTwh"
                    stackId="1"
                    name="Solar PV (TWh)"
                    stroke={CHART_COLORS.amber}
                    fill={CHART_COLORS.amber}
                    fillOpacity={0.7}
                  />
                  <Area
                    type="monotone"
                    dataKey="windTwh"
                    stackId="1"
                    name="Wind Power (TWh)"
                    stroke={CHART_COLORS.emerald}
                    fill={CHART_COLORS.emerald}
                    fillOpacity={0.72}
                  />
                  <Area
                    type="monotone"
                    dataKey="fossilTwh"
                    stackId="1"
                    name="Residual Fossil (TWh)"
                    stroke={CHART_COLORS.lavender}
                    fill={CHART_COLORS.lavender}
                    fillOpacity={0.55}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Annual Avoided Emissions (MtCO₂) & Blended System LCOE ($/MWh)"
            description="Tracks carbon reduction scale alongside weighted levelized electricity generation cost."
          >
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={sim.series} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis yAxisId="co2" unit=" Mt" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis
                    yAxisId="lcoe"
                    orientation="right"
                    unit="$"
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
                  <Bar
                    yAxisId="co2"
                    dataKey="avoidedMtCO2"
                    name="Avoided CO₂ (Mt/yr)"
                    fill={CHART_COLORS.forest}
                    fillOpacity={0.8}
                    radius={[3, 3, 0, 0]}
                  />
                  <Line
                    yAxisId="lcoe"
                    type="monotone"
                    dataKey="blendedLcoeUsdMwh"
                    name="Blended LCOE ($/MWh)"
                    stroke={CHART_COLORS.plum}
                    strokeWidth={2.4}
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Annual Energy Yield',
            formula: 'E_TWh = Capacity_GW × 8,760 h × CapacityFactor / 1,000',
            units: 'TWh / year',
          },
          {
            name: 'Displaced Grid Carbon',
            formula: 'Avoided_MtCO2 = E_clean_TWh × EF_fossil',
            units: 'MtCO₂ / year (EF in kg/kWh)',
          },
        ]}
        assumptions={[
          'Storage hours buffer expands maximum usable variable renewable penetration from 76% up to 98% of annual demand.',
          'LCOE trajectories apply simplified annual learning rates (-1.8%/yr solar, -1.2%/yr wind, +1.2%/yr fossil fuel & carbon cost).',
        ]}
      />
    </div>
  );
}
