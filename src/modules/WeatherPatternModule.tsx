import React, { useMemo, useRef, useState } from 'react';
import {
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
import { Upload } from 'lucide-react';
import {
  generateSyntheticWeatherStationDataset,
  parseCsvText,
  WeatherStationRecord,
} from '../data/educationalDatasets';
import {
  calculateApparentTempC,
  calculateDewPointC,
  computeSummaryStatistics,
} from '../engine/climateModels';
import {
  ActionButton,
  CHART_COLORS,
  ChartToolbar,
  MetricBlock,
  ModelAssumptionsPanel,
  ModuleHeader,
  Panel,
} from '../components/ui/LabPrimitives';
import { exportChartSvgFromElement, exportRowsAsCsv } from '../utils/exportHelpers';

export function WeatherPatternModule() {
  const defaultRows = useMemo(() => generateSyntheticWeatherStationDataset(), []);
  const [rows, setRows] = useState<WeatherStationRecord[]>(defaultRows);
  const [datasetLabel, setDatasetLabel] = useState('Synthetic 30-Day Synoptic Station Telemetry');
  const [importError, setImportError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(10);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const chartRef = useRef<HTMLDivElement | null>(null);

  const enriched = useMemo(() => {
    return rows.map((r) => ({
      ...r,
      dewPointC: calculateDewPointC(r.tempC, r.humidityPct),
      apparentTempC: calculateApparentTempC(r.tempC, r.humidityPct, r.windSpeedMs),
    }));
  }, [rows]);

  const activeRecord = enriched.find((r) => r.day === selectedDay) || enriched[0];
  const tempStats = useMemo(() => computeSummaryStatistics(rows.map((r) => r.tempC)), [rows]);
  const pressureStats = useMemo(() => computeSummaryStatistics(rows.map((r) => r.pressureHpa)), [rows]);
  const windStats = useMemo(() => computeSummaryStatistics(rows.map((r) => r.windSpeedMs)), [rows]);

  // 8-sector compass wind rose counts
  const windRose = useMemo(() => {
    const sectors = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const counts = new Array(8).fill(0);
    const speedSum = new Array(8).fill(0);
    for (const r of rows) {
      const idx = Math.floor(((r.windDirDeg + 22.5) % 360) / 45);
      counts[idx] += 1;
      speedSum[idx] += r.windSpeedMs;
    }
    const maxCount = Math.max(1, ...counts);
    return sectors.map((label, i) => ({
      label,
      angleDeg: i * 45,
      count: counts[i],
      avgSpeed: counts[i] ? speedSum[i] / counts[i] : 0,
      norm: counts[i] / maxCount,
    }));
  }, [rows]);

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseCsvText(text);
      const mapped: WeatherStationRecord[] = parsed.rows.map((r, idx) => ({
        day: Number(r.day ?? idx + 1),
        dateLabel: String(r.dateLabel ?? r.date ?? `Day ${idx + 1}`),
        tempC: Number(r.tempC ?? r.temp ?? 18),
        minTempC: Number(r.minTempC ?? Number(r.tempC ?? 18) - 4),
        maxTempC: Number(r.maxTempC ?? Number(r.tempC ?? 18) + 4),
        humidityPct: Number(r.humidityPct ?? r.humidity ?? 60),
        windSpeedMs: Number(r.windSpeedMs ?? r.wind ?? 4),
        windDirDeg: Number(r.windDirDeg ?? r.windDir ?? 210),
        pressureHpa: Number(r.pressureHpa ?? r.pressure ?? 1013),
        precipMm: Number(r.precipMm ?? r.precip ?? 0),
      }));
      if (mapped.length < 2) throw new Error('Weather CSV needs at least 2 observations.');
      setRows(mapped);
      setSelectedDay(mapped[0].day);
      setDatasetLabel(`Imported Weather File: ${file.name}`);
    } catch (err) {
      setImportError((err as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        title="Weather Pattern Explorer"
        subtitle="Inspect short-term synoptic temperature, barometric pressure troughs, wind vectors, relative humidity, and dew point from station time series or custom CSV weather imports."
        dataLabel={datasetLabel}
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleImportCsv}
            />
            <ActionButton variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" />
              Import Weather CSV
            </ActionButton>
            <ChartToolbar
              onReset={() => {
                setRows(defaultRows);
                setSelectedDay(10);
                setDatasetLabel('Synthetic 30-Day Synoptic Station Telemetry');
                setImportError(null);
              }}
              onExportCsv={() =>
                exportRowsAsCsv(
                  'synoptic_weather_inspection.csv',
                  ['day', 'dateLabel', 'tempC', 'dewPointC', 'apparentTempC', 'humidityPct', 'windSpeedMs', 'windDirDeg', 'pressureHpa', 'precipMm'],
                  enriched as unknown as Record<string, string | number>[]
                )
              }
              onExportSvg={() => exportChartSvgFromElement(chartRef.current, 'weather_synoptic.svg')}
            />
          </>
        }
      />

      {/* Explicit Weather vs Climate Distinction Notice */}
      <div className="bg-[#F3F0F8] dark:bg-[#1B1D26] border border-[#DDD4EE] dark:border-[#323047] rounded-xl px-4 py-3 text-xs text-[#3C3357] dark:text-[#CFC5EA] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <strong className="font-semibold">Scientific Scope Notice — Weather vs. Climate:</strong>{' '}
          This module analyzes short-term atmospheric states (days to weeks: synoptic pressure fronts, humidity, and wind). It does <em>not</em> represent multi-decadal climate projections (typically 30+ year statistical averages).
        </div>
      </div>

      {importError && (
        <div className="px-4 py-2.5 rounded-lg text-xs bg-[#FDF2F2] text-[#991B1B] border border-[#F3C5C5] dark:bg-[#2E1818] dark:text-[#FCA5A5]">
          {importError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricBlock
          label={`Selected Day Mean Temp (${activeRecord.dateLabel})`}
          value={activeRecord.tempC.toFixed(1)}
          unit="°C"
          delta={`Dew Point ${activeRecord.dewPointC.toFixed(1)} °C · Feels like ${activeRecord.apparentTempC.toFixed(1)} °C`}
        />
        <MetricBlock
          label="Barometric Pressure"
          value={activeRecord.pressureHpa.toFixed(1)}
          unit="hPa"
          delta={`30-day range ${pressureStats.min}–${pressureStats.max} hPa`}
          tone={activeRecord.pressureHpa < 1008 ? 'warning' : 'neutral'}
        />
        <MetricBlock
          label="Relative Humidity & Rain"
          value={activeRecord.humidityPct}
          unit="%"
          delta={`Precipitation: ${activeRecord.precipMm.toFixed(1)} mm`}
        />
        <MetricBlock
          label="Wind Velocity & Direction"
          value={activeRecord.windSpeedMs.toFixed(1)}
          unit="m/s"
          delta={`Bearing ${activeRecord.windDirDeg}° · Series avg ${windStats.mean.toFixed(1)} m/s`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel
          className="xl:col-span-8"
          title="Synoptic Temperature, Dew Point & Barometric Pressure"
          description="Passing low-pressure troughs correspond to elevated humidity, wind gusts, and frontal precipitation."
        >
          <div ref={chartRef} className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={enriched} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFF1" strokeOpacity={0.55} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 10, fill: '#627069' }} />
                <YAxis yAxisId="temp" unit="°C" tick={{ fontSize: 11, fill: '#627069' }} />
                <YAxis
                  yAxisId="press"
                  orientation="right"
                  domain={[995, 1026]}
                  unit=" hPa"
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
                  yAxisId="temp"
                  dataKey="precipMm"
                  name="Precipitation (mm)"
                  fill={CHART_COLORS.sage}
                  fillOpacity={0.45}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="tempC"
                  name="Air Temperature (°C)"
                  stroke={CHART_COLORS.forest}
                  strokeWidth={2.4}
                  dot={false}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="dewPointC"
                  name="Dew Point (°C)"
                  stroke={CHART_COLORS.emerald}
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                  dot={false}
                />
                <Line
                  yAxisId="press"
                  type="monotone"
                  dataKey="pressureHpa"
                  name="Pressure (hPa)"
                  stroke={CHART_COLORS.lavender}
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Interactive SVG Wind Rose + Day Inspector */}
        <Panel
          className="xl:col-span-4 space-y-4"
          title="Directional Wind Rose"
          description="Frequency distribution across 8 compass bearings over the loaded station window."
        >
          <div className="flex justify-center">
            <svg viewBox="0 0 220 220" className="w-52 h-52">
              {[25, 50, 75].map((r) => (
                <circle
                  key={r}
                  cx={110}
                  cy={110}
                  r={r}
                  fill="none"
                  stroke="#DFD8EE"
                  strokeDasharray="2 3"
                />
              ))}
              <line x1={110} y1={25} x2={110} y2={195} stroke="#E5DFF1" />
              <line x1={25} y1={110} x2={195} y2={110} stroke="#E5DFF1" />
              {windRose.map((s) => {
                const rad = ((s.angleDeg - 90) * Math.PI) / 180;
                const len = 12 + s.norm * 63;
                const x2 = 110 + Math.cos(rad) * len;
                const y2 = 110 + Math.sin(rad) * len;
                const lx = 110 + Math.cos(rad) * 92;
                const ly = 110 + Math.sin(rad) * 92 + 4;
                return (
                  <g key={s.label}>
                    <line
                      x1={110}
                      y1={110}
                      x2={x2}
                      y2={y2}
                      stroke={CHART_COLORS.forest}
                      strokeWidth={s.count > 0 ? 7 : 1}
                      strokeLinecap="round"
                      strokeOpacity={0.82}
                    />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      fontSize={10}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#5B6862"
                    >
                      {s.label}
                    </text>
                  </g>
                );
              })}
              <circle cx={110} cy={110} r={4} fill={CHART_COLORS.lavender} />
            </svg>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
              Inspect Synoptic Observation Day
            </label>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
            >
              {enriched.map((r) => (
                <option key={r.day} value={r.day}>
                  {r.dateLabel} — {r.tempC}°C · {r.pressureHpa} hPa · {r.windSpeedMs} m/s
                </option>
              ))}
            </select>
            <div className="text-[11px] text-[#5B6862] dark:text-[#96A69F] pt-1">
              Window mean temp: <span className="font-mono">{tempStats.mean}°C</span> · Std dev:{' '}
              <span className="font-mono">{tempStats.stdDev}°C</span>
            </div>
          </div>
        </Panel>
      </div>

      <ModelAssumptionsPanel
        equations={[
          {
            name: 'Magnus-Tetens Dew Point Approximation',
            formula: 'T_d = [243.04 · (ln(RH/100) + 17.625·T/(243.04+T))] / [17.625 - α]',
            units: '°C (RH in %)',
          },
          {
            name: 'Steadman Apparent Temperature',
            formula: 'AT = T + 0.33·e - 0.70·v_wind - 4.0',
            units: '°C (v_wind in m/s, e in hPa)',
          },
        ]}
        assumptions={[
          'Default 30-day series is a synthetic mid-latitude weather station record illustrating frontal troughs.',
          'Custom CSV uploads support columns: day, dateLabel, tempC, humidityPct, windSpeedMs, windDirDeg, pressureHpa, precipMm.',
        ]}
      />
    </div>
  );
}
