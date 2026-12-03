import React, { useMemo, useRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RiskAssessmentParams } from '../types/climate';
import { runClimateRiskAssessment } from '../engine/climateModels';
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

interface RiskAssessmentModuleProps {
  params: RiskAssessmentParams;
  onChange: (next: RiskAssessmentParams) => void;
}

export function RiskAssessmentModule({ params, onChange }: RiskAssessmentModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const assessment = useMemo(() => runClimateRiskAssessment(params), [params]);

  const update = (patch: Partial<RiskAssessmentParams>) => onChange({ ...params, ...patch });

  const levelTone = (level: string) =>
    level === 'Severe'
      ? 'text-[#B9382C] dark:text-[#F87171]'
      : level === 'Elevated'
      ? 'text-[#B45309] dark:text-[#F59E0B]'
      : level === 'Moderate'
      ? 'text-[#6D5B97] dark:text-[#B8A9E3]'
      : 'text-[#059669] dark:text-[#34D399]';

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Climate Risk Assessment"
        subtitle="Evaluate multi-hazard exposure across extreme heat stress, agricultural drought, inland pluvial flooding, coastal surge inundation, and wildfire weather with adaptation resilience modeling."
        dataLabel={`Multi-Hazard Exposure & Adaptation Matrix · ${params.regionName}`}
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                warmingC: 2.4,
                seaLevelRiseM: 0.68,
                precipitationShiftPct: -12,
                urbanDensityIndex: 0.65,
                adaptationInvestmentPct: 35,
                regionName: 'Mediterranean Coastal Basin',
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                'climate_risk_assessment.csv',
                ['hazard', 'exposureIndex', 'mitigatedIndex', 'level', 'primaryDriver'],
                assessment.hazards as unknown as Record<string, string | number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'climate_risk_profile.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label="Unmitigated Composite Exposure"
          value={assessment.compositeUnmitigated.toFixed(1)}
          unit="/ 100"
          delta="Baseline hazard pressure prior to adaptation"
          tone={assessment.compositeUnmitigated >= 65 ? 'critical' : 'warning'}
        />
        <MetricBlock
          label="Post-Adaptation Residual Risk"
          value={assessment.compositeMitigated.toFixed(1)}
          unit="/ 100"
          delta={`-${(assessment.compositeUnmitigated - assessment.compositeMitigated).toFixed(1)} pts via ${params.adaptationInvestmentPct}% adaptation`}
          tone={assessment.compositeMitigated >= 60 ? 'critical' : assessment.compositeMitigated >= 42 ? 'warning' : 'positive'}
        />
        <MetricBlock
          label="Projected Extreme Heat Days (>35°C)"
          value={assessment.extremeHeatDaysPerYear}
          unit="days / yr"
          delta={`Urban heat index: ${(params.urbanDensityIndex * 100).toFixed(0)}%`}
          tone={assessment.extremeHeatDaysPerYear > 55 ? 'critical' : 'warning'}
        />
        <MetricBlock
          label="Coastal Surge Exposure Index"
          value={
            assessment.hazards
              .find((h) => h.hazard.includes('Coastal'))
              ?.mitigatedIndex.toFixed(1) || '0'
          }
          unit="/ 100"
          delta={`At +${params.seaLevelRiseM.toFixed(2)} m sea-level rise`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-4" title="Regional Hazard Parameters">
          <div>
            <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
              Study Region Label
            </label>
            <input
              type="text"
              value={params.regionName}
              onChange={(e) => update({ regionName: e.target.value })}
              className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            />
          </div>
          <ParameterSlider
            label="Regional Warming Scenario"
            value={params.warmingC}
            min={1.0}
            max={4.5}
            step={0.1}
            unit="°C"
            onChange={(v) => update({ warmingC: v })}
          />
          <ParameterSlider
            label="Sea-Level Rise Assumption"
            value={params.seaLevelRiseM}
            min={0.1}
            max={1.6}
            step={0.05}
            unit="m"
            onChange={(v) => update({ seaLevelRiseM: v })}
          />
          <ParameterSlider
            label="Mean Precipitation Shift"
            value={params.precipitationShiftPct}
            min={-35}
            max={35}
            step={1}
            unit="%"
            helpText="Neg = drying, Pos = wetter"
            onChange={(v) => update({ precipitationShiftPct: v })}
          />
          <ParameterSlider
            label="Urban Density & Impervious Surface"
            value={params.urbanDensityIndex}
            min={0.2}
            max={1.0}
            step={0.05}
            onChange={(v) => update({ urbanDensityIndex: v })}
          />
          <ParameterSlider
            label="Adaptation & Resilience Investment"
            value={params.adaptationInvestmentPct}
            min={0}
            max={100}
            step={5}
            unit="%"
            helpText="Cooling, floodwalls, drought storage"
            onChange={(v) => update({ adaptationInvestmentPct: v })}
          />
        </Panel>

        <div className="xl:col-span-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Panel title="Multi-Hazard Risk Radar (0–100)">
            <div ref={chartRef} className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={assessment.hazards}>
                  <PolarGrid stroke="#DFD8EE" />
                  <PolarAngleAxis
                    dataKey="hazard"
                    tick={{ fontSize: 10, fill: '#4A5550' }}
                    tickFormatter={(v: string) => v.split(' ')[0]}
                  />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="Unmitigated Exposure"
                    dataKey="exposureIndex"
                    stroke={CHART_COLORS.terracotta}
                    fill={CHART_COLORS.terracotta}
                    fillOpacity={0.24}
                  />
                  <Radar
                    name="Post-Adaptation Risk"
                    dataKey="mitigatedIndex"
                    stroke={CHART_COLORS.forest}
                    fill={CHART_COLORS.emerald}
                    fillOpacity={0.3}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Unmitigated vs. Adapted Hazard Scores">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assessment.hazards} margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis
                    dataKey="hazard"
                    tick={{ fontSize: 10, fill: '#627069' }}
                    tickFormatter={(v: string) => v.split(' ')[0]}
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#627069' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="exposureIndex"
                    name="Baseline Exposure"
                    fill={CHART_COLORS.lavender}
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="mitigatedIndex"
                    name="Residual Risk"
                    fill={CHART_COLORS.forest}
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="Environmental Risk Summary Register">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5DFF1] dark:border-[#26312C] text-xs text-[#5B6862] dark:text-[#96A69F]">
                <th className="py-2 pr-4 font-medium">Hazard Category</th>
                <th className="py-2 px-3 font-medium">Physical Driver</th>
                <th className="py-2 px-3 font-medium text-right">Unmitigated</th>
                <th className="py-2 px-3 font-medium text-right">Post-Adaptation</th>
                <th className="py-2 pl-3 font-medium text-right">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBF7] dark:divide-[#222C27]">
              {assessment.hazards.map((h) => (
                <tr key={h.hazard}>
                  <td className="py-2.5 pr-4 font-medium text-[#1C2320] dark:text-[#ECF2EE]">
                    {h.hazard}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#5B6862] dark:text-[#96A69F]">
                    {h.primaryDriver}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {h.exposureIndex.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                    {h.mitigatedIndex.toFixed(1)}
                  </td>
                  <td className={`py-2.5 pl-3 text-right text-xs font-semibold ${levelTone(h.level)}`}>
                    {h.level}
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
            name: 'Adaptation Residual Scaling',
            formula: 'Risk_residual = Exposure × (1 - 0.45 · AdaptationFraction)',
            units: 'normalized index (0–100)',
          },
        ]}
        assumptions={[
          'Risk indices are transparent relative vulnerability demonstrations calibrated to warming, sea-level rise, precipitation shift, and urban imperviousness.',
          'Adaptation reduces maximum hazard damage by up to 45%, reflecting physical limits to infrastructure adaptation under high warming.',
        ]}
      />
    </div>
  );
}
