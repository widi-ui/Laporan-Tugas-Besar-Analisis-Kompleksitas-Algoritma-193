import { Download, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { compareRow, describeComparison, type Comparison } from '../lib/analysis';
import { downloadCsv } from '../lib/download';
import { formatInt, formatMeasuredTime, formatRatio, formatTime } from '../lib/format';
import { tableToCsv, type CsvStyle } from '../lib/tableCsv';
import type { Algorithm, BenchmarkRow, Measurement } from '../lib/types';
import { AlgorithmTag } from './AlgorithmTag';
import { OverflowBadge } from './OverflowBadge';
import { Button, INPUT_CLASS, M, Panel } from './ui';

export function ResultsTable({ rows, running }: { rows: BenchmarkRow[]; running: boolean }) {
  const [csvStyle, setCsvStyle] = useState<CsvStyle>('standar');
  const kinds = new Set(rows.map((row) => compareRow(row).kind));

  return (
    <Panel
      title="Tabel perbandingan running time"
      description={`Setiap baris adalah hasil adu kecepatan untuk satu ukuran n. Angka yang lebih kecil berarti lebih cepat. ${
        kinds.has('faster')
          ? 'Sel berwarna menandai algoritma yang lebih cepat pada baris tersebut.'
          : 'Waktu adalah rata-rata per satu kali eksekusi.'
      }`}
      actions={
        <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto">
          <label className="block w-full min-w-0 sm:w-auto">
            <span className="mb-1.5 block text-sm font-semibold text-muted">Format angka CSV</span>
            <select
              className={INPUT_CLASS}
              value={csvStyle}
              onChange={(event) => setCsvStyle(event.target.value as CsvStyle)}
            >
              <option value="standar">Standar (1.5 dan koma)</option>
              <option value="excel-id">Excel Indonesia (1,5 dan titik koma)</option>
            </select>
          </label>
          <Button
            className="w-full sm:w-auto"
            disabled={rows.length === 0 || running}
            onClick={() => downloadCsv(tableToCsv(rows, csvStyle), 'hasil-benchmark-faktorial.csv')}
          >
            <Download aria-hidden size={18} />
            Export tabel ke CSV
          </Button>
        </div>
      }
    >
      {/* Tabel lebar digeser di dalam kotaknya sendiri, sehingga halaman tidak ikut tergeser di HP. */}
      <div
        className="-mx-5 overflow-x-auto overscroll-x-contain sm:mx-0"
        tabIndex={0}
        role="region"
        aria-label="Tabel hasil benchmark"
      >
        <table className="w-full min-w-[68rem] border-collapse text-right tabular-nums">
          <thead>
            <tr className="border-b-2 border-ink align-bottom [&>th]:px-3 [&>th]:pb-2 [&>th]:font-semibold">
              <th scope="col">
                Input size (<i className="font-math">n</i>)
              </th>
              <th scope="col">
                Jumlah digit (<i className="font-math">n</i>!)
              </th>
              <th scope="col">
                Operasi dasar{' '}
                <M>
                  <i>C</i>(<i>n</i>)
                </M>
              </th>
              <th scope="col">
                Waktu <AlgorithmTag algorithm="iterative" />
              </th>
              <th scope="col">
                Waktu <AlgorithmTag algorithm="recursive" />
              </th>
              <th scope="col">Rasio dan selisih (rekursif terhadap iteratif)</th>
              <th scope="col" className="text-left">
                Status / catatan
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <ResultRow key={row.n} row={row} />
            ))}
          </tbody>
        </table>
      </div>
      {kinds.has('tie') && (
        <p className="mt-4 text-sm text-muted">
          Hampir setara berarti selisihnya di bawah 5%, lebih kecil daripada derau pengukuran, jadi tidak ada pemenang.
        </p>
      )}
    </Panel>
  );
}

const ROW_TINT: Record<Algorithm, string> = { iterative: 'bg-iter-soft/45', recursive: 'bg-rec-soft/45' };

function rowBackground(comparison: Comparison): string {
  if (comparison.kind === 'overflow') return 'bg-danger-soft/60';
  return comparison.kind === 'faster' ? ROW_TINT[comparison.winner] : '';
}

function ResultRow({ row }: { row: BenchmarkRow }) {
  const comparison = compareRow(row);
  const winner = comparison.kind === 'faster' ? comparison.winner : null;

  return (
    <tr className={`border-b border-line [&>td]:px-3 [&>td]:py-2.5 [&>th]:px-3 ${rowBackground(comparison)}`}>
      <th scope="row" className="text-lg font-bold">
        {formatInt(row.n)}
      </th>
      <td>{formatInt(row.digits)}</td>
      <td>{formatInt(row.operations)}</td>
      <TimeCell measurement={row.iterative} algorithm="iterative" isWinner={winner === 'iterative'} />
      <TimeCell measurement={row.recursive} algorithm="recursive" isWinner={winner === 'recursive'} />
      <td>
        <DifferenceCell row={row} comparison={comparison} />
      </td>
      <td className="text-left">
        {comparison.kind === 'overflow' ? (
          <span className="inline-flex items-center gap-2">
            Rekursif: <OverflowBadge />
          </span>
        ) : (
          describeComparison(comparison)
        )}
      </td>
    </tr>
  );
}

const WINNER_CELL: Record<Algorithm, string> = {
  iterative: 'bg-iter-soft shadow-[inset_4px_0_0_var(--color-iter)]',
  recursive: 'bg-rec-soft shadow-[inset_4px_0_0_var(--color-rec)]',
};

function TimeCell({
  measurement,
  algorithm,
  isWinner,
}: {
  measurement: Measurement | null;
  algorithm: Algorithm;
  isWinner: boolean;
}) {
  if (!measurement) return <td className="text-muted">Tidak diuji</td>;
  if (measurement.status === 'stack-overflow') {
    return (
      <td className="font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <TriangleAlert aria-hidden size={16} strokeWidth={2.5} className="text-danger" />
          Gagal
        </span>
      </td>
    );
  }
  return (
    <td className={isWinner ? WINNER_CELL[algorithm] : ''}>
      <span className={`block ${isWinner ? 'font-bold' : ''}`}>{formatMeasuredTime(measurement, 'us')}</span>
      <span className="block text-sm text-muted">{formatMeasuredTime(measurement, 'ms')}</span>
    </td>
  );
}

function DifferenceCell({ row, comparison }: { row: BenchmarkRow; comparison: Comparison }) {
  const { iterative, recursive } = row;
  if (!('ratio' in comparison) || iterative?.status !== 'ok' || recursive?.status !== 'ok') {
    return <span className="text-muted">Tidak ada</span>;
  }

  const difference = recursive.avgTimeMs - iterative.avgTimeMs;
  return (
    <>
      <span className="block font-semibold">{formatRatio(comparison.ratio)}</span>
      <span className="block text-sm text-muted">
        {difference < 0 ? '−' : '+'}
        {formatTime(Math.abs(difference), 'us')}
      </span>
    </>
  );
}
