import { MAX_BATCH_INPUTS, MAX_N } from './limits';
import { formatInt } from './format';

export interface BatchPreset {
  id: string;
  label: string;
  range: string;
  inputs: number[];
}

export const BATCH_PRESETS: BatchPreset[] = [
  {
    id: 'kelas',
    label: 'Skenario dataset kelas',
    range: '5 sampai 1.000 kelompok',
    inputs: [5, 10, 20, 30, 40, 50, 100, 200, 250, 500, 1000],
  },
  {
    id: 'lengkap',
    label: 'Skala lengkap dan stress test',
    range: '1 sampai 10.000 kelompok',
    inputs: [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2000, 5000, 10000],
  },
  {
    id: 'kecil',
    label: 'Input kecil dan base case',
    range: '0 sampai 50 kelompok',
    inputs: [0, 1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50],
  },
];

export const SINGLE_SCENARIOS: { label: string; inputs: number[] }[] = [
  // Faktorial tidak punya best/worst case yang berbeda; n = 0 dan n = 1 adalah kasus basis.
  { label: 'Kasus basis (base case)', inputs: [0, 1] },
  { label: 'Kelas kecil', inputs: [10, 20] },
  { label: 'Dataset penuh', inputs: [200, 250, 500, 1000] },
  { label: 'Stress test', inputs: [5000, 10000] },
];

/** Menerima "10000" maupun penulisan Indonesia "10.000"; selain bilangan bulat tak negatif ditolak. */
export function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  if (/^\d{1,3}(\.\d{3})+$/.test(trimmed)) return Number(trimmed.replaceAll('.', ''));
  return null;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseN(text: string): Parsed<number> {
  if (text.trim() === '') return { ok: false, error: 'Isi nilai n terlebih dahulu.' };
  if (/^-/.test(text.trim())) {
    return { ok: false, error: 'Nilai n tidak boleh negatif karena faktorial hanya terdefinisi untuk n ≥ 0.' };
  }
  const value = parseInteger(text);
  if (value === null) return { ok: false, error: `"${text.trim()}" bukan bilangan bulat.` };
  if (value > MAX_N) return { ok: false, error: `Nilai n paling besar ${formatInt(MAX_N)}.` };
  return { ok: true, value };
}

/** Hasil diurutkan menaik dan tanpa duplikat agar grafik selalu terbaca dari kiri ke kanan. */
export function parseInputList(text: string): Parsed<number[]> {
  const tokens = text.split(/[\s,;]+/).filter(Boolean);
  if (tokens.length === 0) return { ok: false, error: 'Isi minimal satu ukuran input.' };

  const values = new Set<number>();
  for (const token of tokens) {
    const parsed = parseN(token);
    if (!parsed.ok) return parsed;
    values.add(parsed.value);
  }
  if (values.size > MAX_BATCH_INPUTS) {
    return { ok: false, error: `Paling banyak ${MAX_BATCH_INPUTS} ukuran input dalam satu benchmark.` };
  }
  return { ok: true, value: [...values].sort((a, b) => a - b) };
}

export function formatInputList(inputs: readonly number[]): string {
  return inputs.join(', ');
}
