import { ImageDown, Info } from 'lucide-react';
import { useRef, useState, useSyncExternalStore } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { compareRow, describeComparison } from '../lib/analysis';
import { logAxis } from '../lib/chartScale';
import { exportChartAsPng } from '../lib/exportChart';
import { UNIT_LABEL, formatInt, formatMeasuredTime, formatRatio, toUnit } from '../lib/format';
import {
  ALGORITHM_LABEL,
  algorithmsOf,
  type Algorithm,
  type BenchmarkRow,
  type Mode,
  type TimeUnit,
} from '../lib/types';
import { Button, Panel, Segmented } from './ui';

type Metric = 'time' | 'operations';
type Scale = 'linear' | 'log';

/** Nilai hex ditulis langsung (bukan variabel CSS) agar SVG tetap berwarna saat diekspor ke PNG. */
const SERIES_COLOR: Record<Algorithm, string> = { iterative: '#1d5fd1', recursive: '#d97706' };
const GRID = '#e1e6ec';
const AXIS = '#8794a3';
const INK = '#16202c';
const MUTED = '#536070';
const DANGER = '#dc2626';

const SCALE_OPTIONS: { value: Scale; label: string }[] = [
  { value: 'linear', label: 'Linear' },
  { value: 'log', label: 'Logaritmik' },
];

interface ChartPoint {
  n: number;
  iterative: number | null;
  recursive: number | null;
  row: BenchmarkRow;
}

function toPoint(row: BenchmarkRow, metric: Metric, unit: TimeUnit): ChartPoint {
  const valueOf = (algorithm: Algorithm) => {
    const measurement = row[algorithm];
    if (measurement?.status !== 'ok') return null;
    return metric === 'operations' ? row.operations : toUnit(measurement.avgTimeMs, unit);
  };
  return { n: row.n, iterative: valueOf('iterative'), recursive: valueOf('recursive'), row };
}

function formatTick(value: number): string {
  return value.toLocaleString('id-ID', { maximumSignificantDigits: 4 });
}

/** Sama dengan batas breakpoint `sm` Tailwind (40rem). */
const COMPACT_QUERY = '(max-width: 39.99rem)';

function subscribeCompact(onChange: () => void) {
  const media = window.matchMedia(COMPACT_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/** Di HP grafik memakai huruf dan margin sumbu yang lebih kecil agar label sumbu tidak terpotong. */
function useCompactChart(): boolean {
  return useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT_QUERY).matches);
}

/** Ukuran huruf dan margin grafik untuk layar HP (compact) dan layar lebar. */
const LAYOUT = {
  compact: {
    margin: { top: 8, right: 20, bottom: 18, left: 4 },
    tickSize: 12,
    labelSize: 13,
    yAxisWidth: 64,
    yLabelOffset: 8,
    xLabelOffset: -12,
    minTickGap: 14,
    dot: 3.5,
  },
  wide: {
    margin: { top: 12, right: 28, bottom: 28, left: 22 },
    tickSize: 15,
    labelSize: 15,
    yAxisWidth: 84,
    yLabelOffset: -10,
    xLabelOffset: -18,
    minTickGap: 24,
    dot: 4.5,
  },
} as const;

export function RuntimeChart({ rows, mode, running }: { rows: BenchmarkRow[]; mode: Mode; running: boolean }) {
  const [metric, setMetric] = useState<Metric>('time');
  const [yScale, setYScale] = useState<Scale>('linear');
  const [xScale, setXScale] = useState<Scale>('linear');
  const [unit, setUnit] = useState<TimeUnit>('us');
  const [exportError, setExportError] = useState<string | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const compact = useCompactChart();
  const layout = LAYOUT[compact ? 'compact' : 'wide'];

  const series = algorithmsOf(mode);
  const allPoints = rows.map((row) => toPoint(row, metric, unit));
  // Logaritma nol tidak terdefinisi: n = 0 pada sumbu X, dan C(0) = C(1) = 0 pada sumbu Y.
  const isDrawable = (point: ChartPoint) =>
    (xScale === 'linear' || point.n > 0) &&
    (yScale === 'linear' || metric === 'time' || point.row.operations > 0);
  const points = allPoints.filter(isDrawable);
  const hiddenInputs = allPoints.filter((point) => !isDrawable(point)).map((point) => formatInt(point.n));

  const xLog = logAxis(points.map((point) => point.n));
  const yLog = logAxis(points.flatMap((point) => [point.iterative, point.recursive]).filter((v) => v !== null));
  const overflowN = rows.find((row) => row.recursive?.status === 'stack-overflow')?.n;

  /** Pada grafik C(n) kedua garis berhimpit, jadi garis rekursif dibuat putus-putus agar keduanya terlihat. */
  const isDashed = (algorithm: Algorithm) =>
    metric === 'operations' && mode === 'both' && algorithm === 'recursive';

  const title = metric === 'time' ? 'Grafik running time' : 'Grafik jumlah operasi dasar C(n)';
  const yLabel = metric === 'time' ? `Running time (${UNIT_LABEL[unit]})` : 'Banyaknya perkalian C(n)';

  const download = async () => {
    const svg = plotRef.current?.querySelector<SVGSVGElement>('svg.recharts-surface');
    if (!svg) return;
    setExportError(null);
    try {
      const scaleName = (scale: Scale) => (scale === 'log' ? 'logaritmik' : 'linear');
      await exportChartAsPng(svg, {
        title:
          metric === 'time'
            ? `Running time faktorial ${series.map((a) => ALGORITHM_LABEL[a].toLowerCase()).join(' dan ')}`
            : 'Jumlah operasi dasar C(n) pada faktorial',
        subtitle: `Sumbu X ${scaleName(xScale)}, sumbu Y ${scaleName(yScale)}`,
        legend: series.map((algorithm) => ({
          label: ALGORITHM_LABEL[algorithm],
          color: SERIES_COLOR[algorithm],
          dashed: isDashed(algorithm),
        })),
        fileName: metric === 'time' ? 'grafik-running-time.png' : 'grafik-operasi-dasar.png',
      });
    } catch (error) {
      setExportError(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <Panel
      title={title}
      description={
        metric === 'time'
          ? 'Arahkan pointer ke grafik untuk melihat angka lengkap pada setiap n.'
          : 'C(n) = n − 1 untuk n ≥ 1 (dan C(0) = 0) pada kedua algoritma, sehingga garisnya berhimpit dan linear. Bandingkan dengan running time, yang tumbuh lebih cepat karena perkalian BigInt makin mahal.'
      }
      actions={
        <Button className="w-full sm:w-auto" disabled={rows.length === 0 || running} onClick={() => void download()}>
          <ImageDown aria-hidden size={18} />
          Download grafik (PNG)
        </Button>
      }
    >
      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <Segmented
          legend="Data"
          name="chart-metric"
          options={[
            { value: 'time', label: 'Running time' },
            { value: 'operations', label: 'Operasi dasar C(n)' },
          ]}
          value={metric}
          onChange={setMetric}
        />
        <Segmented legend="Sumbu Y" name="chart-y" options={SCALE_OPTIONS} value={yScale} onChange={setYScale} />
        <Segmented legend="Sumbu X" name="chart-x" options={SCALE_OPTIONS} value={xScale} onChange={setXScale} />
        {metric === 'time' && (
          <Segmented
            legend="Satuan waktu"
            name="chart-unit"
            options={[
              { value: 'us', label: 'Mikrodetik (µs)' },
              { value: 'ms', label: 'Milidetik (ms)' },
            ]}
            value={unit}
            onChange={setUnit}
          />
        )}
      </div>
      <div className="mt-5 flex max-w-[78ch] gap-3 rounded-md bg-plane px-4 py-3">
        <Info aria-hidden size={20} className="mt-0.5 shrink-0" />
        <p>
          <b>Cara membaca grafik:</b>{' '}
          {metric === 'time'
            ? 'Sumbu mendatar adalah jumlah kelompok (n), sumbu tegak adalah lama waktu hitung. Garis yang lebih rendah berarti lebih cepat; garis putus/berhenti menandakan Rekursif gagal karena Stack Overflow.'
            : 'Sumbu mendatar adalah jumlah kelompok (n), sumbu tegak adalah banyaknya perkalian. Kedua garis berhimpit karena Iteratif dan Rekursif sama-sama melakukan n − 1 perkalian (untuk n ≥ 1); garis Rekursif dibuat putus-putus agar tetap terlihat.'}
        </p>
      </div>
      {exportError && (
        <p role="alert" className="mt-4 font-semibold text-danger">
          Grafik gagal diunduh: {exportError}
        </p>
      )}

      <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1" aria-label="Legenda">
        {series.map((algorithm) => (
          <li key={algorithm} className="flex items-center gap-2 font-semibold">
            <LineKey algorithm={algorithm} dashed={isDashed(algorithm)} />
            {ALGORITHM_LABEL[algorithm]}
          </li>
        ))}
      </ul>

      <div ref={plotRef} className="mt-3 h-72 sm:h-[26rem] lg:h-[30rem]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={layout.margin}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              dataKey="n"
              type="number"
              scale={xScale}
              domain={xScale === 'log' ? xLog.domain : [0, 'auto']}
              ticks={xScale === 'log' ? xLog.ticks : undefined}
              allowDataOverflow={xScale === 'log'}
              tickFormatter={formatTick}
              stroke={AXIS}
              tick={{ fill: MUTED, fontSize: layout.tickSize }}
              minTickGap={layout.minTickGap}
              label={{
                value: 'Ukuran masukan (n)',
                position: 'insideBottom',
                offset: layout.xLabelOffset,
                fill: INK,
                fontSize: layout.labelSize,
              }}
            />
            <YAxis
              scale={yScale}
              domain={yScale === 'log' ? yLog.domain : [0, 'auto']}
              ticks={yScale === 'log' ? yLog.ticks : undefined}
              allowDataOverflow={yScale === 'log'}
              tickFormatter={formatTick}
              stroke={AXIS}
              tick={{ fill: MUTED, fontSize: layout.tickSize }}
              width={layout.yAxisWidth}
              label={{
                value: yLabel,
                angle: -90,
                position: 'insideLeft',
                offset: layout.yLabelOffset,
                fill: INK,
                fontSize: layout.labelSize,
                style: { textAnchor: 'middle' },
              }}
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: AXIS, strokeWidth: 1 }}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as ChartPoint | undefined;
                if (!active || !point) return null;
                return <ChartTooltip row={point.row} series={series} metric={metric} unit={unit} />;
              }}
            />
            {overflowN !== undefined && (
              <ReferenceLine
                x={overflowN}
                stroke={DANGER}
                strokeWidth={1.5}
                strokeDasharray="6 4"
                label={{
                  // Kurva selalu naik, jadi sudut bawah di kiri garis ini adalah ruang kosong.
                  // Di HP labelnya dipendekkan supaya tidak melewati tepi kiri grafik.
                  value: `${compact ? 'Stack overflow' : 'Rekursif stack overflow'}, n = ${formatInt(overflowN)}`,
                  position: 'insideBottomRight',
                  fill: DANGER,
                  fontSize: layout.labelSize,
                  fontWeight: 600,
                }}
              />
            )}
            {series.map((algorithm) => (
              <Line
                key={algorithm}
                dataKey={algorithm}
                name={ALGORITHM_LABEL[algorithm]}
                type="linear"
                stroke={SERIES_COLOR[algorithm]}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={isDashed(algorithm) ? '7 7' : undefined}
                dot={{
                  r: layout.dot,
                  fill: SERIES_COLOR[algorithm],
                  stroke: '#ffffff',
                  strokeWidth: 2,
                  strokeDasharray: 'none',
                  clipDot: false,
                }}
                activeDot={{ r: 7, fill: SERIES_COLOR[algorithm], stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {hiddenInputs.length > 0 && (
        <p className="mt-2 text-sm text-muted">
          Skala logaritmik tidak dapat menampilkan nilai nol, jadi titik n = {hiddenInputs.join(' dan ')} disembunyikan.
        </p>
      )}
    </Panel>
  );
}

function LineKey({ algorithm, dashed = false }: { algorithm: Algorithm; dashed?: boolean }) {
  return (
    <svg aria-hidden width="26" height="10" className="shrink-0">
      <line
        x1="2"
        x2="24"
        y1="5"
        y2="5"
        stroke={SERIES_COLOR[algorithm]}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={dashed ? '5 6' : undefined}
      />
    </svg>
  );
}

function ChartTooltip({
  row,
  series,
  metric,
  unit,
}: {
  row: BenchmarkRow;
  series: Algorithm[];
  metric: Metric;
  unit: TimeUnit;
}) {
  const comparison = compareRow(row);
  const otherUnit: TimeUnit = unit === 'us' ? 'ms' : 'us';

  return (
    // Dibatasi lebarnya agar tooltip tetap muat di dalam grafik pada layar HP.
    <div className="max-w-[16rem] rounded-md border border-line-strong bg-sheet px-3 py-2.5 text-sm shadow-lg sm:max-w-[26rem] sm:px-4 sm:py-3 sm:text-base">
      <p className="text-muted">
        n = {formatInt(row.n)}, {formatInt(row.digits)} digit
      </p>
      <ul className="mt-1.5 space-y-1.5">
        {series.map((algorithm) => {
          const measurement = row[algorithm];
          return (
            <li key={algorithm} className="flex items-baseline gap-2.5">
              <LineKey algorithm={algorithm} />
              {measurement?.status !== 'ok' ? (
                <b className="text-danger">Stack overflow</b>
              ) : metric === 'operations' ? (
                <b>{formatInt(row.operations)} perkalian</b>
              ) : (
                <span>
                  <b>{formatMeasuredTime(measurement, unit)}</b>{' '}
                  <span className="text-sm text-muted">({formatMeasuredTime(measurement, otherUnit)})</span>
                </span>
              )}
              <span className="text-muted">{ALGORITHM_LABEL[algorithm]}</span>
            </li>
          );
        })}
      </ul>
      {metric === 'time' && 'ratio' in comparison && (
        <p className="mt-2 border-t border-line pt-2">
          Rasio rekursif / iteratif {formatRatio(comparison.ratio)}
          <br />
          {describeComparison(comparison)}
        </p>
      )}
    </div>
  );
}
