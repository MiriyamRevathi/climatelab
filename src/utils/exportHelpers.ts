import { rowsToCsv } from '../data/educationalDatasets';

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRowsAsCsv(
  filename: string,
  headers: string[],
  rows: Record<string, string | number | null | undefined>[]
): void {
  const csv = rowsToCsv(headers, rows);
  downloadTextFile(filename.endsWith('.csv') ? filename : `${filename}.csv`, csv, 'text/csv;charset=utf-8');
}

export function exportObjectAsJson(filename: string, data: unknown): void {
  const json = JSON.stringify(data, null, 2);
  downloadTextFile(filename.endsWith('.json') ? filename : `${filename}.json`, json, 'application/json;charset=utf-8');
}

export function exportChartSvgFromElement(container: HTMLElement | null, filename: string): boolean {
  if (!container) return false;
  const svg = container.querySelector('svg');
  if (!svg) return false;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(clone);
  downloadTextFile(
    filename.endsWith('.svg') ? filename : `${filename}.svg`,
    `<?xml version="1.0" encoding="UTF-8"?>\n${svgString}`,
    'image/svg+xml;charset=utf-8'
  );
  return true;
}
