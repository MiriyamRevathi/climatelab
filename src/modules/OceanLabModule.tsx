import React, { useMemo, useRef } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OceanParams } from '../types/climate';
import { runOceanSeaLevelSimulation } from '../engine/climateModels';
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

interface OceanLabModuleProps {
  params: OceanParams;
  onChange: (next: OceanParams) => void;
}

export function OceanLabModule({ params, onChange }: OceanLabModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const sim = useMemo(() => runOceanSeaLevelSimulation(params), [params]);
  const last = sim.series[sim.series.length - 1];

  const update = (patch: Partial<OceanParams>) => onChange({ ...params, ...patch });

  // Coastal cross-section SVG coordinates (0m to 4m elevation scale)
  const maxScaleM = 4.0;
  const toY = (meters: number) => 150 - Math.min(maxScaleM, Math.max(0, meters)) * 32;

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Ocean & Sea-Level Rise Lab"
        subtitle="Simulate ocean warming, thermosteric expansion, glacier retreat, and Greenland/Antarctic ice-sheet discharge alongside coastal storm-surge elevation risk."
        dataLabel="Coupled Thermosteric & Ice-Sheet Parameterization (2025–2100)"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                warming2100C: 2.6,
                ecsCelsius: 3.0,
                greenlandSensitivity: 1.1,
                antarcticInstability: 1.2,
                glacierMeltFactor: 1.0,
                stormSurgeMeters: 1.2,
                coastalElevationMeters: 2.0,
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                'ocean_sealevel_simulation.csv',
                ['year', 'oceanTempC', 'oceanHeatZJ', 'thermostericM', 'glaciersM', 'greenlandM', 'antarcticaM', 'totalRiseM', 'surgePeakM'],
                sim.series as unknown as Record<string, number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'ocean_sea_level_rise.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label="Mean Sea-Level Rise (2100)"
          value={`+${sim.total2100M.toFixed(2)}`}
          unit="m"
          delta={`Thermosteric +${last.thermostericM.toFixed(2)} m · Ice +${(last.totalRiseM - last.thermostericM).toFixed(2)} m`}
          tone={sim.total2100M > 0.85 ? 'critical' : sim.total2100M > 0.55 ? 'warning' : 'positive'}
        />
        <MetricBlock
          label="Peak Storm-Surge Waterline (2100)"
          value={last.surgePeakM.toFixed(2)}
          unit="m"
          delta={`Threshold: ${params.coastalElevationMeters.toFixed(1)} m coastal defense`}
          tone={last.surgePeakM >= params.coastalElevationMeters ? 'critical' : 'positive'}
        />
        <MetricBlock
          label="Coastal Exceedance Year"
          value={sim.coastalExceedanceYear ? sim.coastalExceedanceYear : 'None'}
          unit={sim.coastalExceedanceYear ? 'yr' : 'by 2100'}
          delta={
            sim.coastalExceedanceYear
              ? `Defense overtopped by ${Math.abs(sim.inundationMarginM).toFixed(2)} m in 2100`
              : `Safety margin +${sim.inundationMarginM.toFixed(2)} m`
          }
          tone={sim.coastalExceedanceYear ? 'critical' : 'positive'}
        />
        <MetricBlock
          label="Ocean Heat Content (2100)"
          value={last.oceanHeatZJ.toLocaleString()}
          unit="ZJ"
          delta={`Upper-ocean surface +${last.oceanTempC.toFixed(2)} °C`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-4" title="Cryosphere & Coastal Parameters">
          <ParameterSlider
            label="2100 Global Warming Target"
            value={params.warming2100C}
            min={1.4}
            max={4.8}
            step={0.1}
            unit="°C"
            onChange={(v) => update({ warming2100C: v })}
          />
          <ParameterSlider
            label="Greenland Melt Sensitivity"
            value={params.greenlandSensitivity}
            min={0.5}
            max={2.0}
            step={0.05}
            unit="×"
            onChange={(v) => update({ greenlandSensitivity: v })}
          />
          <ParameterSlider
            label="Antarctic Ice-Sheet Instability"
            value={params.antarcticInstability}
            min={0.5}
            max={2.5}
            step={0.05}
            unit="×"
            helpText=">1.5 explores marine cliff risk"
            onChange={(v) => update({ antarcticInstability: v })}
          />
          <ParameterSlider
            label="Mountain Glacier Melt Factor"
            value={params.glacierMeltFactor}
            min={0.5}
            max={1.5}
            step={0.05}
            unit="×"
            onChange={(v) => update({ glacierMeltFactor: v })}
          />
          <ParameterSlider
            label="Baseline Storm Surge Height"
            value={params.stormSurgeMeters}
            min={0.4}
            max={2.4}
            step={0.1}
            unit="m"
            onChange={(v) => update({ stormSurgeMeters: v })}
          />
          <ParameterSlider
            label="Coastal Defense / Land Elevation"
            value={params.coastalElevationMeters}
            min={0.8}
            max={3.5}
            step={0.1}
            unit="m"
            onChange={(v) => update({ coastalElevationMeters: v })}
          />

          {/* Interactive Coastal Cross-Section Diagram */}
          <div className="pt-3 border-t border-[#EFEBF7] dark:border-[#242F2A]">
            <div className="text-xs font-semibold text-[#2E3833] dark:text-[#D1DDD6] mb-2">
              2100 Coastal Elevation Cross-Section
            </div>
            <svg viewBox="0 0 320 165" className="w-full h-auto rounded-lg border border-[#E5DFF1] dark:border-[#26312C] bg-[#FAF9FC] dark:bg-[#131916]">
              {/* Surge waterline */}
              <rect
                x={0}
                y={toY(last.surgePeakM)}
                width={205}
                height={165 - toY(last.surgePeakM)}
                fill="#7C6FA6"
                fillOpacity={0.28}
              />
              {/* Mean sea level */}
              <rect
                x={0}
                y={toY(last.totalRiseM)}
                width={205}
                height={165 - toY(last.totalRiseM)}
                fill="#52796F"
                fillOpacity={0.55}
              />
              {/* Coastal land / seawall */}
              <polygon
                points={`190,165 205,${toY(params.coastalElevationMeters)} 320,${toY(params.coastalElevationMeters)} 320,165`}
                fill="#1B4332"
                fillOpacity={0.82}
              />
              {/* Surge line */}
              <line
                x1={0}
                y1={toY(last.surgePeakM)}
                x2={320}
                y2={toY(last.surgePeakM)}
                stroke={last.surgePeakM >= params.coastalElevationMeters ? '#B9382C' : '#6D5B97'}
                strokeWidth={1.6}
                strokeDasharray="4 3"
              />
              <text x={8} y={Math.max(14, toY(last.surgePeakM) - 5)} fontSize={10} fill="#55457B" fontFamily="IBM Plex Mono, monospace">
                Storm Surge Peak: {last.surgePeakM.toFixed(2)} m
              </text>
              <text x={8} y={Math.min(156, toY(last.totalRiseM) + 13)} fontSize={10} fill="#1B4332" fontFamily="IBM Plex Mono, monospace">
                Mean SLR: +{last.totalRiseM.toFixed(2)} m
              </text>
              <text x={212} y={Math.max(24, toY(params.coastalElevationMeters) + 15)} fontSize={10} fill="#FFFFFF" fontFamily="IBM Plex Mono, monospace">
                Land: {params.coastalElevationMeters.toFixed(1)} m
              </text>
            </svg>
          </div>
        </Panel>

        <div className="xl:col-span-8 space-y-5">
          <Panel
            title="Sea-Level Rise Component Attribution (m)"
            description="Cumulative contributions from thermal expansion, mountain glaciers, Greenland, and Antarctic ice sheets."
          >
            <div ref={chartRef} className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sim.series} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit=" m" tick={{ fontSize: 11, fill: '#627069' }} />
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
                    dataKey="thermostericM"
                    stackId="1"
                    name="Thermal Expansion"
                    stroke={CHART_COLORS.forest}
                    fill={CHART_COLORS.forest}
                    fillOpacity={0.75}
                  />
                  <Area
                    type="monotone"
                    dataKey="glaciersM"
                    stackId="1"
                    name="Mountain Glaciers"
                    stroke={CHART_COLORS.emerald}
                    fill={CHART_COLORS.emerald}
                    fillOpacity={0.65}
                  />
                  <Area
                    type="monotone"
                    dataKey="greenlandM"
                    stackId="1"
                    name="Greenland Ice Sheet"
                    stroke={CHART_COLORS.lavender}
                    fill={CHART_COLORS.lavender}
                    fillOpacity={0.72}
                  />
                  <Area
                    type="monotone"
                    dataKey="antarcticaM"
                    stackId="1"
                    name="Antarctic Ice Sheet"
                    stroke={CHART_COLORS.amber}
                    fill={CHART_COLORS.amber}
                    fillOpacity={0.68}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Coastal Storm-Surge Peak vs. Defense Elevation"
            description="Tracks combined mean sea level plus extreme storm tide against local coastal protection elevation."
          >
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sim.series} margin={{ top: 8, right: 20, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis unit=" m" tick={{ fontSize: 11, fill: '#627069' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <ReferenceLine
                    y={params.coastalElevationMeters}
                    stroke={CHART_COLORS.terracotta}
                    strokeDasharray="6 4"
                    label={{ value: 'Coastal Defense Elevation', position: 'insideTopRight', fontSize: 11, fill: '#B9382C' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="surgePeakM"
                    name="Mean SLR + Storm Surge"
                    stroke={CHART_COLORS.plum}
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalRiseM"
                    name="Mean Sea-Level Rise"
                    stroke={CHART_COLORS.sage}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Thermosteric Expansion Rate',
            formula: 'dH_th/dt = 0.0014 + 0.0015 · max(0, T - 0.8)',
            units: 'm / year',
          },
          {
            name: 'Non-Linear Ice-Sheet Discharge',
            formula: 'dH_ice/dt = k_g(T - 0.7)^1.35 + k_a(T - 1.1)^1.65',
            units: 'm / year',
          },
          {
            name: 'Effective Storm-Surge Waterline',
            formula: 'H_peak(t) = H_mean(t) + H_surge · [1 + 0.06 · max(0, T - 1.2)]',
            units: 'm above local datum',
          },
        ]}
        assumptions={[
          'Simplified semi-empirical parameterization capturing thermal inertia and non-linear ice-sheet sensitivity.',
          'Does not resolve local glacial isostatic adjustment (GIA), land subsidence, or ocean dynamic topography.',
        ]}
      />
    </div>
  );
}
