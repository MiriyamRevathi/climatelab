import React, { useMemo, useRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GreenhouseParams } from '../types/climate';
import { runTwoBoxGreenhouseSimulation, validateGreenhouseInputs } from '../engine/climateModels';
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

interface GreenhouseSimulatorModuleProps {
  params: GreenhouseParams;
  onChange: (next: GreenhouseParams) => void;
}

export function GreenhouseSimulatorModule({ params, onChange }: GreenhouseSimulatorModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);

  const sim = useMemo(() => runTwoBoxGreenhouseSimulation(params), [params]);
  const validation = useMemo(() => validateGreenhouseInputs(params), [params]);

  // Sensitivity envelope comparing ECS = 2.0 C (low), current ECS, and 4.5 C (high)
  const sensitivitySeries = useMemo(() => {
    const low = runTwoBoxGreenhouseSimulation({ ...params, ecsCelsius: 2.0 }).series;
    const high = runTwoBoxGreenhouseSimulation({ ...params, ecsCelsius: 4.5 }).series;
    return sim.series.map((pt, idx) => ({
      ...pt,
      lowEcsTempC: low[idx]?.surfaceTempC ?? pt.surfaceTempC,
      highEcsTempC: high[idx]?.surfaceTempC ?? pt.surfaceTempC,
    }));
  }, [params, sim.series]);

  const forcingBars = [
    { name: 'CO₂', value: sim.forcing.co2Wm2, color: CHART_COLORS.forest },
    { name: 'CH₄', value: sim.forcing.ch4Wm2, color: CHART_COLORS.lavender },
    { name: 'N₂O', value: sim.forcing.n2oWm2, color: CHART_COLORS.sage },
    { name: 'Aerosols', value: sim.forcing.aerosolWm2, color: CHART_COLORS.charcoal },
    { name: 'Albedo', value: sim.forcing.albedoWm2, color: CHART_COLORS.amber },
  ];

  const finalPoint = sim.series[sim.series.length - 1];

  const update = (patch: Partial<GreenhouseParams>) => onChange({ ...params, ...patch });

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Greenhouse Gas & Radiative Forcing Simulator"
        subtitle="Configure atmospheric greenhouse gas concentrations, aerosol offsets, surface albedo, and equilibrium climate sensitivity to compute radiative forcing and transient two-box ocean-atmosphere warming."
        dataLabel="Myhre/IPCC Forcing Equations + Coupled Two-Box Energy Balance Model"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                co2Ppm: 560,
                ch4Ppb: 1950,
                n2oPpb: 345,
                aerosolForcingWm2: -0.4,
                albedoDelta: -0.001,
                ecsCelsius: 3.0,
                horizonYears: 75,
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                'greenhouse_simulation.csv',
                ['year', 'forcingWm2', 'surfaceTempC', 'deepOceanTempC', 'equilibriumTempC', 'oceanHeatZJ'],
                sim.series as unknown as Record<string, number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'greenhouse_ebm_chart.svg')}
          />
        }
      />

      {validation.diagnostics.length > 0 && (
        <div className="px-4 py-2.5 rounded-lg text-xs bg-[#FDF6E7] text-[#7A4B00] border border-[#F0D9A8] dark:bg-[#2C2210] dark:text-[#FBBF24] dark:border-[#4D3B18]">
          {validation.diagnostics.map((d) => d.message).join(' · ')}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label="Total Effective Radiative Forcing"
          value={`${sim.forcing.totalWm2 >= 0 ? '+' : ''}${sim.forcing.totalWm2.toFixed(2)}`}
          unit="W/m²"
          delta={`CO₂ contributes ${sim.forcing.co2Wm2.toFixed(2)} W/m²`}
          tone={sim.forcing.totalWm2 > 4.0 ? 'critical' : 'warning'}
        />
        <MetricBlock
          label={`Transient Surface Temp (${finalPoint.year})`}
          value={`+${finalPoint.surfaceTempC.toFixed(2)}`}
          unit="°C"
          delta={`Deep ocean box: +${finalPoint.deepOceanTempC.toFixed(2)} °C`}
          tone={finalPoint.surfaceTempC > 2.5 ? 'critical' : finalPoint.surfaceTempC > 1.8 ? 'warning' : 'positive'}
        />
        <MetricBlock
          label="Long-Term Equilibrium Warming"
          value={`+${sim.forcing.equilibriumWarmingC.toFixed(2)}`}
          unit="°C"
          delta={`Committed unrealized warming: +${Math.max(0, sim.forcing.equilibriumWarmingC - finalPoint.surfaceTempC).toFixed(2)} °C`}
        />
        <MetricBlock
          label="Cumulative Ocean Heat Uptake"
          value={finalPoint.oceanHeatZJ.toLocaleString()}
          unit="ZJ"
          delta={`Feedback λ = ${(3.7 / params.ecsCelsius).toFixed(2)} W m⁻² K⁻¹`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-4" title="Atmospheric Parameters">
          <ParameterSlider
            label="Atmospheric CO₂"
            value={params.co2Ppm}
            min={280}
            max={1000}
            step={10}
            unit="ppm"
            helpText="Pre-industrial: 280 ppm"
            onChange={(v) => update({ co2Ppm: v })}
          />
          <ParameterSlider
            label="Methane (CH₄)"
            value={params.ch4Ppb}
            min={720}
            max={3500}
            step={25}
            unit="ppb"
            helpText="Pre-industrial: 722 ppb"
            onChange={(v) => update({ ch4Ppb: v })}
          />
          <ParameterSlider
            label="Nitrous Oxide (N₂O)"
            value={params.n2oPpb}
            min={270}
            max={450}
            step={5}
            unit="ppb"
            onChange={(v) => update({ n2oPpb: v })}
          />
          <ParameterSlider
            label="Aerosol Radiative Forcing"
            value={params.aerosolForcingWm2}
            min={-1.2}
            max={0.2}
            step={0.05}
            unit="W/m²"
            helpText="Negative = cooling"
            onChange={(v) => update({ aerosolForcingWm2: v })}
          />
          <ParameterSlider
            label="Surface Albedo Shift (Δα)"
            value={params.albedoDelta}
            min={-0.01}
            max={0.01}
            step={0.0005}
            helpText="Negative = darker surface"
            onChange={(v) => update({ albedoDelta: v })}
          />
          <ParameterSlider
            label="Equilibrium Climate Sensitivity (ECS)"
            value={params.ecsCelsius}
            min={1.5}
            max={5.0}
            step={0.1}
            unit="°C"
            onChange={(v) => update({ ecsCelsius: v })}
          />
          <ParameterSlider
            label="Simulation Horizon"
            value={params.horizonYears}
            min={20}
            max={150}
            step={5}
            unit="yr"
            onChange={(v) => update({ horizonYears: v })}
          />
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel
            title="Two-Box Thermal Response & ECS Sensitivity Envelope"
            description="Surface mixed layer vs. deep ocean warming with ECS sensitivity bounds (2.0 °C and 4.5 °C)."
          >
            <div ref={chartRef} className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sensitivitySeries} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit="°C" tick={{ fontSize: 11, fill: '#627069' }} />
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
                    type="monotone"
                    dataKey="highEcsTempC"
                    name="High Sensitivity (ECS 4.5 °C)"
                    stroke={CHART_COLORS.terracotta}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="surfaceTempC"
                    name={`Surface Temp (ECS ${params.ecsCelsius} °C)`}
                    stroke={CHART_COLORS.forest}
                    strokeWidth={2.8}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="lowEcsTempC"
                    name="Low Sensitivity (ECS 2.0 °C)"
                    stroke={CHART_COLORS.emerald}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="deepOceanTempC"
                    name="Deep Ocean Reservoir"
                    stroke={CHART_COLORS.lavender}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Radiative Forcing Component Attribution (W/m²)"
            description="Positive forcing warms the climate system; negative forcing (aerosols or higher albedo) offsets warming."
          >
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forcingBars} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#627069' }} />
                  <YAxis unit=" W/m²" tick={{ fontSize: 11, fill: '#627069' }} />
                  <ReferenceLine y={0} stroke="#738079" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="value" name="Forcing (W/m²)" radius={[4, 4, 0, 0]}>
                    {forcingBars.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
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
            name: 'CO₂ Logarithmic Forcing (Myhre et al.)',
            formula: 'ΔF_CO2 = 5.35 · ln(C / 280)',
            units: 'W m⁻² (C in ppm)',
          },
          {
            name: 'Two-Box Mixed Layer Energy Balance',
            formula: 'C_m (dT_s/dt) = ΔF(t) - λ·T_s - γ(T_s - T_d)',
            units: 'C_m = 8.2 W·yr·m⁻²·K⁻¹, γ = 0.67 W·m⁻²·K⁻¹',
          },
          {
            name: 'Deep Ocean Heat Exchange',
            formula: 'C_d (dT_d/dt) = γ(T_s - T_d)',
            units: 'C_d = 105 W·yr·m⁻²·K⁻¹',
          },
          {
            name: 'Climate Feedback Parameter',
            formula: 'λ = F_2x / ECS = 3.7 / ECS',
            units: 'W m⁻² K⁻¹',
          },
        ]}
        assumptions={[
          'CH₄ and N₂O radiative forcing includes spectral band overlap correction per IPCC AR5 simplified expressions.',
          'Integrates coupled ODEs using second-order Runge-Kutta (RK2) at Δt = 0.25 yr time steps.',
          'Assumes constant climate feedback parameter λ and fixed ocean heat uptake efficiency γ.',
        ]}
      />
    </div>
  );
}
