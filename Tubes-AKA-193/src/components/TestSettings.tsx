import { ChevronRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { formatInt } from '../lib/format';
import { parseInteger } from '../lib/inputs';
import { DEFAULT_SAMPLES, MAX_MANUAL_REPETITIONS, MAX_SAMPLES } from '../lib/limits';
import { MODE_LABEL, type BenchmarkSettings, type Mode } from '../lib/types';
import { AlgorithmTag } from './AlgorithmTag';
import { FieldError, INPUT_CLASS, Segmented, type SegmentOption } from './ui';

export interface TestSettingsValue {
  mode: Mode;
  repetitionMode: 'auto' | 'manual';
  repetitionText: string;
  samplesText: string;
}

export const DEFAULT_TEST_SETTINGS: TestSettingsValue = {
  mode: 'both',
  repetitionMode: 'auto',
  repetitionText: '100',
  samplesText: String(DEFAULT_SAMPLES),
};

interface ParsedSettings {
  settings: BenchmarkSettings | null;
  repetitionError: string | null;
  samplesError: string | null;
}

export function parseTestSettings(value: TestSettingsValue): ParsedSettings {
  const repetitions = value.repetitionMode === 'auto' ? null : parseInteger(value.repetitionText);
  const samples = parseInteger(value.samplesText);

  const repetitionError =
    value.repetitionMode === 'manual' &&
    (repetitions === null || repetitions < 1 || repetitions > MAX_MANUAL_REPETITIONS)
      ? `Isi 1 sampai ${formatInt(MAX_MANUAL_REPETITIONS)}.`
      : null;
  const samplesError =
    samples === null || samples < 1 || samples > MAX_SAMPLES ? `Isi 1 sampai ${MAX_SAMPLES}.` : null;

  return {
    settings: repetitionError || samplesError || samples === null ? null : { repetitions, samples },
    repetitionError,
    samplesError,
  };
}

const MODE_OPTIONS: SegmentOption<Mode>[] = [
  { value: 'iterative', label: <AlgorithmTag algorithm="iterative" inherit /> },
  { value: 'recursive', label: <AlgorithmTag algorithm="recursive" inherit /> },
  { value: 'both', label: MODE_LABEL.both },
];

/** Ringkasan pengaturan lanjutan yang sedang berlaku, ditampilkan pada label yang tertutup. */
function describeAdvanced(value: TestSettingsValue, hasError: boolean): string {
  if (hasError) return 'Ada isian yang perlu diperbaiki';
  const samples = parseInteger(value.samplesText) ?? 0;
  const repetition =
    value.repetitionMode === 'auto' ? 'Otomatis' : `R = ${formatInt(parseInteger(value.repetitionText) ?? 0)}`;
  return `${repetition}, ${formatInt(samples)} sampel`;
}

export function TestSettings({
  value,
  onChange,
  disabled,
  children,
}: {
  value: TestSettingsValue;
  onChange: (value: TestSettingsValue) => void;
  disabled: boolean;
  children?: ReactNode;
}) {
  const { repetitionError, samplesError } = parseTestSettings(value);
  const hasError = repetitionError !== null || samplesError !== null;
  const [advancedOpen, setAdvancedOpen] = useState(hasError);
  const update = (patch: Partial<TestSettingsValue>) => onChange({ ...value, ...patch });

  // Isian yang salah tidak boleh tersembunyi di balik bagian yang tertutup.
  useEffect(() => {
    if (hasError) setAdvancedOpen(true);
  }, [hasError]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
        <Segmented
          legend="Mode algoritma"
          name="mode"
          options={MODE_OPTIONS}
          value={value.mode}
          onChange={(mode) => update({ mode })}
          disabled={disabled}
        />
        {children}
      </div>

      <details
        open={advancedOpen}
        onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
        className="group rounded-md border border-line"
      >
        <summary className="flex list-none items-start gap-2 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
          <ChevronRight
            aria-hidden
            size={18}
            strokeWidth={2.4}
            className="mt-1 shrink-0 transition-transform group-open:rotate-90"
          />
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="font-semibold underline decoration-line-strong underline-offset-4">
              Pengaturan pengukuran lanjutan (opsional)
            </span>
            <span className={`text-sm ${hasError ? 'font-semibold text-danger' : 'text-muted'}`}>
              {describeAdvanced(value, hasError)}
            </span>
          </span>
        </summary>
        <div className="border-t border-line px-4 pt-3 pb-4">
          <p className="max-w-[70ch] text-muted">
            Biarkan otomatis bila ragu. Satu sampel menjalankan fungsi sebanyak R kali lalu dirata-rata, dan hasil
            akhirnya adalah median dari semua sampel.
          </p>
          <div className="mt-4 flex flex-wrap items-start gap-x-8 gap-y-5">
            <div className="flex flex-wrap items-start gap-3">
              <Segmented
                legend="Pengulangan per sampel (R)"
                name="repetition-mode"
                options={[
                  { value: 'auto', label: 'Otomatis' },
                  { value: 'manual', label: 'Manual' },
                ]}
                value={value.repetitionMode}
                onChange={(repetitionMode) => update({ repetitionMode })}
                disabled={disabled}
              />
              {value.repetitionMode === 'manual' && (
                <label className="block w-28">
                  <span className="mb-1.5 block text-sm font-semibold text-muted">Nilai R</span>
                  <input
                    inputMode="numeric"
                    className={INPUT_CLASS}
                    value={value.repetitionText}
                    disabled={disabled}
                    aria-invalid={repetitionError !== null}
                    aria-describedby="repetition-error"
                    onChange={(event) => update({ repetitionText: event.target.value })}
                  />
                  {repetitionError && <FieldError id="repetition-error">{repetitionError}</FieldError>}
                </label>
              )}
            </div>
            <label className="block w-32">
              <span className="mb-1.5 block text-sm font-semibold text-muted">Jumlah sampel</span>
              <input
                inputMode="numeric"
                className={INPUT_CLASS}
                value={value.samplesText}
                disabled={disabled}
                aria-invalid={samplesError !== null}
                aria-describedby="samples-error"
                onChange={(event) => update({ samplesText: event.target.value })}
              />
              {samplesError && <FieldError id="samples-error">{samplesError}</FieldError>}
            </label>
          </div>
        </div>
      </details>
    </div>
  );
}
