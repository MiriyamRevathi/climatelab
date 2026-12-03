import React, { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { generateSyntheticGlobalTemperatureDataset } from '../data/educationalDatasets';
import {
  TemperatureDisplayUnit,
  computeLinearRegression,
  computeMovingAverage,
  computeSummaryStatistics,
  convertTemperatureAnomalyDelta,
} from '../engine/climateModels';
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

type RegionKey =
  | 'globalAnomalyC'
  | 'arcticAnomalyC'
  | 'northernMidLatC'
  | 'tropicsAnomalyC'
  | 'southernOceanC';

const REGIONS: { key: RegionKey; label: string; color: string; latBand: string }[] = [
  { key: 'globalAnomalyC', label: 'Global Mean', color: CHART_COLORS.forest, latBand: '90°S–90°N' },
  { key: 'arcticAnomalyC', label: 'Arctic Polar Band', color: CHART_COLORS.terracotta, latBand: '66°N–90°N' },
  { key: 'northernMidLatC', label: 'Northern Mid-Latitudes', color: CHART_COLORS.lavender, latBand: '30°N–66°N' },
  { key: 'tropicsAnomalyC', label: 'Equatorial Tropics', color: CHART_COLORS.amber, latBand: '30°S–30°N' },
  { key: 'southernOceanC', label: 'Southern Ocean', color: CHART_COLORS.sage, latBand: '60°S–30°S' },
];

export function TemperatureExplorerModule() {
  const fullDataset = useMemo(() => generateSyntheticGlobalTemperatureDataset(), []);
  const [startYear, setStartYear] = useState(1900);
  const [endYear, setEndYear] = useState(2025);
  const [primaryRegion, setPrimaryRegion] = useState<RegionKey>('globalAnomalyC');
  const [compareRegion, setCompareRegion] = useState<RegionKey>('arcticAnomalyC');
  const [smoothingWindow, setSmoothingWindow] = useState(10);
  const [displayUnit, setDisplayUnit] = useState<TemperatureDisplayUnit>('C');
  const chartRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(
    () => fullDataset.filter((r) => r.year >= startYear && r.year <= endYear),
    [fullDataset, startYear, endYear]
  );

  const analysis = useMemo(() => {
    const years = filtered.map((r) => r.year);
    const primaryVals = filtered.map((r) => convertTemperatureAnomalyDelta(r[primaryRegion], displayUnit));
    const compareVals = filtered.map((r) => convertTemperatureAnomalyDelta(r[compareRegion], displayUnit));
    const regression = computeLinearRegression(years, primaryVals);
    const stats = computeSummaryStatistics(primaryVals);
    const ma = computeMovingAverage(primaryVals, smoothingWindow);

    const chartData = filtered.map((r, idx) => ({
      year: r.year,
      primary: primaryVals[idx],
      compare: compareVals[idx],
      movingAvg: ma[idx],
      trendLine: Math.round((regression.slope * r.year + regression.intercept) * 1000) / 1000,
    }));

    const latest = filtered[filtered.length - 1] || fullDataset[fullDataset.length - 1];
    return { regression, stats, chartData, latest, compareMean: computeSummaryStatistics(compareVals).mean };
  }, [filtered, primaryRegion, compareRegion, smoothingWindow, displayUnit, fullDataset]);

  const primaryMeta = REGIONS.find((r) => r.key === primaryRegion)!;
  const compareMeta = REGIONS.find((r) => r.key === compareRegion)!;

  // Map anomaly value to warm-emerald-terracotta palette (no blue dominance)
  const anomalyBandColor = (val: number): string => {
    if (val >= 2.2) return '#9E2A2B';
    if (val >= 1.5) return '#C8553D';
    if (val >= 1.0) return '#D9822B';
    if (val >= 0.4) return '#9B8EC4';
    return '#52796F';
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Global Temperature Explorer"
        subtitle="Inspect temperature anomaly time series across latitude bands, configure observation windows, compare polar amplification against global means, and evaluate linear trend fits."
        dataLabel="Synthetic Educational Baseline Dataset (1880–2025) · Not Official Historical Observations"
        actions={
          <ChartToolbar
            onReset={() => {
              setStartYear(1900);
              setEndYear(2025);
              setPrimaryRegion('globalAnomalyC');
              setCompareRegion('arcticAnomalyC');
              setSmoothingWindow(10);
              setDisplayUnit('C');
            }}
            onExportCsv={() =>
              exportRowsAsCsv(
                `temperature_explorer_${startYear}_${endYear}.csv`,
                ['year', 'primary', 'compare', 'movingAvg', 'trendLine'],
                analysis.chartData
              )
            }
            onExportSvg={() =>
              exportChartSvgFromElement(chartRef.current, `temperature_trend_${startYear}_${endYear}.svg`)
            }
          />
        }
      />

      {/* Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Linear Trend (${primaryMeta.label})`}
          value={`${analysis.regression.trendPerDecade >= 0 ? '+' : ''}${analysis.regression.trendPerDecade.toFixed(3)}`}
          unit={`°${displayUnit} / dec`}
          delta={`OLS fit R² = ${analysis.regression.rSquared.toFixed(3)} · SE ${analysis.regression.standardError.toFixed(3)}`}
          tone={analysis.regression.trendPerDecade > 0.15 ? 'warning' : 'neutral'}
        />
        <MetricBlock
          label={`Period Mean (${startYear}–${endYear})`}
          value={`${analysis.stats.mean >= 0 ? '+' : ''}${analysis.stats.mean.toFixed(2)}`}
          unit="°C"
          delta={`Median ${analysis.stats.median.toFixed(2)} °C · SD ${analysis.stats.stdDev.toFixed(2)} °C`}
        />
        <MetricBlock
          label={`Peak Anomaly (${primaryMeta.label})`}
          value={`+${analysis.stats.max.toFixed(2)}`}
          unit="°C"
          delta={`Min ${analysis.stats.min.toFixed(2)} °C · P90 +${analysis.stats.p90.toFixed(2)} °C`}
          tone="critical"
        />
        <MetricBlock
          label={`Comparison Mean (${compareMeta.label})`}
          value={`${analysis.compareMean >= 0 ? '+' : ''}${analysis.compareMean.toFixed(2)}`}
          unit="°C"
          delta={`Amplification ratio: ${(
            analysis.compareMean / (Math.abs(analysis.stats.mean) > 0.05 ? analysis.stats.mean : 0.1)
          ).toFixed(2)}×`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Parameter Controls */}
        <Panel className="xl:col-span-4 space-y-5" title="Time Range & Region Controls">
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
              Primary Climate Band
            </label>
            <select
              value={primaryRegion}
              onChange={(e) => setPrimaryRegion(e.target.value as RegionKey)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            >
              {REGIONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label} ({r.latBand})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
              Comparison Climate Band
            </label>
            <select
              value={compareRegion}
              onChange={(e) => setCompareRegion(e.target.value as RegionKey)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            >
              {REGIONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label} ({r.latBand})
                </option>
              ))}
            </select>
          </div>

          <ParameterSlider
            label="Start Year"
            value={startYear}
            min={1880}
            max={Math.min(2015, endYear - 10)}
            step={5}
            onChange={setStartYear}
          />
          <ParameterSlider
            label="End Year"
            value={endYear}
            min={Math.max(1895, startYear + 10)}
            max={2025}
            step={1}
            onChange={setEndYear}
          />
          <ParameterSlider
            label="Moving Average Window"
            value={smoothingWindow}
            min={3}
            max={25}
            step={1}
            unit="yr"
            onChange={setSmoothingWindow}
          />

          {/* Geographic Latitudinal Thermal Band Visualization */}
          <div className="pt-3 border-t border-[#EFEBF7] dark:border-[#242F2A]">
            <div className="text-xs font-semibold text-[#2E3833] dark:text-[#D1DDD6] mb-2">
              Latitudinal Anomaly Profile ({endYear} Snapshot)
            </div>
            <svg viewBox="0 0 320 154" className="w-full h-auto rounded-lg border border-[#E5DFF1] dark:border-[#26312C]">
              {[
                { y: 0, h: 30, label: 'Arctic (66°N–90°N)', val: analysis.latest.arcticAnomalyC },
                { y: 30, h: 32, label: 'N. Mid-Lat (30°N–66°N)', val: analysis.latest.northernMidLatC },
                { y: 62, h: 34, label: 'Tropics (30°S–30°N)', val: analysis.latest.tropicsAnomalyC },
                { y: 96, h: 30, label: 'Global Mean', val: analysis.latest.globalAnomalyC },
                { y: 126, h: 28, label: 'Southern Ocean', val: analysis.latest.southernOceanC },
              ].map((band) => (
                <g key={band.label}>
                  <rect
                    x={0}
                    y={band.y}
                    width={320}
                    height={band.h}
                    fill={anomalyBandColor(band.val)}
                    fillOpacity={0.86}
                  />
                  <line x1={0} y1={band.y} x2={320} y2={band.y} stroke="#FFFFFF" strokeOpacity={0.25} />
                  <text x={10} y={band.y + band.h / 2 + 4} fill="#FFFFFF" fontSize={10.5} fontWeight={500}>
                    {band.label}
                  </text>
                  <text
                    x={310}
                    y={band.y + band.h / 2 + 4}
                    textAnchor="end"
                    fill="#FFFFFF"
                    fontSize={11}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                  >
                    {band.val >= 0 ? '+' : ''}
                    {band.val.toFixed(2)} °C
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </Panel>

        {/* Main Anomaly Chart */}
        <Panel
          className="xl:col-span-8"
          title={`Temperature Anomaly Time Series (${startYear}–${endYear})`}
          description="Annual anomaly relative to pre-industrial synthetic baseline, with moving average and OLS regression fit."
        >
          <div ref={chartRef} className="h-[420px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={analysis.chartData} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#627069' }} />
                <YAxis unit={`°${displayUnit}`} tick={{ fontSize: 11, fill: '#627069' }} />
                <ReferenceLine y={0} stroke="#738079" strokeDasharray="2 2" />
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
                  dataKey="primary"
                  name={`${primaryMeta.label} (Annual)`}
                  stroke={primaryMeta.color}
                  strokeWidth={1.5}
                  strokeOpacity={0.55}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="movingAvg"
                  name={`${smoothingWindow}-yr Moving Avg`}
                  stroke={CHART_COLORS.forest}
                  strokeWidth={2.6}
                  dot={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="compare"
                  name={`${compareMeta.label} (Compare)`}
                  stroke={CHART_COLORS.lavender}
                  strokeWidth={1.8}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="trendLine"
                  name="OLS Linear Trend"
                  stroke={CHART_COLORS.amber}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Ordinary Least Squares Trend',
            formula: 'β₁ = Σ(xᵢ - x̄)(yᵢ - ȳ) / Σ(xᵢ - x̄)²',
            units: '°C / year (×10 for °C / decade)',
          },
          {
            name: 'Coefficient of Determination',
            formula: 'R² = [Σ(xᵢ - x̄)(yᵢ - ȳ)]² / [Σ(xᵢ - x̄)² · Σ(yᵢ - ȳ)²]',
            units: 'dimensionless (0 to 1)',
          },
        ]}
        assumptions={[
          'Dataset is a deterministic synthetic educational series illustrating multi-decadal warming and polar amplification.',
          'Anomalies are expressed relative to a synthetic late-19th-century reference baseline.',
          'Linear OLS trends summarize average rate of change over the chosen sub-interval and do not capture non-linear acceleration.',
        ]}
      />
    </div>
  );
}
