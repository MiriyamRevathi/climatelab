import React, { useMemo, useRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CarbonCalculatorState } from '../types/climate';
import { calculateCarbonFootprint } from '../engine/climateModels';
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

interface CarbonCalculatorModuleProps {
  state: CarbonCalculatorState;
  onChange: (next: CarbonCalculatorState) => void;
}

export function CarbonCalculatorModule({ state, onChange }: CarbonCalculatorModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const report = useMemo(() => calculateCarbonFootprint(state), [state]);

  const update = (patch: Partial<CarbonCalculatorState>) => onChange({ ...state, ...patch });

  const barColors = [
    CHART_COLORS.forest,
    CHART_COLORS.lavender,
    CHART_COLORS.sage,
    CHART_COLORS.amber,
  ];

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Carbon Emissions Calculator"
        subtitle="Quantify annual greenhouse gas emissions across household energy, personal transportation, diet, and industrial operations, and evaluate renewable electrification reductions."
        dataLabel="Standardized Emission Factor Accounting (tCO₂e / year)"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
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
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                'annual_carbon_footprint_report.csv',
                ['category', 'tons', 'sharePct'],
                report.breakdown
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'carbon_emissions_chart.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label="Net Annual Carbon Footprint"
          value={report.netTotalTons.toFixed(2)}
          unit="tCO₂e / yr"
          delta={`Gross ${report.grossTotalTons.toFixed(2)} t · Offset -${report.renewableOffsetTons.toFixed(2)} t`}
          tone={report.netTotalTons <= 4.7 ? 'positive' : report.netTotalTons <= 12 ? 'warning' : 'critical'}
        />
        <MetricBlock
          label="Household Energy Emissions"
          value={(report.householdKg / 1000).toFixed(2)}
          unit="tCO₂e"
          delta={`${state.electricityKwhPerMonth * 12} kWh/yr electricity`}
        />
        <MetricBlock
          label="Transportation Emissions"
          value={(report.transportKg / 1000).toFixed(2)}
          unit="tCO₂e"
          delta={`${state.carKmPerYear.toLocaleString()} km/yr · ${state.shortFlightsPerYear + state.longFlightsPerYear} flights`}
        />
        <MetricBlock
          label="Industrial & Process Emissions"
          value={(report.industrialKg / 1000).toFixed(2)}
          unit="tCO₂e"
          delta={report.industrialKg > 0 ? 'Active commercial/industrial inputs' : 'Household-only mode'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 space-y-5">
          <Panel title="Household & Energy Consumption" className="space-y-4">
            <ParameterSlider
              label="Monthly Electricity Use"
              value={state.electricityKwhPerMonth}
              min={100}
              max={2500}
              step={20}
              unit="kWh"
              onChange={(v) => update({ electricityKwhPerMonth: v })}
            />
            <ParameterSlider
              label="Regional Grid Emission Factor"
              value={state.gridIntensityKgPerKwh}
              min={0.05}
              max={0.95}
              step={0.02}
              unit="kg/kWh"
              helpText="Hydro/Nuclear ~0.05 · Coal ~0.85"
              onChange={(v) => update({ gridIntensityKgPerKwh: v })}
            />
            <ParameterSlider
              label="Monthly Natural Gas / Heating"
              value={state.naturalGasThermsPerMonth}
              min={0}
              max={200}
              step={5}
              unit="therms"
              onChange={(v) => update({ naturalGasThermsPerMonth: v })}
            />
            <ParameterSlider
              label="Rooftop Solar / Renewable Tariff Offset"
              value={state.solarOffsetPct}
              min={0}
              max={100}
              step={5}
              unit="%"
              onChange={(v) => update({ solarOffsetPct: v })}
            />
            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
                Electrify Space Heating with Heat Pump (-65% heating CO₂)
              </span>
              <input
                type="checkbox"
                checked={state.heatPumpConversion}
                onChange={(e) => update({ heatPumpConversion: e.target.checked })}
                className="w-4 h-4 accent-[#1B4332] dark:accent-[#34D399]"
              />
            </label>
          </Panel>

          <Panel title="Transportation & Lifestyle" className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
                  Primary Vehicle
                </label>
                <select
                  value={state.vehicleType}
                  onChange={(e) =>
                    update({ vehicleType: e.target.value as CarbonCalculatorState['vehicleType'] })
                  }
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
                >
                  <option value="gasoline">Gasoline ICE (0.192 kg/km)</option>
                  <option value="hybrid">Hybrid (0.115 kg/km)</option>
                  <option value="ev">Battery EV (Grid-linked)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
                  Diet Profile
                </label>
                <select
                  value={state.dietType}
                  onChange={(e) =>
                    update({ dietType: e.target.value as CarbonCalculatorState['dietType'] })
                  }
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
                >
                  <option value="high_meat">High Meat (3.30 t/yr)</option>
                  <option value="moderate">Moderate Omnivore (2.10 t/yr)</option>
                  <option value="vegetarian">Vegetarian (1.55 t/yr)</option>
                  <option value="vegan">Plant-Based (1.05 t/yr)</option>
                </select>
              </div>
            </div>
            <ParameterSlider
              label="Annual Driving Distance"
              value={state.carKmPerYear}
              min={0}
              max={40000}
              step={500}
              unit="km"
              onChange={(v) => update({ carKmPerYear: v })}
            />
            <div className="grid grid-cols-2 gap-4">
              <ParameterSlider
                label="Short-Haul Flights"
                value={state.shortFlightsPerYear}
                min={0}
                max={20}
                step={1}
                onChange={(v) => update({ shortFlightsPerYear: v })}
              />
              <ParameterSlider
                label="Long-Haul Flights"
                value={state.longFlightsPerYear}
                min={0}
                max={12}
                step={1}
                onChange={(v) => update({ longFlightsPerYear: v })}
              />
            </div>
          </Panel>

          <Panel title="Optional Industrial / Facility Ledger" className="space-y-4">
            <ParameterSlider
              label="Annual Steel Output / Procurement"
              value={state.industrialSteelTons}
              min={0}
              max={500}
              step={10}
              unit="t"
              onChange={(v) => update({ industrialSteelTons: v })}
            />
            <ParameterSlider
              label="Annual Cement Volume"
              value={state.industrialCementTons}
              min={0}
              max={500}
              step={10}
              unit="t"
              onChange={(v) => update({ industrialCementTons: v })}
            />
            <ParameterSlider
              label="Facility Industrial Power"
              value={state.industrialElectricityMwh}
              min={0}
              max={1000}
              step={20}
              unit="MWh"
              onChange={(v) => update({ industrialElectricityMwh: v })}
            />
          </Panel>
        </div>

        <div className="xl:col-span-7 space-y-5">
          <Panel
            title="Annual Footprint Breakdown by Sector (tCO₂e)"
            description="Sector attribution prior to renewable offsets."
          >
            <div ref={chartRef} className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.breakdown} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit=" t" tick={{ fontSize: 11, fill: '#627069' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="tons" name="Annual Emissions (tCO₂e)" radius={[5, 5, 0, 0]}>
                    {report.breakdown.map((entry, idx) => (
                      <Cell key={entry.category} fill={barColors[idx % barColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Renewable Transition & Benchmark Comparison"
            description="Compares your gross profile, configured renewable offsets, and an 80% clean-grid + EV transition."
          >
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.comparisonScenarios}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 24, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis type="number" unit=" t" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={150}
                    tick={{ fontSize: 11, fill: '#3E4A44' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="tons" name="tCO₂e / year" fill={CHART_COLORS.emerald} radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Annual Carbon Ledger Summary">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5DFF1] dark:border-[#26312C] text-xs text-[#5B6862] dark:text-[#96A69F]">
                    <th className="py-2 pr-4 font-medium">Emission Sector</th>
                    <th className="py-2 px-3 font-medium text-right">Annual Output (tCO₂e)</th>
                    <th className="py-2 pl-3 font-medium text-right">Share of Gross</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEBF7] dark:divide-[#222C27]">
                  {report.breakdown.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2 pr-4 text-[#1C2320] dark:text-[#ECF2EE]">{row.category}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {row.tons.toFixed(2)}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono tabular-nums text-[#6D5B97] dark:text-[#B8A9E3]">
                        {row.sharePct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                  <tr className="font-semibold bg-[#F6F4FA] dark:bg-[#1A221E]">
                    <td className="py-2.5 px-2">Net Total After Solar/Clean Offsets</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1B4332] dark:text-[#34D399]">
                      {report.netTotalTons.toFixed(2)}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-xs text-[#059669] dark:text-[#34D399]">
                      -{report.renewableOffsetTons.toFixed(2)} t offset
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Grid Electricity Emissions',
            formula: 'E_elec = 12 · kWh_month · EF_grid',
            units: 'kg CO₂e / yr',
          },
          {
            name: 'EV Grid-Coupled Transport',
            formula: 'E_EV = Distance_km · 0.16 kWh/km · EF_grid',
            units: 'kg CO₂e / yr',
          },
          {
            name: 'Industrial Process Factors',
            formula: 'E_ind = 1.85·Steel + 0.82·Cement + MWh·EF_grid',
            units: 'tCO₂e / yr',
          },
        ]}
        assumptions={[
          'Natural gas combustion uses 5.3 kg CO₂ per therm; heat pump conversion applies a 65% direct heating emissions reduction.',
          'Flight estimates use average radiative-forcing-inclusive factors: 255 kg CO₂e per short-haul leg, 1,120 kg CO₂e per long-haul leg.',
          'Industrial factors represent global average blast-furnace steel and Portland cement intensities.',
        ]}
      />
    </div>
  );
}
