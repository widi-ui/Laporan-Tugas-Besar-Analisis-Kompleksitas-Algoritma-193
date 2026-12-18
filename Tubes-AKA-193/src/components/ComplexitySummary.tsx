import type { ReactNode } from 'react';
import { ALGORITHM_LABEL, type Algorithm } from '../lib/types';
import { AlgorithmTag } from './AlgorithmTag';
import { M, V } from './ui';

/** C(n) = n − 1 hanya berlaku untuk n ≥ 1; untuk n = 0 perulangan atau rekursinya tidak mengalikan apa pun. */
function OperationCount() {
  return (
    <>
      <M>
        <i>C</i>(<i>n</i>) = <i>n</i> − 1
      </M>
      <span className="mt-0.5 block text-sm text-muted">
        <M>
          (<i>n</i> ≥ 1; <i>C</i>(0) = 0)
        </M>
      </span>
    </>
  );
}

const CARDS: Record<
  Algorithm,
  { border: string; rows: [string, ReactNode][]; note: ReactNode; analogy: string }
> = {
  iterative: {
    border: 'border-t-iter',
    rows: [
      ['Waktu', <M>O(<i>n</i>)</M>],
      ['Ruang', <M>O(1)</M>],
      ['Operasi dasar', <OperationCount />],
    ],
    note: (
      <>
        Satu perulangan dengan satu akumulator. Ruang <M>O(1)</M> tidak menghitung ukuran bit BigInt hasil.
      </>
    ),
    analogy: 'menghitung maju 1×2×3… di satu lembar kertas coretan—hemat memori dan tidak mudah penuh.',
  },
  recursive: {
    border: 'border-t-rec',
    rows: [
      ['Waktu', <M>O(<i>n</i>)</M>],
      ['Ruang', <M>O(<i>n</i>)</M>],
      ['Operasi dasar', <OperationCount />],
    ],
    note: (
      <>
        Setiap pemanggilan menempati satu frame call stack, sehingga <V>n</V> yang besar dapat memicu stack
        overflow.
      </>
    ),
    analogy:
      "menumpuk catatan 'hitung dulu yang sebelumnya' di memori—jika jumlah kelompok terlalu besar, tumpukannya bisa kepenuhan (Stack Overflow).",
  },
};

export function ComplexitySummary() {
  return (
    <div className="space-y-3">
      <div className="grid gap-5 md:grid-cols-2">
        {(Object.keys(CARDS) as Algorithm[]).map((algorithm) => {
          const card = CARDS[algorithm];
          return (
            <section
              key={algorithm}
              className={`rounded-lg border border-t-4 border-line bg-sheet p-5 shadow-xs sm:p-7 ${card.border}`}
            >
              <h2 className="text-xl font-bold">
                <AlgorithmTag algorithm={algorithm} label={`Faktorial ${ALGORITHM_LABEL[algorithm].toLowerCase()}`} />
              </h2>
              <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-4 sm:gap-x-12">
                {card.rows.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="mt-0.5 text-2xl">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-muted">{card.note}</p>
              <p className="mt-3 border-t border-line pt-3">
                <b>Analogi:</b> {card.analogy}
              </p>
            </section>
          );
        })}
      </div>
      <p className="max-w-[78ch] text-muted">
        Pada kedua algoritma, banyaknya operasi dasar hanya bergantung pada <V>n</V>, sehingga tidak ada perbedaan
        kasus terbaik, terburuk, maupun rata-rata (<i>best/worst/average case</i>): semuanya{' '}
        <M>
          Θ(<i>n</i>)
        </M>
        , yang berarti juga <M>O(<i>n</i>)</M>.
      </p>
    </div>
  );
}
