import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareRow, describeComparison, fitGrowth, summarize } from './analysis';
import { findStackLimitFromRows, median, runBatchBenchmark, runSingle } from './benchmark';
import {
  DEFAULT_FILTER,
  DatasetError,
  countGroups,
  filterStudents,
  groupMembers,
  parseDataset,
} from './dataset';
import { formatTime, groupThousands, toScientific } from './format';
import { parseInputList, parseN } from './inputs';
import { identityOrder, orderRank, shuffled, smallFactorial } from './permutation';
import { tableToCsv } from './tableCsv';
import type { BatchProgress, BenchmarkRow, BenchmarkSettings, Measurement, Mode } from './types';

const AUTO = { repetitions: null, samples: 2 };
const FAST = { repetitions: 2, samples: 2 };
const RESOLUTION_MS = 0.0001;

function timed(avgTimeMs: number): Measurement {
  return { status: 'ok', avgTimeMs, repetitions: 10, samples: 5, belowResolution: false };
}
function benchmarkInput(n: number, mode: Mode, settings: BenchmarkSettings, resolutionMs: number): BenchmarkRow {
  const [result] = runBatchBenchmark([n], mode, settings, resolutionMs, { onProgress: () => {}, onRows: () => {} });
  return result!;
}
const overflow: Measurement = { status: 'stack-overflow', message: 'penuh' };
function row(n: number, iterative: Measurement | null, recursive: Measurement | null): BenchmarkRow {
  return { n, digits: 1, operations: Math.max(0, n - 1), iterative, recursive };
}

describe('dataset', () => {
  const bundled = readFileSync('public/data/StudentsPerformance.csv', 'utf8');
  const { students, skippedRows } = parseDataset(bundled);

  it('membaca 1.000 siswa dari dataset bawaan', () => {
    expect(students).toHaveLength(1000);
    expect(skippedRows).toBe(0);
  });

  it('filter gabungan membagi dataset tanpa sisa', () => {
    const female = filterStudents(students, { ...DEFAULT_FILTER, gender: 'female' });
    const male = filterStudents(students, { ...DEFAULT_FILTER, gender: 'male' });
    expect(female.length + male.length).toBe(1000);

    const narrow = filterStudents(students, { ethnicity: 'group a', preparation: 'none', gender: 'male' });
    expect(narrow.length).toBeGreaterThan(0);
    expect(narrow.every((s) => s.ethnicity === 'group a' && s.preparation === 'none' && s.gender === 'male')).toBe(true);
  });

  it('menghitung n = ceil(M / k) dan mengisi kelompok terakhir dengan sisa siswa', () => {
    expect(countGroups(1000, 5)).toBe(200);
    expect(countGroups(1000, 7)).toBe(143);
    expect(countGroups(0, 5)).toBe(0);
    expect(groupMembers(students, 7, 142)).toHaveLength(1000 - 142 * 7);
  });

  it('menolak CSV dengan kolom yang tidak sesuai', () => {
    expect(() => parseDataset('nama,nilai\nAni,90')).toThrow(DatasetError);
    expect(() => parseDataset('<!doctype html><html></html>')).toThrow(/Kolom yang tidak ditemukan/);
  });

  it('melewati baris yang tidak lengkap', () => {
    const [header, first] = bundled.split(/\r?\n/);
    const result = parseDataset(`${header}\n${first}\n"male","group A","x","y","none","","50","50"`);
    expect(result.students).toHaveLength(1);
    expect(result.skippedRows).toBe(1);
  });
});

describe('pengukuran', () => {
  it('mode adaptif menghasilkan waktu positif untuk n kecil', () => {
    const result = benchmarkInput(0, 'both', AUTO, RESOLUTION_MS);
    for (const measurement of [result.iterative, result.recursive]) {
      expect(measurement?.status).toBe('ok');
      if (measurement?.status === 'ok') {
        expect(measurement.avgTimeMs).toBeGreaterThan(0);
        expect(measurement.repetitions).toBeLessThanOrEqual(50_000);
      }
    }
  });

  it('n >= 2000 diulang paling banyak 5 kali per sampel', () => {
    const { iterative } = benchmarkInput(2000, 'iterative', AUTO, RESOLUTION_MS);
    expect(iterative?.status === 'ok' && iterative.repetitions).toBeLessThanOrEqual(5);
  });

  it('memakai jumlah pengulangan manual', () => {
    const result = benchmarkInput(50, 'both', FAST, RESOLUTION_MS);
    expect(result.iterative).toMatchObject({ repetitions: 2, samples: 2 });
    expect(result.recursive).toMatchObject({ repetitions: 2, samples: 2 });
  });

  it('waktu di bawah resolusi timer dilaporkan sebagai batas atas, bukan nol', () => {
    const { iterative } = benchmarkInput(1, 'iterative', FAST, 1000);
    expect(iterative).toMatchObject({ belowResolution: true, avgTimeMs: 500 });
  });

  it('stack overflow tercatat dan batasnya ditemukan', () => {
    const rows = [benchmarkInput(100, 'recursive', FAST, RESOLUTION_MS), benchmarkInput(60_000, 'recursive', FAST, RESOLUTION_MS)];
    expect(rows[1]?.recursive?.status).toBe('stack-overflow');

    const limit = findStackLimitFromRows(rows);
    expect(limit).not.toBeNull();
    expect(limit!.smallestOverflow - limit!.largestOk).toBe(1);
    expect(limit!.largestOk).toBeGreaterThanOrEqual(100);
  }, 60_000);

  it('benchmark berjalan per putaran dan melaporkan hasil sementara', () => {
    const progress: BatchProgress[] = [];
    const sampleCounts: (number | null)[][] = [];
    runBatchBenchmark([5, 10], 'both', { repetitions: 1, samples: 3 }, 0, {
      onProgress: (step) => progress.push(step),
      onRows: (rows) =>
        sampleCounts.push(rows.map((r) => (r.recursive?.status === 'ok' ? r.recursive.samples : null))),
    });
    expect(progress.map((step) => [step.round, step.currentN])).toEqual([
      [0, 5], [0, 10], [1, 5], [1, 10], [2, 5], [2, 10], [3, 5], [3, 10],
    ]);
    expect(progress.map((step) => step.completedSteps)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(progress[0]?.totalSteps).toBe(8);
    expect(sampleCounts).toEqual([[1, 1], [2, 2], [3, 3]]);
  });

  it('uji tunggal mengembalikan nilai eksak', () => {
    const result = runSingle(20, 'both', FAST, RESOLUTION_MS);
    expect(result.value).toBe('2432902008176640000');
    expect(result.iterative?.operations).toBe(19);
    expect(result.recursive?.operations).toBe(19);
  });

  it('median tahan terhadap pencilan', () => {
    expect(median([1, 2, 100])).toBe(2);
    expect(median([1, 3])).toBe(2);
  });
});

describe('analisis', () => {
  it('menentukan pemenang, seri, dan stack overflow', () => {
    expect(describeComparison(compareRow(row(10, timed(1), timed(1.4))))).toBe('Iteratif lebih cepat 1,40×');
    expect(describeComparison(compareRow(row(10, timed(2), timed(1))))).toBe('Rekursif lebih cepat 2,00×');
    expect(compareRow(row(10, timed(1), timed(1.02))).kind).toBe('tie');
    expect(describeComparison(compareRow(row(10, timed(1), overflow)))).toBe('Rekursif: Stack Overflow');
    expect(compareRow(row(10, timed(1), null)).kind).toBe('single');
  });

  it('merangkum rasio dan titik overflow pertama', () => {
    const summary = summarize(
      [row(10, timed(1), timed(2)), row(20, timed(2), timed(1)), row(9000, timed(5), overflow), row(8000, timed(4), overflow)],
      null,
    );
    expect(summary.meanRatio).toBeCloseTo(1);
    expect(summary.wins).toEqual({ iterative: 1, recursive: 1, tie: 0 });
    expect(summary.firstOverflowN).toBe(8000);
    expect(summary.maxRatio).toEqual({ n: 10, ratio: 2 });
  });

  it('menaksir eksponen pertumbuhan', () => {
    const quadratic = [500, 1000, 2000].map((n) => row(n, timed(n * n), null));
    expect(fitGrowth(quadratic, 'iterative')?.exponent).toBeCloseTo(2);
    expect(fitGrowth(quadratic.slice(1), 'iterative')).toBeNull();
  });
});

describe('format dan masukan', () => {
  it('notasi ilmiah dibulatkan dengan benar', () => {
    expect(toScientific('40238')).toEqual({ mantissa: '4,02', exponent: 4 });
    expect(toScientific('99961')).toEqual({ mantissa: '1,00', exponent: 5 });
    expect(groupThousands('2432902008')).toBe('2.432.902.008');
  });

  it('waktu yang sangat kecil tidak tampil sebagai nol', () => {
    expect(formatTime(0.00000005, 'ms')).toBe('0,0000000500 ms');
    expect(formatTime(0.00000005, 'us')).toBe('0,0000500 µs');
    expect(formatTime(12.5, 'ms')).toBe('12,5000 ms');
  });

  it('membaca daftar input, membuang duplikat, dan mengurutkan', () => {
    expect(parseInputList('10, 5;5\n10.000')).toEqual({ ok: true, value: [5, 10, 10000] });
    expect(parseInputList('1, abc').ok).toBe(false);
    expect(parseInputList('  ').ok).toBe(false);
    expect(parseN('-3')).toMatchObject({ ok: false, error: expect.stringContaining('negatif') });
    expect(parseN('2.5').ok).toBe(false);
    expect(parseN('999999').ok).toBe(false);
  });

  it('CSV mengikuti gaya yang dipilih', () => {
    const rows = [row(10, timed(0.0015), timed(0.003)), row(10000, timed(50), overflow)];
    const standard = tableToCsv(rows, 'standar').split('\r\n');
    expect(standard[1]).toBe('10,1,9,1.5,0.0015,3,0.003,1.5,2,10,5,"Iteratif lebih cepat 2,00×"');
    expect(standard[2]).toContain('Stack Overflow,Stack Overflow');
    expect(tableToCsv(rows, 'excel-id').split('\r\n')[1]).toContain('10;1;9;1,5;0,0015;3;0,003');
  });
});

describe('urutan presentasi', () => {
  it('peringkat leksikografis mencakup 1 sampai n!', () => {
    expect(orderRank(identityOrder(5))).toBe(1);
    expect(orderRank([5, 4, 3, 2, 1])).toBe(smallFactorial(5));
    expect(orderRank([2, 1, 3])).toBe(3);
  });

  it('pengacakan tidak menghilangkan kelompok', () => {
    expect(shuffled(identityOrder(8)).sort((a, b) => a - b)).toEqual(identityOrder(8));
  });
});
