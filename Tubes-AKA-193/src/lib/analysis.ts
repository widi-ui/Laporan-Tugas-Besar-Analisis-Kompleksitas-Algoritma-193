import { formatRatio } from './format';
import type { Algorithm, BenchmarkRow, StackLimit } from './types';

/** Selisih di bawah 5% lebih kecil daripada derau pengukuran, jadi tidak dianggap kemenangan. */
export const TIE_THRESHOLD = 0.05;

export type Comparison =
  | { kind: 'faster'; winner: Algorithm; ratio: number; speedup: number }
  | { kind: 'tie'; ratio: number }
  | { kind: 'overflow' }
  | { kind: 'single' };

/** ratio = waktu rekursif / waktu iteratif; lebih dari 1 berarti iteratif lebih cepat. */
export function compareRow(row: Pick<BenchmarkRow, 'iterative' | 'recursive'>): Comparison {
  const { iterative, recursive } = row;
  if (recursive?.status === 'stack-overflow') return { kind: 'overflow' };
  if (iterative?.status !== 'ok' || recursive?.status !== 'ok') return { kind: 'single' };

  const ratio = recursive.avgTimeMs / iterative.avgTimeMs;
  const speedup = Math.max(ratio, 1 / ratio);
  if (speedup < 1 + TIE_THRESHOLD) return { kind: 'tie', ratio };
  return { kind: 'faster', winner: ratio > 1 ? 'iterative' : 'recursive', ratio, speedup };
}

export function describeComparison(comparison: Comparison): string {
  switch (comparison.kind) {
    case 'overflow':
      return 'Rekursif: Stack Overflow';
    case 'tie':
      return 'Hampir setara';
    case 'faster':
      return `${comparison.winner === 'iterative' ? 'Iteratif' : 'Rekursif'} lebih cepat ${formatRatio(comparison.speedup)}`;
    case 'single':
      return 'Selesai';
  }
}

export interface GrowthFit {
  algorithm: Algorithm;
  /** p pada model T(n) ~ c * n^p, dari regresi linear log T terhadap log n. */
  exponent: number;
  fromN: number;
  toN: number;
}

const GROWTH_MIN_N = 500;

/** Null bila kurang dari tiga titik dengan n >= 500, karena taksirannya tidak dapat dipercaya. */
export function fitGrowth(rows: readonly BenchmarkRow[], algorithm: Algorithm): GrowthFit | null {
  const points = rows.flatMap((row) => {
    const measurement = row[algorithm];
    return row.n >= GROWTH_MIN_N && measurement?.status === 'ok'
      ? [{ n: row.n, x: Math.log(row.n), y: Math.log(measurement.avgTimeMs) }]
      : [];
  });
  const first = points[0];
  const last = points.at(-1);
  if (points.length < 3 || !first || !last) return null;

  const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const covariance = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0);
  const variance = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
  return { algorithm, exponent: covariance / variance, fromN: first.n, toN: last.n };
}

export interface BenchmarkSummary {
  comparedCount: number;
  /** Rata-rata geometrik rasio rekursif/iteratif; null bila tidak ada baris yang dapat dibandingkan. */
  meanRatio: number | null;
  minRatio: { n: number; ratio: number } | null;
  maxRatio: { n: number; ratio: number } | null;
  wins: Record<Algorithm | 'tie', number>;
  firstOverflowN: number | null;
  stackLimit: StackLimit | null;
  growth: GrowthFit | null;
}

export function summarize(
  rows: readonly BenchmarkRow[],
  stackLimit: StackLimit | null,
): BenchmarkSummary {
  const wins: BenchmarkSummary['wins'] = { iterative: 0, recursive: 0, tie: 0 };
  const ratios: { n: number; ratio: number }[] = [];
  let firstOverflowN: number | null = null;

  for (const row of rows) {
    const comparison = compareRow(row);
    if (comparison.kind === 'overflow') {
      firstOverflowN = Math.min(firstOverflowN ?? row.n, row.n);
    } else if (comparison.kind === 'faster') {
      wins[comparison.winner]++;
      ratios.push({ n: row.n, ratio: comparison.ratio });
    } else if (comparison.kind === 'tie') {
      wins.tie++;
      ratios.push({ n: row.n, ratio: comparison.ratio });
    }
  }

  const byRatio = [...ratios].sort((a, b) => a.ratio - b.ratio);
  const meanRatio =
    ratios.length > 0
      ? Math.exp(ratios.reduce((sum, { ratio }) => sum + Math.log(ratio), 0) / ratios.length)
      : null;

  return {
    comparedCount: ratios.length,
    meanRatio,
    minRatio: byRatio[0] ?? null,
    maxRatio: byRatio.at(-1) ?? null,
    wins,
    firstOverflowN,
    stackLimit,
    growth: fitGrowth(rows, 'iterative') ?? fitGrowth(rows, 'recursive'),
  };
}
