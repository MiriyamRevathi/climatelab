import React, { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Upload } from 'lucide-react';
import {
  generateSyntheticHistoricalDataset,
  inferDatasetColumnMapping,
  parseCsvWithDiagnostics,
} from '../data/educationalDatasets';
import {
  computeLinearRegression,
  computeMovingAverage,
  computeSummaryStatistics,
  detectAnomalies,
} from '../engine/climateModels';
import { uploadDatasetCsv } from '../services/projectApi';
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
import { exportChartSvgFromElement, exportRowsAsCsv } from '../utils/exportHelpers';

export function HistoricalExplorerModule() {
  const defaultRows = useMemo(
    () =>
      generateSyntheticHistoricalDataset() as unknown as Record<string, string | number>[],
    []
  );
  const [rows, setRows] = useState<Record<string, string | number>[]>(defaultRows);
  const [headers, setHeaders] = useState<string[]>([
    'year',
    'tempAnomalyC',
    'co2Ppm',
    'ch4Ppb',
    'seaLevelMm',
    'solarIrradianceWm2',
  ]);
  const [sourceLabel, setSourceLabel] = useState(
    'Synthetic Educational Historical Proxy Dataset (1850–2025) · Not Official Records'
  );
  const [selectedVar, setSelectedVar] = useState('tempAnomalyC');
  const [zThreshold, setZThreshold] = useState(1.8);
  const [splitYear, setSplitYear] = useState(1975);
  const [maWindow, setMaWindow] = useState(10);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);

  const columnMapping = useMemo(() => inferDatasetColumnMapping(headers, rows), [headers, rows]);
  const numericColumns = columnMapping.numericColumns;

  const activeCol = numericColumns.includes(selectedVar)
    ? selectedVar
    : numericColumns[0] || 'tempAnomalyC';

  const analysis = useMemo(() => {
    const xs = rows.map((r, i) => Number(r[columnMapping.timeColumn] ?? r.year ?? i + 1));
    const ys = rows.map((r) => Number(r[activeCol] ?? 0));
    const reg = computeLinearRegression(xs, ys);
    const ma = computeMovingAverage(ys, maWindow);
    const anomalies = detectAnomalies(ys, zThreshold);
    const anomalyIndices = new Set(anomalies.map((a) => a.index));

    const periodA = ys.filter((_, i) => xs[i] < splitYear);
    const periodB = ys.filter((_, i) => xs[i] >= splitYear);
    const statsA = computeSummaryStatistics(periodA);
    const statsB = computeSummaryStatistics(periodB);

    const chartData = rows.map((r, i) => ({
      x: xs[i],
      value: ys[i],
      movingAvg: ma[i],
      trend: Math.round((reg.slope * xs[i] + reg.intercept) * 1000) / 1000,
      anomalyVal: anomalyIndices.has(i) ? ys[i] : null,
    }));

    return { reg, anomalies, statsA, statsB, chartData, minX: Math.min(...xs), maxX: Math.max(...xs) };
  }, [rows, headers, activeCol, zThreshold, splitYear, maWindow]);

  const handleUploadCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = parseCsvWithDiagnostics(text);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      const firstNum = parsed.headers.find(
        (h) => h.toLowerCase() !== 'year' && typeof parsed.rows[0]?.[h] === 'number'
      );
      if (firstNum) setSelectedVar(firstNum);
      setSourceLabel(`User Imported Local Dataset: ${file.name}`);

      // Also save locally into data/datasets/ via Express file API
      try {
        await uploadDatasetCsv(file.name.replace(/\.csv$/i, ''), text);
        const warnNote = parsed.skippedRows.length > 0 ? ` (${parsed.skippedRows.length} malformed rows skipped)` : '';
        setStatusMsg(`Imported and archived "${file.name}" into local data/datasets/ folder${warnNote}.`);
      } catch {
        setStatusMsg(`Loaded "${file.name}" into browser workspace.`);
      }
    } catch (err) {
      setStatusMsg(`CSV Error: ${(err as Error).message}`);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Historical Climate Explorer"
        subtitle="Import historical CSV datasets, compare multi-decade time periods, fit linear regression trends, and automatically flag z-score statistical anomalies."
        dataLabel={sourceLabel}
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleUploadCsv}
            />
            <ActionButton variant="primary" onClick={() => fileRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" />
              Import Historical CSV
            </ActionButton>
            <ChartToolbar
              onReset={() => {
                setRows(defaultRows);
                setHeaders(['year', 'tempAnomalyC', 'co2Ppm', 'ch4Ppb', 'seaLevelMm', 'solarIrradianceWm2']);
                setSelectedVar('tempAnomalyC');
                setZThreshold(1.8);
                setSplitYear(1975);
                setMaWindow(10);
                setSourceLabel('Synthetic Educational Historical Proxy Dataset (1850–2025) · Not Official Records');
                setStatusMsg(null);
              }}
              onExportCsv={() =>
                exportRowsAsCsv(
                  `historical_analysis_${activeCol}.csv`,
                  ['x', 'value', 'movingAvg', 'trend', 'anomalyVal'],
                  analysis.chartData
                )
              }
              onExportSvg={() => exportChartSvgFromElement(chartRef.current, `historical_${activeCol}.svg`)}
            />
          </>
        }
      />

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-lg text-xs bg-[#EEF6F1] text-[#1B4332] border border-[#CBE0D4] dark:bg-[#162C22] dark:text-[#6EE7B7] dark:border-[#244D3B]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Period A Mean (< ${splitYear})`}
          value={analysis.statsA.mean.toFixed(2)}
          delta={`n = ${analysis.statsA.count} · SD ${analysis.statsA.stdDev.toFixed(2)}`}
        />
        <MetricBlock
          label={`Period B Mean (≥ ${splitYear})`}
          value={analysis.statsB.mean.toFixed(2)}
          delta={`Shift: ${analysis.statsB.mean - analysis.statsA.mean >= 0 ? '+' : ''}${(analysis.statsB.mean - analysis.statsA.mean).toFixed(2)}`}
          tone="warning"
        />
        <MetricBlock
          label="OLS Decadal Trend"
          value={`${analysis.reg.trendPerDecade >= 0 ? '+' : ''}${analysis.reg.trendPerDecade.toFixed(3)}`}
          unit="/ dec"
          delta={`R² = ${analysis.reg.rSquared.toFixed(3)}`}
        />
        <MetricBlock
          label={`Detected Anomalies (|z| ≥ ${zThreshold})`}
          value={analysis.anomalies.length}
          unit="pts"
          delta={`Out of ${rows.length} total observations`}
          tone={analysis.anomalies.length > 0 ? 'warning' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 space-y-5" title="Analysis & Period Controls">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
              Target Variable Column
            </label>
            <select
              value={activeCol}
              onChange={(e) => setSelectedVar(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            >
              {numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <ParameterSlider
            label="Period Comparison Split Year"
            value={splitYear}
            min={Math.min(analysis.minX + 10, analysis.maxX - 10)}
            max={Math.max(analysis.minX + 10, analysis.maxX - 10)}
            step={5}
            onChange={setSplitYear}
          />
          <ParameterSlider
            label="Moving Average Window"
            value={maWindow}
            min={3}
            max={30}
            step={1}
            unit="yr"
            onChange={setMaWindow}
          />
          <ParameterSlider
            label="Anomaly Z-Score Threshold"
            value={zThreshold}
            min={1.0}
            max={3.0}
            step={0.1}
            unit="σ"
            onChange={setZThreshold}
          />

          <div className="pt-3 border-t border-[#EFEBF7] dark:border-[#242F2A] space-y-2">
            <div className="text-xs font-semibold text-[#2E3833] dark:text-[#D1DDD6]">
              Top Flagged Anomalies
            </div>
            {analysis.anomalies.length === 0 ? (
              <p className="text-xs text-[#5B6862] dark:text-[#96A69F]">
                No data points exceed |z| ≥ {zThreshold}. Lower threshold to inspect tail events.
              </p>
            ) : (
              <div className="max-h-44 overflow-y-auto divide-y divide-[#EFEBF7] dark:divide-[#222C27] text-xs font-mono">
                {analysis.anomalies.slice(-10).reverse().map((a) => (
                  <div key={a.index} className="py-1.5 flex items-center justify-between">
                    <span>{analysis.chartData[a.index]?.x}</span>
                    <span>{a.value}</span>
                    <span className="text-[#B9382C] dark:text-[#F87171]">
                      z = {a.zScore > 0 ? '+' : ''}{a.zScore}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>

        <Panel
          className="xl:col-span-8"
          title={`Historical Series & Anomaly Detection — ${activeCol}`}
          description="Annual series, 10-year moving average, OLS trend, and flagged statistical outliers."
        >
          <div ref={chartRef} className="h-[410px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={analysis.chartData} margin={{ top: 10, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis dataKey="x" tick={{ fontSize: 11, fill: '#627069' }} />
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
                <Line
                  type="monotone"
                  dataKey="value"
                  name={activeCol}
                  stroke={CHART_COLORS.sage}
                  strokeWidth={1.6}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="movingAvg"
                  name={`${maWindow}-yr Moving Avg`}
                  stroke={CHART_COLORS.forest}
                  strokeWidth={2.5}
                  dot={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="trend"
                  name="OLS Linear Fit"
                  stroke={CHART_COLORS.lavender}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                />
                <Scatter
                  dataKey="anomalyVal"
                  name={`Anomaly (|z| ≥ ${zThreshold})`}
                  fill={CHART_COLORS.terracotta}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Standardized Z-Score Anomaly',
            formula: 'z_i = (x_i - μ) / σ',
            units: 'standard deviations (σ)',
          },
        ]}
        assumptions={[
          'Built-in series is a synthetic educational dataset clearly marked as non-observational.',
          'Users can import real local CSV climate datasets (e.g., GISTEMP, HadCRUT, Mauna Loa CO₂) for offline trend & period analysis.',
        ]}
      />
    </div>
  );
}
