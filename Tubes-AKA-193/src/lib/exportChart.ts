import { downloadBlob } from './download';

/** Font sistem dipakai karena gambar SVG yang dirender ke canvas tidak dapat membaca webfont halaman. */
const FONT = 'Segoe UI, Arial, Helvetica, sans-serif';
const INK = '#16202c';
const MUTED = '#536070';
const PADDING = 28;
const HEADER_HEIGHT = 92;
const MIN_OUTPUT_WIDTH = 2800;
const SVG_NS = 'http://www.w3.org/2000/svg';

export interface ChartExportOptions {
  title: string;
  subtitle: string;
  legend: { label: string; color: string; dashed?: boolean }[];
  fileName: string;
}

function createSvg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string | number>,
  text?: string,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

/** Menyusun ulang grafik menjadi gambar mandiri: latar putih, judul, legenda, lalu plot. */
function composeSvg(chart: SVGSVGElement, options: ChartExportOptions) {
  const { width: chartWidth, height: chartHeight } = chart.getBoundingClientRect();
  const width = chartWidth + PADDING * 2;
  const height = chartHeight + HEADER_HEIGHT + PADDING * 2;

  const root = createSvg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'font-family': FONT });
  root.append(
    createSvg('rect', { width, height, fill: '#ffffff' }),
    createSvg('text', { x: PADDING, y: PADDING + 18, 'font-size': 21, 'font-weight': 700, fill: INK }, options.title),
    createSvg('text', { x: PADDING, y: PADDING + 42, 'font-size': 14, fill: MUTED }, options.subtitle),
  );

  let legendX = PADDING;
  const legendY = PADDING + 70;
  for (const item of options.legend) {
    root.append(
      createSvg('line', {
        x1: legendX,
        x2: legendX + 28,
        y1: legendY,
        y2: legendY,
        stroke: item.color,
        'stroke-width': 3,
        ...(item.dashed ? { 'stroke-dasharray': '7 5' } : {}),
      }),
      createSvg('text', { x: legendX + 36, y: legendY + 5, 'font-size': 15, fill: INK }, item.label),
    );
    legendX += 64 + item.label.length * 8.5;
  }

  const plot = chart.cloneNode(true) as SVGSVGElement;
  plot.removeAttribute('style');
  plot.setAttribute('x', String(PADDING));
  plot.setAttribute('y', String(PADDING + HEADER_HEIGHT));
  plot.setAttribute('width', String(chartWidth));
  plot.setAttribute('height', String(chartHeight));
  // Garis bantu tooltip tidak ikut dicetak bila pointer sedang berada di atas grafik.
  plot.querySelectorAll('.recharts-tooltip-cursor, .recharts-active-dot').forEach((node) => node.remove());
  plot.querySelectorAll('text').forEach((node) => node.setAttribute('font-family', FONT));
  root.append(plot);
  return { root, width, height };
}

export async function exportChartAsPng(chart: SVGSVGElement, options: ChartExportOptions): Promise<void> {
  const { root, width, height } = composeSvg(chart, options);
  const scale = Math.max(3, MIN_OUTPUT_WIDTH / width);
  root.setAttribute('width', String(width * scale));
  root.setAttribute('height', String(height * scale));

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(root))}`;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas tidak tersedia di browser ini.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Gambar PNG gagal dibuat.');
  downloadBlob(blob, options.fileName);
}
