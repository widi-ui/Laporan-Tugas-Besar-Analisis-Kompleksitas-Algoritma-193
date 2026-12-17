export type Algorithm = 'iterative' | 'recursive';
export type Mode = Algorithm | 'both';
export type TimeUnit = 'us' | 'ms';

export const ALGORITHM_LABEL: Record<Algorithm, string> = {
  iterative: 'Iteratif',
  recursive: 'Rekursif',
};

export const MODE_LABEL: Record<Mode, string> = {
  iterative: 'Iteratif saja',
  recursive: 'Rekursif saja',
  both: 'Bandingkan keduanya',
};

export function algorithmsOf(mode: Mode): Algorithm[] {
  return mode === 'both' ? ['iterative', 'recursive'] : [mode];
}

export interface BenchmarkSettings {
  /** Pengulangan per sampel; null berarti otomatis (adaptif). */
  repetitions: number | null;
  /** Banyaknya sampel (batch) per nilai n; hasil akhir adalah mediannya. */
  samples: number;
}

export interface TimedMeasurement {
  status: 'ok';
  /** Median dari (durasi batch / R), dalam milidetik. */
  avgTimeMs: number;
  /** R, banyaknya eksekusi dalam satu sampel. */
  repetitions: number;
  samples: number;
  /** True bila durasi batch lebih pendek dari resolusi timer; avgTimeMs menjadi batas atas. */
  belowResolution: boolean;
}

export interface OverflowMeasurement {
  status: 'stack-overflow';
  message: string;
}

export type Measurement = TimedMeasurement | OverflowMeasurement;

export interface BenchmarkRow {
  n: number;
  digits: number;
  operations: number;
  iterative: Measurement | null;
  recursive: Measurement | null;
}

export interface SingleRunResult {
  n: number;
  mode: Mode;
  /** Representasi desimal n!, null bila semua algoritma yang dipilih gagal. */
  value: string | null;
  iterative: { measurement: Measurement; operations: number | null } | null;
  recursive: { measurement: Measurement; operations: number | null } | null;
  timerResolutionMs: number;
}

/** Batas call stack hasil pencarian biner di dalam worker. */
export interface StackLimit {
  largestOk: number;
  smallestOverflow: number;
}

export interface BatchProgress {
  /** 0 saat kalibrasi R, lalu 1 sampai rounds saat pengambilan sampel. */
  round: number;
  rounds: number;
  completedSteps: number;
  totalSteps: number;
  currentN: number;
}

export type WorkerRequest =
  | { type: 'single'; runId: number; n: number; mode: Mode; settings: BenchmarkSettings }
  | { type: 'batch'; runId: number; inputs: number[]; mode: Mode; settings: BenchmarkSettings };

export type WorkerResponse =
  | { type: 'single-done'; runId: number; result: SingleRunResult }
  | { type: 'batch-progress'; runId: number; progress: BatchProgress }
  | { type: 'batch-rows'; runId: number; rows: BenchmarkRow[] }
  | { type: 'batch-done'; runId: number; stackLimit: StackLimit | null; timerResolutionMs: number }
  | { type: 'error'; runId: number; message: string };
