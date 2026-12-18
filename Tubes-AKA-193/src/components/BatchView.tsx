import { Play, Plus, Square } from 'lucide-react';
import { Suspense, lazy, useEffect, useId } from 'react';
import type { BatchState, BenchmarkWorker } from '../hooks/useBenchmarkWorker';
import { formatInt } from '../lib/format';
import { BATCH_PRESETS, formatInputList, parseInputList } from '../lib/inputs';
import { MAX_N } from '../lib/limits';
import type { BatchProgress } from '../lib/types';
import { MethodNote } from './MethodNote';
import { ResultsTable } from './ResultsTable';
import { TestSettings, parseTestSettings, type TestSettingsValue } from './TestSettings';
import { Button, FieldError, INPUT_CLASS, NextStep, Panel, V } from './ui';

/** Pustaka grafik dimuat terpisah agar halaman awal tetap ringan. */
const loadChart = () => import('./RuntimeChart');
const RuntimeChart = lazy(() => loadChart().then((module) => ({ default: module.RuntimeChart })));

/** Satu kalimat per preset supaya orang awam tahu kapan memilihnya. */
const PRESET_PURPOSE: Record<string, string> = {
  kelas: 'Rentang jumlah kelompok yang bisa terbentuk dari data 1.000 siswa.',
  lengkap: 'Untuk melihat titik saat Rekursif kena Stack Overflow.',
  kecil: 'Untuk mengecek kasus paling sederhana, seperti 0! dan 1! yang hasilnya 1.',
};

export function BatchView({
  worker,
  inputText,
  onInputTextChange,
  settings,
  onSettingsChange,
  datasetN,
  onNext,
}: {
  worker: BenchmarkWorker;
  inputText: string;
  onInputTextChange: (text: string) => void;
  settings: TestSettingsValue;
  onSettingsChange: (value: TestSettingsValue) => void;
  datasetN: number;
  onNext: () => void;
}) {
  const inputId = useId();
  const parsedInputs = parseInputList(inputText);
  const parsedSettings = parseTestSettings(settings);
  const { batch, busy } = worker;
  const running = batch.status === 'running';

  useEffect(() => void loadChart(), []);

  const normalized = parsedInputs.ok ? formatInputList(parsedInputs.value) : null;
  const canAddDatasetN = datasetN > 0 && datasetN <= MAX_N && parsedInputs.ok && !parsedInputs.value.includes(datasetN);

  const run = () => {
    if (parsedInputs.ok && parsedSettings.settings) {
      worker.runBatch(parsedInputs.value, settings.mode, parsedSettings.settings);
    }
  };

  return (
    <div className="space-y-5">
      <Panel
        title="Benchmark banyak input"
        description={
          <>
            Ukur running time pada beberapa nilai <V>n</V> sekaligus, lalu bandingkan lewat grafik dan tabel.
          </>
        }
      >
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            run();
          }}
        >
          <TestSettings value={settings} onChange={onSettingsChange} disabled={busy} />

          <div>
            <p className="mb-1.5 text-sm font-semibold text-muted">Preset skenario</p>
            <div className="grid gap-2 md:grid-cols-3">
              {BATCH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={normalized === formatInputList(preset.inputs)}
                  onClick={() => onInputTextChange(formatInputList(preset.inputs))}
                  className="flex flex-col rounded-md border border-line-strong px-4 py-2.5 text-left hover:bg-plane disabled:cursor-not-allowed disabled:opacity-60 aria-pressed:border-ink aria-pressed:bg-plane aria-pressed:shadow-[inset_0_0_0_1px_var(--color-ink)]"
                >
                  <span className="block font-semibold">{preset.label}</span>
                  <span className="block text-sm text-muted">{preset.range}</span>
                  {PRESET_PURPOSE[preset.id] && (
                    <span className="mt-1.5 block border-t border-line pt-1.5 text-sm">{PRESET_PURPOSE[preset.id]}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-muted">
              Daftar ukuran input (<V>n</V>), pisahkan dengan koma, 0 sampai {formatInt(MAX_N)}
            </label>
            <div className="flex flex-wrap gap-3">
              <input
                id={inputId}
                className={`${INPUT_CLASS} min-w-0 flex-1 basis-full sm:basis-96`}
                value={inputText}
                disabled={busy}
                aria-invalid={!parsedInputs.ok}
                aria-describedby={`${inputId}-error`}
                onChange={(event) => onInputTextChange(event.target.value)}
              />
              {canAddDatasetN && (
                <Button
                  className="w-full sm:w-auto"
                  disabled={busy}
                  onClick={() =>
                    onInputTextChange(
                      formatInputList([...parsedInputs.value, datasetN].sort((a, b) => a - b)),
                    )
                  }
                >
                  <Plus aria-hidden size={18} />
                  Tambah n dataset ({formatInt(datasetN)})
                </Button>
              )}
            </div>
            {!parsedInputs.ok && <FieldError id={`${inputId}-error`}>{parsedInputs.error}</FieldError>}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* key memastikan React membuat elemen baru; tanpa itu klik "Batal" ikut mengirim form. */}
            {running ? (
              <Button key="cancel" className="w-full sm:w-auto" onClick={worker.cancel}>
                <Square aria-hidden size={16} />
                Batal
              </Button>
            ) : (
              <Button
                key="run"
                type="submit"
                variant="primary"
                className="w-full sm:w-auto"
                disabled={busy || !parsedInputs.ok || !parsedSettings.settings}
              >
                <Play aria-hidden size={18} />
                Jalankan benchmark
              </Button>
            )}
            <BatchStatus batch={batch} otherRunBusy={busy && !running} />
          </div>
        </form>
      </Panel>

      {batch.rows.length > 0 ? (
        <>
          <Suspense
            fallback={
              <p className="h-[30rem] rounded-lg border border-line bg-sheet p-5 shadow-xs sm:h-[40rem] sm:p-7">
                Memuat grafik...
              </p>
            }
          >
            <RuntimeChart rows={batch.rows} mode={batch.mode} running={running} />
          </Suspense>
          <ResultsTable rows={batch.rows} running={running} />
        </>
      ) : (
        !running && (
          <p className="rounded-lg border-2 border-dashed border-line-strong p-8 text-center text-muted">
            Pilih preset, lalu jalankan benchmark. Grafik dan tabel akan muncul di sini.
          </p>
        )
      )}
      <MethodNote timerResolutionMs={batch.timerResolutionMs} />
      {batch.rows.length > 0 && !running && (
        <NextStep label="Lanjut ke Langkah 4: Baca Kesimpulan & Kode" onClick={onNext} />
      )}
    </div>
  );
}

function BatchStatus({ batch, otherRunBusy }: { batch: BatchState; otherRunBusy: boolean }) {
  const { status, progress, rows, error } = batch;

  if (otherRunBusy) return <p className="text-muted">Uji tunggal sedang berjalan. Tunggu sampai selesai.</p>;
  if (status === 'running') {
    const percent = progress ? Math.round((progress.completedSteps / progress.totalSteps) * 100) : 0;
    return (
      <div className="w-full sm:w-auto sm:min-w-60 sm:flex-1">
        <p role="status">{describeProgress(progress)}</p>
        <div
          role="progressbar"
          aria-label="Kemajuan benchmark"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line"
        >
          <div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${percent}%` }} />
        </div>
      </div>
    );
  }
  if (status === 'done') {
    return (
      <p role="status">
        Selesai: {rows.length} ukuran input, masing-masing {progress?.rounds} sampel.
      </p>
    );
  }
  if (status === 'cancelled') {
    return (
      <p role="status">
        {rows.length > 0
          ? `Dibatalkan pada sampel ke-${progress?.round} dari ${progress?.rounds}. Hasil sementara tetap ditampilkan.`
          : 'Dibatalkan sebelum ada hasil.'}
      </p>
    );
  }
  if (status === 'error') {
    return (
      <p role="alert" className="font-semibold text-danger">
        Benchmark gagal: {error}
      </p>
    );
  }
  return null;
}

function describeProgress(progress: BatchProgress | null): string {
  if (!progress) return 'Menjalankan pemanasan JIT...';
  const { round, rounds, currentN } = progress;
  return round === 0
    ? `Menentukan jumlah pengulangan untuk n = ${formatInt(currentN)}`
    : `Sampel ${round} dari ${rounds}, mengukur n = ${formatInt(currentN)}`;
}
