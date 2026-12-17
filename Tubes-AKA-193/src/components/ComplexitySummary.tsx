import type { ReactNode } from 'react';
import { ALGORITHM_LABEL, type Algorithm } from '../lib/types';
import { AlgorithmTag } from './AlgorithmTag';
import { M, V } from './ui';

const CARDS: Record<Algorithm, { border: string; rows: [string, ReactNode][]; note: ReactNode }> = {
  iterative: {
    border: 'border-t-iter',
    rows: [
      ['Waktu', <M>O(<i>n</i>)</M>],
      ['Ruang', <M>O(1)</M>],
      ['Operasi dasar', <M><i>C</i>(<i>n</i>) = <i>n</i> − 1</M>],
    ],
    note: (
      <>
        Satu perulangan dengan satu akumulator. Ruang <M>O(1)</M> tidak menghitung ukuran bit BigInt hasil.
      </>
    ),
  },
  recursive: {
    border: 'border-t-rec',
    rows: [
      ['Waktu', <M>O(<i>n</i>)</M>],
      ['Ruang', <M>O(<i>n</i>)</M>],
      ['Operasi dasar', <M><i>C</i>(<i>n</i>) = <i>n</i> − 1</M>],
    ],
    note: (
      <>
        Setiap pemanggilan menempati satu frame call stack, sehingga <V>n</V> yang besar dapat memicu stack
        overflow.
      </>
    ),
  },
};

export function ComplexitySummary() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {(Object.keys(CARDS) as Algorithm[]).map((algorithm) => {
        const card = CARDS[algorithm];
        return (
          <section
            key={algorithm}
            className={`rounded-lg border border-t-4 border-line bg-sheet p-5 sm:p-7 ${card.border}`}
          >
            <h2 className="text-xl font-bold">
              <AlgorithmTag algorithm={algorithm} label={`Faktorial ${ALGORITHM_LABEL[algorithm].toLowerCase()}`} />
            </h2>
            <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4">
              {card.rows.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="mt-0.5 text-2xl">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-muted">{card.note}</p>
          </section>
        );
      })}
    </div>
  );
}
