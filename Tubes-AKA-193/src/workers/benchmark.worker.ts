import {
  detectTimerResolution,
  findStackLimitFromRows,
  runBatchBenchmark,
  runSingle,
  warmUp,
} from '../lib/benchmark';
import type { WorkerRequest, WorkerResponse } from '../lib/types';

/** Pustaka DOM tidak memuat tipe khusus worker, jadi hanya bagian yang dipakai yang dideklarasikan. */
interface WorkerScope {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
}
const scope = self as unknown as WorkerScope;

function handleBatch(request: Extract<WorkerRequest, { type: 'batch' }>): void {
  const { runId, inputs, mode, settings } = request;
  const timerResolutionMs = detectTimerResolution();

  warmUp();
  const rows = runBatchBenchmark(inputs, mode, settings, timerResolutionMs, {
    onProgress: (progress) => scope.postMessage({ type: 'batch-progress', runId, progress }),
    onRows: (partialRows) => scope.postMessage({ type: 'batch-rows', runId, rows: partialRows }),
  });
  scope.postMessage({
    type: 'batch-done',
    runId,
    stackLimit: findStackLimitFromRows(rows),
    timerResolutionMs,
  });
}

scope.onmessage = ({ data: request }) => {
  try {
    if (request.type === 'batch') {
      handleBatch(request);
      return;
    }
    const timerResolutionMs = detectTimerResolution();
    warmUp();
    const result = runSingle(request.n, request.mode, request.settings, timerResolutionMs);
    scope.postMessage({ type: 'single-done', runId: request.runId, result });
  } catch (error) {
    scope.postMessage({
      type: 'error',
      runId: request.runId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
