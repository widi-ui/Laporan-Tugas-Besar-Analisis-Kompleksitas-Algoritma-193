import {
  factorialIterative,
  factorialIterativePure,
  factorialRecursive,
  factorialRecursivePure,
  isStackOverflowError,
  stackOverflowMessage,
} from '../algorithms/factorial';
import {
  algorithmsOf,
  type Algorithm,
  type BatchProgress,
  type BenchmarkRow,
  type BenchmarkSettings,
  type Measurement,
  type Mode,
  type SingleRunResult,
  type StackLimit,
} from './types';

/** Durasi minimal satu batch agar galat kuantisasi timer dapat diabaikan. */
const TARGET_BATCH_MS = 15;
const LARGE_N = 2000;
const REPETITION_RANGE = {
  small: { min: 10, max: 50_000 },
  large: { min: 1, max: 5 },
} as const;

type PureFactorial = (n: number) => bigint;

const PURE: Record<Algorithm, PureFactorial> = {
  iterative: factorialIterativePure,
  recursive: factorialRecursivePure,
};

/** Hasil terakhir disimpan di sini agar compiler JIT tidak membuang perhitungan yang tidak terpakai. */
let sink = 0n;
export function readSink(): bigint {
  return sink;
}

function runBatch(algorithm: PureFactorial, n: number, repetitions: number): number {
  const start = performance.now();
  for (let i = 0; i < repetitions; i++) {
    sink = algorithm(n);
  }
  return performance.now() - start;
}

/** Selisih terkecil yang dapat dibedakan performance.now() di lingkungan ini. */
export function detectTimerResolution(): number {
  let resolution = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 20; i++) {
    const start = performance.now();
    let now = start;
    while (now === start) now = performance.now();
    resolution = Math.min(resolution, now - start);
  }
  return resolution;
}

/** Menjalankan kedua algoritma berselang-seling agar JIT V8 selesai mengoptimalkan sebelum pengukuran. */
export function warmUp(): void {
  for (let round = 0; round < 30; round++) {
    for (const n of [5, 50, 200]) {
      runBatch(factorialIterativePure, n, 20);
      runBatch(factorialRecursivePure, n, 20);
    }
  }
}

/** Menaikkan R sampai satu batch berdurasi sekitar 15 ms atau mencapai batas maksimum. */
export function calibrateRepetitions(algorithm: Algorithm, n: number): number {
  const { min, max } = n >= LARGE_N ? REPETITION_RANGE.large : REPETITION_RANGE.small;
  let repetitions: number = min;
  let duration = runBatch(PURE[algorithm], n, repetitions);

  while (duration < TARGET_BATCH_MS && repetitions < max) {
    const growth = duration > 0 ? (TARGET_BATCH_MS / duration) * 1.1 : 10;
    repetitions = Math.min(max, Math.ceil(repetitions * Math.min(10, Math.max(1.5, growth))));
    duration = runBatch(PURE[algorithm], n, repetitions);
  }
  return repetitions;
}

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? Number.NaN;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
}

/** Menjalankan fungsi dan mengubah stack overflow menjadi nilai null. */
function orNullOnOverflow<T>(run: () => T): T | null {
  try {
    return run();
  } catch (error) {
    if (isStackOverflowError(error)) return null;
    throw error;
  }
}

/** Keadaan pengukuran satu nilai n yang dikumpulkan sampel demi sampel. */
interface InputRun {
  n: number;
  algorithms: readonly Algorithm[];
  repetitions: number;
  overflowed: Set<Algorithm>;
  /** Rata-rata waktu per eksekusi (durasi batch / R) dari setiap sampel. */
  averages: Record<Algorithm, number[]>;
}

/** Menentukan R. Kedua algoritma memakai R yang sama agar perbandingannya adil. */
function prepareInput(n: number, algorithms: readonly Algorithm[], manualRepetitions: number | null): InputRun {
  const overflowed = new Set<Algorithm>();
  let repetitions = manualRepetitions ?? 1;

  for (const algorithm of algorithms) {
    const calibrated = orNullOnOverflow(() => {
      if (manualRepetitions === null) return calibrateRepetitions(algorithm, n);
      runBatch(PURE[algorithm], n, 1);
      return manualRepetitions;
    });
    if (calibrated === null) overflowed.add(algorithm);
    else repetitions = Math.max(repetitions, calibrated);
  }
  return { n, algorithms, repetitions, overflowed, averages: { iterative: [], recursive: [] } };
}

/** Urutan algoritma dibalik pada sampel ganjil agar tidak ada pihak yang selalu diukur lebih dulu. */
function takeSample(run: InputRun, sampleIndex: number): void {
  const order = sampleIndex % 2 === 0 ? run.algorithms : [...run.algorithms].reverse();
  for (const algorithm of order) {
    if (run.overflowed.has(algorithm)) continue;
    const totalDurationMs = orNullOnOverflow(() => runBatch(PURE[algorithm], run.n, run.repetitions));
    if (totalDurationMs === null) run.overflowed.add(algorithm);
    else run.averages[algorithm].push(totalDurationMs / run.repetitions);
  }
}

function measurementOf(run: InputRun, algorithm: Algorithm, timerResolutionMs: number): Measurement | null {
  if (!run.algorithms.includes(algorithm)) return null;
  if (run.overflowed.has(algorithm)) {
    return { status: 'stack-overflow', message: stackOverflowMessage(run.n) };
  }
  const averages = run.averages[algorithm];
  const avgTimeMs = median(averages);
  const smallestMeasurable = timerResolutionMs / run.repetitions;
  const belowResolution = avgTimeMs < smallestMeasurable;
  return {
    status: 'ok',
    avgTimeMs: belowResolution ? smallestMeasurable : avgTimeMs,
    repetitions: run.repetitions,
    samples: averages.length,
    belowResolution,
  };
}

export interface BatchCallbacks {
  onProgress: (progress: BatchProgress) => void;
  /** Dipanggil setiap satu putaran selesai, dengan median dari semua sampel sejauh ini. */
  onRows: (rows: BenchmarkRow[]) => void;
}

/**
 * Mengukur banyak nilai n secara berputar: setiap putaran mengambil satu sampel untuk SEMUA n,
 * lalu diulang. Kecepatan prosesor dapat berubah dua sampai tiga kali lipat dalam hitungan ratusan
 * milidetik; dengan cara ini perubahannya tersebar merata, bukan membebani satu nilai n saja.
 */
export function runBatchBenchmark(
  inputs: readonly number[],
  mode: Mode,
  settings: BenchmarkSettings,
  timerResolutionMs: number,
  { onProgress, onRows }: BatchCallbacks,
): BenchmarkRow[] {
  const algorithms = algorithmsOf(mode);
  const rounds = Math.max(1, settings.samples);
  const totalSteps = inputs.length * (rounds + 1);
  let completedSteps = 0;
  const report = (round: number, currentN: number) =>
    onProgress({ round, rounds, completedSteps: completedSteps++, totalSteps, currentN });

  const runs = inputs.map((n) => {
    report(0, n);
    // Digit dan C(n) dihitung di luar pengukuran waktu agar tidak menambah beban.
    const { digits, operations } = factorialIterative(n);
    return { run: prepareInput(n, algorithms, settings.repetitions), digits, operations };
  });

  let rows: BenchmarkRow[] = [];
  for (let round = 0; round < rounds; round++) {
    for (const { run } of runs) {
      report(round + 1, run.n);
      takeSample(run, round);
    }
    rows = runs.map(({ run, digits, operations }) => ({
      n: run.n,
      digits,
      operations,
      iterative: measurementOf(run, 'iterative', timerResolutionMs),
      recursive: measurementOf(run, 'recursive', timerResolutionMs),
    }));
    onRows(rows);
  }
  return rows;
}

export function runSingle(
  n: number,
  mode: Mode,
  settings: BenchmarkSettings,
  timerResolutionMs: number,
): SingleRunResult {
  const run = prepareInput(n, algorithmsOf(mode), settings.repetitions);
  for (let sample = 0; sample < Math.max(1, settings.samples); sample++) takeSample(run, sample);

  let value: bigint | null = null;

  let iterative: SingleRunResult['iterative'] = null;
  const iterativeMeasurement = measurementOf(run, 'iterative', timerResolutionMs);
  if (iterativeMeasurement) {
    const result = factorialIterative(n);
    value = result.value;
    iterative = { measurement: iterativeMeasurement, operations: result.operations };
  }

  let recursive: SingleRunResult['recursive'] = null;
  const recursiveMeasurement = measurementOf(run, 'recursive', timerResolutionMs);
  if (recursiveMeasurement) {
    const result = factorialRecursive(n);
    if (result.stackOverflow || recursiveMeasurement.status === 'stack-overflow') {
      recursive = {
        measurement: { status: 'stack-overflow', message: stackOverflowMessage(n) },
        operations: null,
      };
    } else {
      value ??= result.value;
      recursive = { measurement: recursiveMeasurement, operations: result.operations };
    }
  }

  return { n, mode, value: value?.toString() ?? null, iterative, recursive, timerResolutionMs };
}

/** Pencarian biner kedalaman rekursi terbesar yang masih berhasil di antara dua nilai n. */
export function findStackLimit(okN: number, overflowN: number): StackLimit {
  let largestOk = okN;
  let smallestOverflow = overflowN;
  while (smallestOverflow - largestOk > 1) {
    const middle = Math.floor((largestOk + smallestOverflow) / 2);
    const value = orNullOnOverflow(() => factorialRecursivePure(middle));
    if (value === null) smallestOverflow = middle;
    else largestOk = middle;
  }
  return { largestOk, smallestOverflow };
}

/** Null bila tidak ada stack overflow pada baris-baris tersebut. */
export function findStackLimitFromRows(rows: readonly BenchmarkRow[]): StackLimit | null {
  const overflowN = rows
    .filter((row) => row.recursive?.status === 'stack-overflow')
    .reduce((smallest, row) => Math.min(smallest, row.n), Number.POSITIVE_INFINITY);
  if (!Number.isFinite(overflowN)) return null;

  const okN = rows
    .filter((row) => row.recursive?.status === 'ok' && row.n < overflowN)
    .reduce((largest, row) => Math.max(largest, row.n), 0);
  return findStackLimit(okN, overflowN);
}

