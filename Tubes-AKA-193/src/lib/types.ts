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
  repetitions: number | null;
  samples: number;
}

export interface TimedMeasurement {
  status: 'ok';
  avgTimeMs: number;
  repetitions: number;
  samples: number;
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
  value: string | null;
  iterative: { measurement: Measurement; operations: number | null } | null;
  recursive: { measurement: Measurement; operations: number | null } | null;
  timerResolutionMs: number;
}

export interface StackLimit {
  largestOk: number;
  smallestOverflow: number;
}

export interface BatchProgress {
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
