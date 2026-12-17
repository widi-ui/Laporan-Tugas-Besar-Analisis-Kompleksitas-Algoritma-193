import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BatchProgress,
  BenchmarkRow,
  BenchmarkSettings,
  Mode,
  SingleRunResult,
  StackLimit,
  WorkerRequest,
  WorkerResponse,
} from '../lib/types';

export interface SingleState {
  status: 'idle' | 'running' | 'done' | 'cancelled' | 'error';
  result: SingleRunResult | null;
  error: string | null;
}

export interface BatchState {
  status: 'idle' | 'running' | 'done' | 'cancelled' | 'error';
  mode: Mode;
  /** Diperbarui setiap putaran; nilainya median dari sampel yang sudah terkumpul. */
  rows: BenchmarkRow[];
  progress: BatchProgress | null;
  stackLimit: StackLimit | null;
  timerResolutionMs: number | null;
  error: string | null;
}

const INITIAL_SINGLE: SingleState = { status: 'idle', result: null, error: null };
const INITIAL_BATCH: BatchState = {
  status: 'idle',
  mode: 'both',
  rows: [],
  progress: null,
  stackLimit: null,
  timerResolutionMs: null,
  error: null,
};

export interface BenchmarkWorker {
  single: SingleState;
  batch: BatchState;
  busy: boolean;
  runSingle: (n: number, mode: Mode, settings: BenchmarkSettings) => void;
  runBatch: (inputs: number[], mode: Mode, settings: BenchmarkSettings) => void;
  cancel: () => void;
}

/** Semua pengukuran berjalan di Web Worker agar antarmuka tidak membeku. */
export function useBenchmarkWorker(): BenchmarkWorker {
  const [single, setSingle] = useState<SingleState>(INITIAL_SINGLE);
  const [batch, setBatch] = useState<BatchState>(INITIAL_BATCH);
  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  const failRunning = useCallback((message: string) => {
    setSingle((state) => (state.status === 'running' ? { ...state, status: 'error', error: message } : state));
    setBatch((state) => (state.status === 'running' ? { ...state, status: 'error', error: message } : state));
  }, []);

  const handleMessage = useCallback(
    (message: WorkerResponse) => {
      if (message.runId !== runIdRef.current) return;
      switch (message.type) {
        case 'single-done':
          setSingle({ status: 'done', result: message.result, error: null });
          break;
        case 'batch-progress':
          setBatch((state) => ({ ...state, progress: message.progress }));
          break;
        case 'batch-rows':
          setBatch((state) => ({ ...state, rows: message.rows }));
          break;
        case 'batch-done':
          setBatch((state) => ({
            ...state,
            status: 'done',
            stackLimit: message.stackLimit,
            timerResolutionMs: message.timerResolutionMs,
          }));
          break;
        case 'error':
          failRunning(message.message);
          break;
      }
    },
    [failRunning],
  );

  const terminate = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  const post = useCallback(
    (request: WorkerRequest) => {
      if (!workerRef.current) {
        const worker = new Worker(new URL('../workers/benchmark.worker.ts', import.meta.url), {
          type: 'module',
        });
        worker.onmessage = (event: MessageEvent<WorkerResponse>) => handleMessage(event.data);
        worker.onerror = (event) => {
          terminate();
          failRunning(event.message || 'Web Worker berhenti karena kesalahan yang tidak dikenal.');
        };
        workerRef.current = worker;
      }
      workerRef.current.postMessage(request);
    },
    [failRunning, handleMessage, terminate],
  );

  useEffect(() => terminate, [terminate]);

  const runSingle = useCallback(
    (n: number, mode: Mode, settings: BenchmarkSettings) => {
      const runId = ++runIdRef.current;
      setSingle((state) => ({ ...state, status: 'running', error: null }));
      post({ type: 'single', runId, n, mode, settings });
    },
    [post],
  );

  const runBatch = useCallback(
    (inputs: number[], mode: Mode, settings: BenchmarkSettings) => {
      const runId = ++runIdRef.current;
      setBatch({ ...INITIAL_BATCH, status: 'running', mode });
      post({ type: 'batch', runId, inputs, mode, settings });
    },
    [post],
  );

  /** Perhitungan BigInt tidak dapat disela, jadi worker dihentikan dan dibuat ulang saat dibutuhkan. */
  const cancel = useCallback(() => {
    runIdRef.current++;
    terminate();
    setSingle((state) => (state.status === 'running' ? { ...state, status: 'cancelled' } : state));
    setBatch((state) => (state.status === 'running' ? { ...state, status: 'cancelled' } : state));
  }, [terminate]);

  return {
    single,
    batch,
    busy: single.status === 'running' || batch.status === 'running',
    runSingle,
    runBatch,
    cancel,
  };
}
