import { LoaderCircle, Play, Square } from 'lucide-react';
import { useId, useState } from 'react';
import type { BenchmarkWorker } from '../hooks/useBenchmarkWorker';
import { compareRow, describeComparison } from '../lib/analysis';
import { formatInt, formatMeasuredTime, groupThousands, toScientific } from '../lib/format';
import { SINGLE_SCENARIOS, parseN } from '../lib/inputs';
import { MAX_N } from '../lib/limits';
import type { Algorithm, SingleRunResult } from '../lib/types';
import { AlgorithmTag } from './AlgorithmTag';
import { FullNumberDialog } from './FullNumberDialog';
import { MethodNote } from './MethodNote';
import { OverflowBadge } from './OverflowBadge';
import { TestSettings, parseTestSettings, type TestSettingsValue } from './TestSettings';
import { Button, FieldError, INPUT_CLASS, M, NextStep, Panel, V } from './ui';

const MAX_INLINE_DIGITS = 50;

export function SingleRunView({
  worker,
  nText,
  onNTextChange,
  settings,
  onSettingsChange,
  datasetN,
  onNext,
}: {
  worker: BenchmarkWorker;
  nText: string;
  onNTextChange: (text: string) => void;
  settings: TestSettingsValue;
  onSettingsChange: (value: TestSettingsValue) => void;
  datasetN: number;
  onNext: () => void;
}) {
  const inputId = useId();
  const parsedN = parseN(nText);
  const parsedSettings = parseTestSettings(settings);
  const { single, busy } = worker;
  const running = single.status === 'running';
  const scenarios = [
    ...SINGLE_SCENARIOS,
    ...(datasetN > 0 ? [{ label: 'Dari dataset', inputs: [datasetN] }] : []),
  ];

  const run = () => {
    if (parsedN.ok && parsedSettings.settings) {
      worker.runSingle(parsedN.value, settings.mode, parsedSettings.settings);
    }
  };

  return (
    <div className="space-y-5">
      <Panel
        title="Uji tunggal"
        description={
          <>
            Hitung <V>n</V>! untuk satu jumlah kelompok dan lihat waktu eksekusinya.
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

          <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <div>
              <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-muted">
                Jumlah kelompok (<V>n</V>), 0 sampai {formatInt(MAX_N)}
              </label>
              <input
                id={inputId}
                inputMode="numeric"
                className={`${INPUT_CLASS} text-2xl font-bold sm:max-w-96 lg:max-w-none`}
                value={nText}
                disabled={busy}
                aria-invalid={!parsedN.ok}
                aria-describedby={`${inputId}-error`}
                onChange={(event) => onNTextChange(event.target.value)}
              />
              {!parsedN.ok && <FieldError id={`${inputId}-error`}>{parsedN.error}</FieldError>}
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-4">
              {scenarios.map((scenario) => (
                <div key={scenario.label}>
                  <p className="mb-1.5 text-sm font-semibold text-muted">{scenario.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {scenario.inputs.map((n) => (
                      <Button
                        key={n}
                        disabled={busy}
                        aria-pressed={parsedN.ok && parsedN.value === n}
                        className="aria-pressed:border-ink aria-pressed:bg-plane"
                        onClick={() => onNTextChange(String(n))}
                      >
                        {formatInt(n)}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              variant="primary"
              className="w-full sm:w-auto"
              disabled={busy || !parsedN.ok || !parsedSettings.settings}
            >
              {running ? (
                <LoaderCircle aria-hidden size={18} className="animate-spin" />
              ) : (
                <Play aria-hidden size={18} />
              )}
              {running ? 'Menghitung...' : 'Jalankan uji'}
            </Button>
            {running && (
              <Button className="w-full sm:w-auto" onClick={worker.cancel}>
                <Square aria-hidden size={16} />
                Batal
              </Button>
            )}
            {!running && busy && <p className="text-muted">Benchmark sedang berjalan. Tunggu sampai selesai.</p>}
            {single.status === 'cancelled' && <p className="text-muted">Uji dibatalkan.</p>}
            {single.error && (
              <p role="alert" className="font-semibold text-danger">
                Uji gagal: {single.error}
              </p>
            )}
          </div>
        </form>
      </Panel>

      {single.result && (
        <div className={running ? 'opacity-50' : ''} aria-busy={running}>
          <SingleResult result={single.result} />
        </div>
      )}
      <MethodNote timerResolutionMs={single.result?.timerResolutionMs ?? null} />
      <NextStep label="Lanjut ke Langkah 3: Adu Kecepatan & Grafik" onClick={onNext} />
    </div>
  );
}

function SingleResult({ result }: { result: SingleRunResult }) {
  const { n, value, iterative, recursive } = result;
  const comparison = compareRow({
    iterative: iterative?.measurement ?? null,
    recursive: recursive?.measurement ?? null,
  });

  return (
    <div className="space-y-5">
      <FactorialValue n={n} value={value} />
      <div className={`grid gap-5 ${iterative && recursive ? 'md:grid-cols-2' : ''}`}>
        {iterative && <AlgorithmResult algorithm="iterative" n={n} {...iterative} />}
        {recursive && <AlgorithmResult algorithm="recursive" n={n} {...recursive} />}
      </div>
      {comparison.kind !== 'single' && (
        <p className="text-lg font-semibold" role="status">
          {comparison.kind === 'overflow'
            ? `Rekursif mengalami stack overflow pada n = ${formatInt(n)}${iterative ? ', sedangkan iteratif tetap selesai' : ''}.`
            : `${describeComparison(comparison)}.`}
        </p>
      )}
      <p className="text-muted">
        Catatan: 1 milidetik (ms) = 1.000 mikrodetik (µs). Semakin kecil angkanya, semakin cepat.
      </p>
    </div>
  );
}

function FactorialValue({ n, value }: { n: number; value: string | null }) {
  const [dialogOpen, setDialogOpen] = useState(false);

  if (value === null) {
    return (
      <div className="rounded-lg border border-line bg-sheet p-5 shadow-xs sm:p-7">
        <p className="text-xl font-semibold">
          Nilai <M>{formatInt(n)}!</M> tidak diperoleh karena rekursi terputus sebelum selesai.
        </p>
        <p className="mt-1 text-muted">Pilih mode iteratif atau bandingkan keduanya untuk melihat hasilnya.</p>
      </div>
    );
  }

  const isLong = value.length > MAX_INLINE_DIGITS;
  const scientific = toScientific(value);
  return (
    <div className="rounded-lg border border-line bg-sheet p-5 shadow-xs sm:p-7">
      <p className="text-muted">
        Banyaknya urutan presentasi untuk {formatInt(n)} kelompok, {formatInt(value.length)} digit
      </p>
      <p className="mt-2 font-math text-2xl leading-snug [overflow-wrap:anywhere] sm:text-4xl">
        {formatInt(n)}! {isLong ? '≈' : '='}{' '}
        {isLong ? (
          <>
            {scientific.mantissa} × 10<sup>{scientific.exponent}</sup>
          </>
        ) : (
          groupThousands(value)
        )}
      </p>
      <Button className="mt-4 w-full sm:w-auto" onClick={() => setDialogOpen(true)}>
        Lihat/salin angka lengkap
      </Button>
      {dialogOpen && <FullNumberDialog n={n} value={value} onClose={() => setDialogOpen(false)} />}
    </div>
  );
}

function AlgorithmResult({
  algorithm,
  n,
  measurement,
  operations,
}: {
  algorithm: Algorithm;
  n: number;
} & NonNullable<SingleRunResult['iterative']>) {
  const overflow = measurement.status === 'stack-overflow';
  const frames = algorithm === 'iterative' ? 1 : Math.max(1, n);

  return (
    <section
      className={`rounded-lg border border-t-4 border-line bg-sheet p-5 shadow-xs sm:p-7 ${
        algorithm === 'iterative' ? 'border-t-iter' : 'border-t-rec'
      }`}
    >
      <h3 className="text-lg font-bold">
        <AlgorithmTag algorithm={algorithm} />
      </h3>
      {overflow ? (
        <div className="mt-3 space-y-2">
          <OverflowBadge />
          <p>{measurement.message}</p>
        </div>
      ) : (
        <>
          <p className="mt-3 text-2xl font-bold sm:text-3xl">{formatMeasuredTime(measurement, 'us')}</p>
          <p className="text-muted">
            {formatMeasuredTime(measurement, 'ms')} per eksekusi, median {measurement.samples} sampel dengan R ={' '}
            {formatInt(measurement.repetitions)}
          </p>
        </>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4">
        <div>
          <dt className="text-sm text-muted">
            Operasi dasar{' '}
            <M>
              <i>C</i>(<i>n</i>)
            </M>
          </dt>
          <dd className="text-lg font-semibold">
            {operations === null ? 'Tidak selesai' : `${formatInt(operations)} perkalian`}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Call stack</dt>
          <dd className="text-lg font-semibold">
            {overflow ? `Penuh, butuh ${formatInt(frames)} frame` : `Aman, ${formatInt(frames)} frame`}
          </dd>
        </div>
      </dl>
    </section>
  );
}
