import React, { useMemo, useRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PrecipitationParams } from '../types/climate';
import { runPrecipitationSimulation } from '../engine/climateModels';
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

interface PrecipitationLabModuleProps {
  params: PrecipitationParams;
  onChange: (next: PrecipitationParams) => void;
}

export function PrecipitationLabModule({ params, onChange }: PrecipitationLabModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const sim = useMemo(() => runPrecipitationSimulation(params), [params]);

  const update = (patch: Partial<PrecipitationParams>) => onChange({ ...params, ...patch });
  const annualDeltaPct =
    ((sim.annualProjectedMm - sim.annualBaselineMm) / Math.max(1, sim.annualBaselineMm)) * 100;

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Rainfall & Precipitation Lab"
        subtitle="Explore seasonal precipitation shifts, Clausius-Clapeyron extreme rainfall intensification, potential evapotranspiration (PET), and standardized drought water balance across climate regimes."
        dataLabel="Regional Seasonal Hydrology & SPEI Water Balance Simulator"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                region: 'mediterranean',
                warmingC: 2.4,
                baselineAnnualMm: 620,
                droughtIntensityFactor: 1.2,
                evaporationSensitivity: 1.1,
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                `precipitation_${params.region}.csv`,
                ['month', 'baselineMm', 'projectedMm', 'petMm', 'waterBalanceMm', 'anomalyPct'],
                sim.monthly as unknown as Record<string, string | number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'precipitation_lab.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Projected Annual Rainfall (${sim.regionLabel})`}
          value={sim.annualProjectedMm}
          unit="mm / yr"
          delta={`${annualDeltaPct >= 0 ? '+' : ''}${annualDeltaPct.toFixed(1)}% vs ${sim.annualBaselineMm} mm baseline`}
          tone={annualDeltaPct < -8 ? 'warning' : 'neutral'}
        />
        <MetricBlock
          label="Annual Evaporative Demand (PET)"
          value={sim.annualPetMm}
          unit="mm / yr"
          delta={`Annual balance: ${sim.annualProjectedMm - sim.annualPetMm} mm`}
        />
        <MetricBlock
          label="Drought Index Proxy (SPEI)"
          value={sim.droughtIndexSpei.toFixed(2)}
          unit="σ"
          delta={sim.droughtClassification}
          tone={
            sim.droughtIndexSpei <= -1.3
              ? 'critical'
              : sim.droughtIndexSpei <= -0.7
              ? 'warning'
              : 'positive'
          }
        />
        <MetricBlock
          label="Clausius-Clapeyron Extreme Rain Scaling"
          value={`+${sim.extremeRainfallBoostPct}%`}
          unit="intensity"
          delta={`At +${params.warmingC.toFixed(1)} °C atmospheric moisture capacity`}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-4" title="Hydrological Controls">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
              Climate Precipitation Regime
            </label>
            <select
              value={params.region}
              onChange={(e) =>
                update({ region: e.target.value as PrecipitationParams['region'] })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            >
              <option value="mediterranean">Mediterranean Subtropical (Dry Summer)</option>
              <option value="temperate">Temperate Mid-Latitude</option>
              <option value="monsoon">South Asian Monsoon</option>
              <option value="arid">Semi-Arid Continental</option>
              <option value="tropical">Equatorial Tropical</option>
              <option value="boreal">High-Latitude Boreal</option>
            </select>
          </div>

          <ParameterSlider
            label="Regional Warming Anomaly"
            value={params.warmingC}
            min={0.5}
            max={4.5}
            step={0.1}
            unit="°C"
            onChange={(v) => update({ warmingC: v })}
          />
          <ParameterSlider
            label="Baseline Annual Precipitation"
            value={params.baselineAnnualMm}
            min={180}
            max={2800}
            step={20}
            unit="mm"
            onChange={(v) => update({ baselineAnnualMm: v })}
          />
          <ParameterSlider
            label="Dry-Season Drought Amplification"
            value={params.droughtIntensityFactor}
            min={0.5}
            max={2.0}
            step={0.05}
            unit="×"
            onChange={(v) => update({ droughtIntensityFactor: v })}
          />
          <ParameterSlider
            label="Evapotranspiration Sensitivity"
            value={params.evaporationSensitivity}
            min={0.8}
            max={1.5}
            step={0.05}
            unit="×"
            onChange={(v) => update({ evaporationSensitivity: v })}
          />
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel
            title="Seasonal Precipitation vs. Potential Evapotranspiration (mm)"
            description="Compares monthly baseline rainfall, projected rainfall under warming, and atmospheric water demand (PET)."
          >
            <div ref={chartRef} className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={sim.monthly} margin={{ top: 8, right: 18, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit=" mm" tick={{ fontSize: 11, fill: '#627069' }} />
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
                    dataKey="baselineMm"
                    name="Baseline Rainfall"
                    fill={CHART_COLORS.lavender}
                    fillOpacity={0.65}
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="projectedMm"
                    name="Projected Rainfall"
                    fill={CHART_COLORS.forest}
                    radius={[3, 3, 0, 0]}
                  />
                  <Line
                    type="monotone"
                    dataKey="petMm"
                    name="Potential Evapotranspiration (PET)"
                    stroke={CHART_COLORS.terracotta}
                    strokeWidth={2.4}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Monthly Rainfall Anomaly (% Change vs. Baseline)"
            description="Negative bars highlight dry-season moisture contraction; positive bars highlight wet-season intensification."
          >
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sim.monthly} margin={{ top: 8, right: 18, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit="%" tick={{ fontSize: 11, fill: '#627069' }} />
                  <ReferenceLine y={0} stroke="#738079" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="anomalyPct" name="Rainfall Anomaly (%)" radius={[4, 4, 0, 0]}>
                    {sim.monthly.map((m) => (
                      <Cell
                        key={m.month}
                        fill={m.anomalyPct >= 0 ? CHART_COLORS.emerald : CHART_COLORS.amber}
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
            name: 'Clausius-Clapeyron Moisture Scaling',
            formula: 'ΔP_extreme ≈ [(1.07)^ΔT - 1] × 100%',
            units: '% per °C (~7% / °C)',
          },
          {
            name: 'Monthly Climatic Water Balance',
            formula: 'D_m = P_projected(m) - PET(m)',
            units: 'mm / month',
          },
        ]}
        assumptions={[
          'Seasonal climatology weights represent idealized archetype precipitation regimes for educational comparison.',
          'SPEI proxy standardizes cumulative annual precipitation minus PET deviation relative to baseline.',
        ]}
      />
    </div>
  );
}
