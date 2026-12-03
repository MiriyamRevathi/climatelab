import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Download, RotateCcw } from 'lucide-react';

/**
 * Shared scientific color palette for charts (strictly non-blue-dominant):
 * Forest Green, Emerald, Botanical Sage, Soft Lavender, Deep Plum, Warm Amber, Terracotta
 */
export const CHART_COLORS = {
  forest: '#1B4332',
  emerald: '#10B981',
  sage: '#52796F',
  lavender: '#7C6FA6',
  plum: '#5C4B8A',
  amber: '#C27803',
  terracotta: '#B9382C',
  olive: '#658B3B',
  charcoal: '#4A5550',
};

export function ModuleHeader({
  title,
  subtitle,
  dataLabel,
  actions,
}: {
  title: string;
  subtitle: string;
  dataLabel?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E5DFF1] dark:border-[#26312C]">
      <div className="space-y-1.5 max-w-3xl">
        {dataLabel && (
          <div className="text-xs font-medium text-[#6D5B97] dark:text-[#B8A9E3] tracking-wide">
            {dataLabel}
          </div>
        )}
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#1C2320] dark:text-[#ECF2EE]">
          {title}
        </h1>
        <p className="text-sm text-[#4A5550] dark:text-[#A4B3AC] leading-relaxed">
          {subtitle}
        </p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-white dark:bg-[#171E1B] border border-[#E5DFF1] dark:border-[#26312C] rounded-xl p-5 ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            {title && (
              <h2 className="text-base font-semibold text-[#1C2320] dark:text-[#ECF2EE]">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-[#5B6862] dark:text-[#96A69F] mt-0.5">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricBlock({
  label,
  value,
  unit,
  delta,
  tone = 'neutral',
}: {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'critical';
}) {
  const toneClass =
    tone === 'positive'
      ? 'text-[#059669] dark:text-[#34D399]'
      : tone === 'warning'
      ? 'text-[#B45309] dark:text-[#F59E0B]'
      : tone === 'critical'
      ? 'text-[#B9382C] dark:text-[#F87171]'
      : 'text-[#5B6862] dark:text-[#96A69F]';

  return (
    <div className="bg-white dark:bg-[#171E1B] border border-[#E5DFF1] dark:border-[#26312C] rounded-xl px-4 py-3.5">
      <div className="text-xs font-medium text-[#5B6862] dark:text-[#96A69F] truncate">
        {label}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="text-2xl font-mono font-semibold tabular-nums text-[#1C2320] dark:text-[#ECF2EE]">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-[#6D5B97] dark:text-[#B8A9E3]">
            {unit}
          </span>
        )}
      </div>
      {delta && (
        <div className={`mt-1 text-xs font-mono tabular-nums ${toneClass}`}>
          {delta}
        </div>
      )}
    </div>
  );
}

export function ParameterSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  helpText,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  helpText?: string;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6]">
          {label}
        </label>
        <div className="flex items-baseline gap-1 font-mono text-xs font-semibold tabular-nums text-[#1B4332] dark:text-[#34D399]">
          <span>{value}</span>
          {unit && (
            <span className="text-[11px] font-normal text-[#6D5B97] dark:text-[#B8A9E3]">
              {unit}
            </span>
          )}
        </div>
      </div>
      <input
        type="range"
        className="climate-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <div className="flex items-center justify-between text-[11px] font-mono text-[#738079] dark:text-[#7D8F87]">
        <span>
          {min}
          {unit ? ` ${unit}` : ''}
        </span>
        {helpText && (
          <span className="font-sans text-[#627069] dark:text-[#8E9F98] truncate px-2">
            {helpText}
          </span>
        )}
        <span>
          {max}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
    </div>
  );
}

export function ActionButton({
  children,
  onClick,
  variant = 'secondary',
  size = 'sm',
  disabled = false,
  type = 'button',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'subtle' | 'danger';
  size?: 'sm' | 'md';
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  const variantClass =
    variant === 'primary'
      ? 'bg-[#1B4332] hover:bg-[#133124] text-white dark:bg-[#10B981] dark:hover:bg-[#059669] dark:text-[#0B1712] border border-transparent'
      : variant === 'danger'
      ? 'bg-[#FDF2F2] hover:bg-[#FCE4E4] text-[#991B1B] border border-[#F3C5C5] dark:bg-[#2E1818] dark:hover:bg-[#3D1F1F] dark:text-[#FCA5A5] dark:border-[#5C2B2B]'
      : variant === 'subtle'
      ? 'bg-transparent hover:bg-[#F3F0F8] dark:hover:bg-[#222B27] text-[#3E4A44] dark:text-[#C4D1CA] border border-transparent'
      : 'bg-white hover:bg-[#F3F0F8] text-[#1C2320] border border-[#DFD8EE] dark:bg-[#1D2522] dark:hover:bg-[#26312C] dark:text-[#E6EFEA] dark:border-[#314039]';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D5B97] ${sizeClass} ${variantClass} ${className}`}
    >
      {children}
    </button>
  );
}

export function ModelAssumptionsPanel({
  title = 'Model Equations, Units & Scientific Assumptions',
  equations,
  assumptions,
  disclaimer = 'Educational simplified physical model. Outputs explore parameter sensitivities and are not authoritative operational climate forecasts.',
}: {
  title?: string;
  equations: { name: string; formula: string; units: string }[];
  assumptions: string[];
  disclaimer?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-[#F6F4FA] dark:bg-[#161C19] border border-[#E5DFF1] dark:border-[#26312C] rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#2E3833] dark:text-[#D5E0DA] hover:bg-[#EFEBF7] dark:hover:bg-[#1D2522] transition-colors cursor-pointer"
      >
        <span>{title}</span>
        {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-[#E5DFF1] dark:border-[#26312C] space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {equations.map((eq) => (
              <div
                key={eq.name}
                className="bg-white dark:bg-[#1C2420] border border-[#E5DFF1] dark:border-[#2B3732] rounded-lg p-3"
              >
                <div className="font-medium text-[#1C2320] dark:text-[#ECF2EE]">{eq.name}</div>
                <div className="font-mono text-[11px] text-[#1B4332] dark:text-[#34D399] mt-1">
                  {eq.formula}
                </div>
                <div className="text-[11px] text-[#6D5B97] dark:text-[#B8A9E3] mt-0.5">
                  Units: {eq.units}
                </div>
              </div>
            ))}
          </div>
          <ul className="space-y-1 text-[#4A5550] dark:text-[#A4B3AC] list-disc pl-4">
            {assumptions.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="text-[11px] text-[#5B6862] dark:text-[#90A099] pt-1 border-t border-[#E5DFF1] dark:border-[#26312C]">
            {disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}

export function ChartToolbar({
  onExportCsv,
  onExportSvg,
  onReset,
  provenanceTag,
}: {
  onExportCsv?: () => void;
  onExportSvg?: () => void;
  onReset?: () => void;
  provenanceTag?: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {provenanceTag && (
        <span className="text-[11px] font-mono text-[#6D5B97] dark:text-[#B8A9E3] mr-1">
          {provenanceTag}
        </span>
      )}
      {onReset && (
        <ActionButton variant="subtle" onClick={onReset}>
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      )}
      {onExportCsv && (
        <ActionButton variant="secondary" onClick={onExportCsv}>
          <Download className="w-3.5 h-3.5" />
          CSV
        </ActionButton>
      )}
      {onExportSvg && (
        <ActionButton variant="secondary" onClick={onExportSvg}>
          <Download className="w-3.5 h-3.5" />
          Chart SVG
        </ActionButton>
      )}
    </div>
  );
}

export function formatChartAxisTitle(label: string, unit: string): string {
  return unit ? `${label} (${unit})` : label;
}

export function ChartProvenanceFooter({
  source,
  units,
}: {
  source: string;
  units: string;
}) {
  return (
    <div className="mt-2 pt-2 border-t border-[#EFEBF7] dark:border-[#242F2A] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6862] dark:text-[#96A69F]">
      <span>Source: {source}</span>
      <span className="font-mono">Units: {units}</span>
    </div>
  );
}

export function UncertaintyIntervalBadge({
  label,
  central,
  low,
  high,
  unit,
}: {
  label: string;
  central: number;
  low: number;
  high: number;
  unit: string;
}) {
  return (
    <div className="px-3 py-2 rounded-lg bg-[#FAF9FC] dark:bg-[#131916] border border-[#E5DFF1] dark:border-[#26312C] text-xs font-mono">
      <div className="font-sans font-medium text-[#2E3833] dark:text-[#D1DDD6]">{label}</div>
      <div className="mt-0.5 text-[#1B4332] dark:text-[#34D399]">
        {central.toFixed(2)} {unit} ({low.toFixed(2)} to {high.toFixed(2)})
      </div>
    </div>
  );
}

export function buildAccessibleChartSummary(
  title: string,
  pointCount: number,
  xAxisLabel: string,
  yAxisUnit: string
): string {
  return `${title}: chart containing ${pointCount} data points across ${xAxisLabel} measured in ${yAxisUnit}.`;
}
