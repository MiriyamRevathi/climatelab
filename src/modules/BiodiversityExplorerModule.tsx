import React, { useMemo, useRef } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import { BiodiversityParams } from '../types/climate';
import { runBiodiversityModel } from '../engine/climateModels';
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

interface BiodiversityExplorerModuleProps {
  params: BiodiversityParams;
  onChange: (next: BiodiversityParams) => void;
}

export function BiodiversityExplorerModule({
  params,
  onChange,
}: BiodiversityExplorerModuleProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const sim = useMemo(() => runBiodiversityModel(params), [params]);

  const update = (patch: Partial<BiodiversityParams>) => onChange({ ...params, ...patch });

  const tierColor = (tier: string) =>
    tier === 'Critical'
      ? CHART_COLORS.terracotta
      : tier === 'High'
      ? CHART_COLORS.amber
      : tier === 'Moderate'
      ? CHART_COLORS.lavender
      : CHART_COLORS.emerald;

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Biodiversity & Ecosystem Explorer"
        subtitle="Explore how global warming, habitat fragmentation, protected-area conservation, and ocean acidification affect biome thermal suitability and species richness retention."
        dataLabel="Species-Area Relationship (SAR) & Thermal Niche Exceedance Model"
        actions={
          <ChartToolbar
            onReset={() =>
              onChange({
                warmingC: 2.3,
                habitatLossPct: 22,
                conservationProtectionPct: 30,
                oceanPhDrop: 0.24,
              })
            }
            onExportCsv={() =>
              exportRowsAsCsv(
                'biodiversity_biome_impacts.csv',
                ['biome', 'habitatIntactPct', 'thermalSuitabilityPct', 'speciesRetentionPct', 'riskTier', 'keyIndicator'],
                sim.biomes as unknown as Record<string, string | number>[]
              )
            }
            onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'biodiversity_retention.svg')}
          />
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label="Mean Ecosystem Species Retention"
          value={sim.meanSpeciesIndex.toFixed(1)}
          unit="%"
          delta="Across 6 representative global biomes"
          tone={sim.meanSpeciesIndex >= 75 ? 'positive' : sim.meanSpeciesIndex >= 58 ? 'warning' : 'critical'}
        />
        <MetricBlock
          label="High / Critical Risk Biomes"
          value={sim.atRiskBiomeCount}
          unit="/ 6"
          delta="Biomes below 65% species retention"
          tone={sim.atRiskBiomeCount >= 3 ? 'critical' : sim.atRiskBiomeCount >= 1 ? 'warning' : 'positive'}
        />
        <MetricBlock
          label="Effective Habitat Intactness"
          value={sim.biomes[0]?.habitatIntactPct.toFixed(1) || '0'}
          unit="%"
          delta={`Mitigated by ${params.conservationProtectionPct}% protected-area buffer`}
        />
        <MetricBlock
          label="Ocean Surface Acidification Shift"
          value={`-${params.oceanPhDrop.toFixed(2)}`}
          unit="pH"
          delta="Primary stressor for calcifying reefs"
          tone={params.oceanPhDrop > 0.25 ? 'critical' : 'warning'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-5" title="Ecological Stressor Parameters">
          <ParameterSlider
            label="Global Warming Anomaly"
            value={params.warmingC}
            min={1.0}
            max={4.5}
            step={0.1}
            unit="°C"
            onChange={(v) => update({ warmingC: v })}
          />
          <ParameterSlider
            label="Gross Habitat Conversion / Loss"
            value={params.habitatLossPct}
            min={0}
            max={65}
            step={1}
            unit="%"
            onChange={(v) => update({ habitatLossPct: v })}
          />
          <ParameterSlider
            label="Protected Area & Corridor Coverage"
            value={params.conservationProtectionPct}
            min={5}
            max={60}
            step={5}
            unit="%"
            helpText="30×30 target = 30%"
            onChange={(v) => update({ conservationProtectionPct: v })}
          />
          <ParameterSlider
            label="Ocean Surface pH Decline"
            value={params.oceanPhDrop}
            min={0.05}
            max={0.45}
            step={0.01}
            unit="pH"
            onChange={(v) => update({ oceanPhDrop: v })}
          />
        </Panel>

        <div className="xl:col-span-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Panel
            title="Species Retention Index by Biome (%)"
            description="Combined habitat area retention and thermal/pH suitability."
          >
            <div ref={chartRef} className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sim.biomes}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                  <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#627069' }} />
                  <YAxis
                    type="category"
                    dataKey="biome"
                    width={130}
                    tick={{ fontSize: 10.5, fill: '#3E4A44' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#DFD8EE',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="speciesRetentionPct" name="Species Retention (%)" radius={[0, 4, 4, 0]}>
                    {sim.biomes.map((b) => (
                      <Cell key={b.biome} fill={tierColor(b.riskTier)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel
            title="Thermal & Ecological Suitability Profile"
            description="Polygonal comparison of remaining niche viability across major biomes."
          >
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={sim.biomes}>
                  <PolarGrid stroke="#DFD8EE" />
                  <PolarAngleAxis
                    dataKey="biome"
                    tick={{ fontSize: 9.5, fill: '#4A5550' }}
                    tickFormatter={(v: string) => v.split(' ')[0]}
                  />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="Thermal Suitability (%)"
                    dataKey="thermalSuitabilityPct"
                    stroke={CHART_COLORS.forest}
                    fill={CHART_COLORS.emerald}
                    fillOpacity={0.32}
                  />
                  <Radar
                    name="Species Retention (%)"
                    dataKey="speciesRetentionPct"
                    stroke={CHART_COLORS.lavender}
                    fill={CHART_COLORS.lavender}
                    fillOpacity={0.22}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="Biome Vulnerability & Indicator Table">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5DFF1] dark:border-[#26312C] text-xs text-[#5B6862] dark:text-[#96A69F]">
                <th className="py-2 pr-4 font-medium">Ecosystem / Biome</th>
                <th className="py-2 px-3 font-medium">Primary Ecological Indicator</th>
                <th className="py-2 px-3 font-medium text-right">Thermal Suitability</th>
                <th className="py-2 px-3 font-medium text-right">Species Retention</th>
                <th className="py-2 pl-3 font-medium text-right">Risk Tier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEBF7] dark:divide-[#222C27]">
              {sim.biomes.map((b) => (
                <tr key={b.biome}>
                  <td className="py-2.5 pr-4 font-medium text-[#1C2320] dark:text-[#ECF2EE]">
                    {b.biome}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#5B6862] dark:text-[#96A69F]">
                    {b.keyIndicator}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {b.thermalSuitabilityPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                    {b.speciesRetentionPct.toFixed(1)}%
                  </td>
                  <td
                    className="py-2.5 pl-3 text-right text-xs font-semibold"
                    style={{ color: tierColor(b.riskTier) }}
                  >
                    {b.riskTier}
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
            name: 'Species-Area Relationship (MacArthur & Wilson)',
            formula: 'S / S₀ = (A / A₀)^z',
            units: 'z ∈ [0.22, 0.30] biome-dependent exponent',
          },
          {
            name: 'Composite Retention Index',
            formula: 'I_species = (S / S₀) × ThermalSuitability(ΔT, ΔpH)',
            units: '% relative to pre-disturbance richness',
          },
        ]}
        assumptions={[
          'Protected-area coverage mitigates effective habitat fragmentation by up to 55% at full implementation.',
          'Coral reef sensitivity weights both thermal bleaching exceedance above +1.4 °C and carbonate saturation decline from ocean pH drop.',
        ]}
      />
    </div>
  );
}
