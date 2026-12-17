import Papa from 'papaparse';
import { compareRow, describeComparison } from './analysis';
import type { BenchmarkRow, Measurement } from './types';

/** "standar": pemisah koma, desimal titik. "excel-id": pemisah titik koma, desimal koma. */
export type CsvStyle = 'standar' | 'excel-id';

const HEADER = [
  'Input Size (n)',
  'Jumlah Digit (n!)',
  'Operasi Dasar C(n)',
  'Waktu Iteratif (µs)',
  'Waktu Iteratif (ms)',
  'Waktu Rekursif (µs)',
  'Waktu Rekursif (ms)',
  'Selisih Rekursif - Iteratif (µs)',
  'Rasio (Rekursif / Iteratif)',
  'Pengulangan per Sampel (R)',
  'Jumlah Sampel',
  'Status / Catatan',
];

export function tableToCsv(rows: readonly BenchmarkRow[], style: CsvStyle): string {
  const decimal = (value: number) => {
    const text = value.toFixed(8).replace(/\.?0+$/, '');
    return style === 'excel-id' ? text.replace('.', ',') : text;
  };
  const timeCells = (measurement: Measurement | null) => {
    if (!measurement) return ['', ''];
    if (measurement.status === 'stack-overflow') return ['Stack Overflow', 'Stack Overflow'];
    return [decimal(measurement.avgTimeMs * 1000), decimal(measurement.avgTimeMs)];
  };

  const data = rows.map((row) => {
    const { iterative, recursive } = row;
    const timed = [iterative, recursive].find((measurement) => measurement?.status === 'ok');
    const comparable = iterative?.status === 'ok' && recursive?.status === 'ok';
    return [
      row.n,
      row.digits,
      row.operations,
      ...timeCells(iterative),
      ...timeCells(recursive),
      comparable ? decimal((recursive.avgTimeMs - iterative.avgTimeMs) * 1000) : '',
      comparable ? decimal(recursive.avgTimeMs / iterative.avgTimeMs) : '',
      timed?.status === 'ok' ? timed.repetitions : '',
      timed?.status === 'ok' ? timed.samples : '',
      describeComparison(compareRow(row)),
    ];
  });

  return Papa.unparse([HEADER, ...data], { delimiter: style === 'excel-id' ? ';' : ',' });
}
