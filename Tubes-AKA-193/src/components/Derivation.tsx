import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Algorithm } from '../lib/types';
import { M, V } from './ui';

/** Notasi sigma dengan batas bawah dan atas bertumpuk, seperti pada tulisan tangan di papan tulis. */
function Sum({ from, to }: { from: ReactNode; to: ReactNode }) {
  return (
    <span className="mx-0.5 inline-flex flex-col items-center align-middle leading-none">
      <span className="text-[0.62em]">{to}</span>
      <span className="text-[1.5em] leading-[1.05]">Σ</span>
      <span className="text-[0.62em]">{from}</span>
    </span>
  );
}

/** Definisi bercabang dengan kurung kurawal, misalnya C(n) = 0 jika n ≤ 1. */
function Cases({ lhs, rows }: { lhs: ReactNode; rows: [ReactNode, ReactNode][] }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span>{lhs} =</span>
      <span aria-hidden className="text-[2.4em] leading-none font-light">
        {'{'}
      </span>
      <span className="grid grid-cols-[auto_auto] gap-x-6 gap-y-0.5">
        {rows.map(([expression, condition], index) => (
          <span key={index} className="contents">
            <span>{expression},</span>
            <span>{condition}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

interface AlignedLine {
  lhs?: ReactNode;
  /** Relasi di kolom tengah; '⋮' menandai langkah substitusi yang dilompati. */
  relation?: string;
  rhs?: ReactNode;
}

/** Rantai persamaan yang tanda samadengannya sejajar, seperti lingkungan align di LaTeX. */
function Aligned({ lines }: { lines: AlignedLine[] }) {
  return (
    <div className="overflow-x-auto overscroll-x-contain py-1">
      <div className="grid w-max grid-cols-[auto_auto_auto] gap-x-2 gap-y-1 font-math text-base sm:text-lg">
        {lines.map(({ lhs, relation = '=', rhs }, index) => (
          <span key={index} className="contents">
            <span className="text-right">{lhs}</span>
            <span className="text-center">{relation}</span>
            <span>{rhs}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Display({ children }: { children: ReactNode }) {
  // Persamaan panjang digeser di dalam kotaknya sendiri, tidak melebarkan halaman di HP.
  return (
    <div className="overflow-x-auto overscroll-x-contain py-1 font-math text-base whitespace-nowrap sm:text-lg">
      {children}
    </div>
  );
}

const C = ({ children }: { children: ReactNode }) => (
  <>
    <i>C</i>({children})
  </>
);
const n = <i>n</i>;
const i = <i>i</i>;

interface Step {
  title: ReactNode;
  body: ReactNode;
}

const INPUT_SIZE: Step = {
  title: 'Ukuran input',
  body: (
    <p>
      <V>n</V>, yaitu jumlah kelompok presentasi (bilangan bulat tak negatif).
    </p>
  ),
};

const CASE_ANALYSIS: Step = {
  title: (
    <>
      Analisis kasus (<i>best/worst/average case</i>)
    </>
  ),
  body: (
    <p>
      Banyaknya perkalian hanya bergantung pada ukuran input <V>n</V>, sehingga tidak ada perbedaan kasus terbaik,
      terburuk, maupun rata-rata.
    </p>
  ),
};

const ITERATIVE_STEPS: Step[] = [
  INPUT_SIZE,
  {
    title: 'Operasi dasar',
    body: (
      <p>
        Operasi perkalian pada baris <code className="font-mono text-[0.92em]">hasil ← hasil × i</code>.
      </p>
    ),
  },
  CASE_ANALYSIS,
  {
    title: <>Ekspresi penjumlahan (Σ)</>,
    body: (
      <div className="space-y-2">
        <p>
          Untuk <M>{n} = 0</M> atau <M>{n} = 1</M>, perulangan{' '}
          <code className="font-mono text-[0.92em]">for i ← 2 to n</code> tidak dijalankan, sehingga{' '}
          <M>
            <C>0</C> = <C>1</C> = 0
          </M>
          .
        </p>
        <p>
          Untuk <M>{n} ≥ 2</M>:
        </p>
        <Display>
          <C>{n}</C> = <Sum from={<>{i} = 2</>} to={n} /> 1 = {n} − 2 + 1 = {n} − 1
        </Display>
        <p>Secara ringkas:</p>
        <Display>
          <Cases
            lhs={<C>{n}</C>}
            rows={[
              ['0', <>jika {n} = 0</>],
              [<>{n} − 1</>, <>jika {n} ≥ 1</>],
            ]}
          />
        </Display>
      </div>
    ),
  },
  {
    title: (
      <>
        Kelas kompleksitas (<i>order of growth</i>)
      </>
    ),
    body: (
      <Display>
        <C>{n}</C> = {n} − 1 ∈ O({n}), juga Θ({n})
      </Display>
    ),
  },
];

const RECURSIVE_STEPS: Step[] = [
  INPUT_SIZE,
  {
    title: 'Operasi dasar',
    body: (
      <p>
        Operasi perkalian pada baris <code className="font-mono text-[0.92em]">n × faktorialRekursif(n − 1)</code>.
      </p>
    ),
  },
  CASE_ANALYSIS,
  {
    title: 'Relasi rekurensi dan kondisi awal',
    body: (
      <div className="space-y-2">
        <Display>
          <Cases
            lhs={<C>{n}</C>}
            rows={[
              ['0', <>jika {n} ≤ 1</>],
              [
                <>
                  <C>{n} − 1</C> + 1
                </>,
                <>jika {n} &gt; 1</>,
              ],
            ]}
          />
        </Display>
        <p>
          Kondisi basis:{' '}
          <M>
            <C>0</C> = 0
          </M>{' '}
          dan{' '}
          <M>
            <C>1</C> = 0
          </M>
          .
        </p>
      </div>
    ),
  },
  {
    title: (
      <>
        Penyelesaian dengan metode substitusi (variabel <V>i</V>)
      </>
    ),
    body: (
      <div className="space-y-2">
        <Aligned
          lines={[
            { lhs: <C>{n}</C>, rhs: <><C>{n} − 1</C> + 1</> },
            { rhs: <>(<C>{n} − 2</C> + 1) + 1 = <C>{n} − 2</C> + 2</> },
            { rhs: <>(<C>{n} − 3</C> + 1) + 2 = <C>{n} − 3</C> + 3</> },
            { relation: '⋮' },
            { rhs: <><C>{n} − {i}</C> + {i}</> },
          ]}
        />
        <p>
          Agar mencapai kondisi basis <M>{n} = 1</M>, maka{' '}
          <M>
            {n} − {i} = 1 ⇒ {i} = {n} − 1
          </M>
          :
        </p>
        <Aligned
          lines={[
            { lhs: <C>{n}</C>, rhs: <><C>{n} − ({n} − 1)</C> + ({n} − 1)</> },
            { rhs: <><C>1</C> + ({n} − 1)</> },
            { rhs: <>0 + {n} − 1</> },
            { rhs: <>{n} − 1 ∈ O({n}), juga Θ({n})</> },
          ]}
        />
      </div>
    ),
  },
];

const DERIVATIONS: Record<Algorithm, { summary: string; steps: Step[]; note?: ReactNode }> = {
  iterative: {
    summary: 'Lihat penurunan matematis lengkap (5 langkah iteratif)',
    steps: ITERATIVE_STEPS,
  },
  recursive: {
    summary: 'Lihat penurunan matematis lengkap (5 langkah & metode substitusi)',
    steps: RECURSIVE_STEPS,
    note: (
      <>
        Catatan: Jika kondisi basis memakai <M>{n} = 0</M> (seperti contoh klasik <i>fac</i>(<i>n</i>)), maka{' '}
        <M>
          <C>{n}</C> = {n}
        </M>
        ; penggunaan basis <M>{n} ≤ 1</M> menghemat satu perkalian <M>1 × 1</M> namun tetap berada di kelas
        kompleksitas yang sama, yaitu <M>O({n})</M>.
      </>
    ),
  },
};

/** Penurunan C(n) lengkap untuk presentasi; tertutup secara bawaan agar tidak membebani pembaca awam. */
export function Derivation({ algorithm }: { algorithm: Algorithm }) {
  const { summary, steps, note } = DERIVATIONS[algorithm];
  return (
    <details className="group mt-5 rounded-md border border-line">
      <summary className="flex list-none items-start gap-2 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          size={18}
          strokeWidth={2.4}
          className="mt-1 shrink-0 transition-transform group-open:rotate-90"
        />
        <span className="font-semibold underline decoration-line-strong underline-offset-4">{summary}</span>
      </summary>
      <div className="border-t border-line px-3 pt-4 pb-5 sm:px-4">
        <ol className="space-y-4">
          {steps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span
                aria-hidden
                className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-telu text-sm font-bold text-white"
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold">
                  <span className="sr-only">Langkah {index + 1}: </span>
                  {step.title}
                </h4>
                <div className="mt-1">{step.body}</div>
              </div>
            </li>
          ))}
        </ol>
        {note && <p className="mt-5 border-t border-line pt-3 text-sm text-muted">{note}</p>}
      </div>
    </details>
  );
}
