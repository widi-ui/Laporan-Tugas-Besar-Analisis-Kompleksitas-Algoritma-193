import type { ReactNode } from 'react';
import type { Algorithm } from '../lib/types';
import { AlgorithmTag } from './AlgorithmTag';
import { Derivation } from './Derivation';
import { M, Panel } from './ui';

interface CodeLine {
  text: string;
  highlight?: boolean;
}

const line = (text: string): CodeLine => ({ text });
const key = (text: string): CodeLine => ({ text, highlight: true });

const CONTENT: Record<Algorithm, { code: CodeLine[]; explanation: ReactNode[] }> = {
  iterative: {
    code: [
      line('function faktorialIteratif(n : integer) → integer'),
      line('kamus'),
      line('    i, hasil : integer'),
      line('algoritma'),
      line('    hasil ← 1'),
      line('    for i ← 2 to n do'),
      key('        hasil ← hasil × i'),
      line('    endfor'),
      line('    return hasil'),
      line('endfunction'),
    ],
    explanation: [
      <>
        Baris yang ditandai adalah operasi dasar. Perulangan berjalan dari 2 sampai <i>n</i>, sehingga{' '}
        <M>
          <i>C</i>(<i>n</i>) = Σ<sub><i>i</i>=2..<i>n</i></sub> 1 = <i>n</i> − 1 ∈ O(<i>n</i>)
        </M>
        .
      </>,
      <>
        Hanya ada variabel <i>i</i> dan <i>hasil</i> berapa pun nilai <i>n</i>, jadi ruang tambahannya <M>O(1)</M>.
      </>,
      <>
        Untuk <i>n</i> = 0 atau 1 perulangan tidak berjalan sama sekali, dan hasilnya langsung 1.
      </>,
    ],
  },
  recursive: {
    code: [
      line('function faktorialRekursif(n : integer) → integer'),
      line('kamus'),
      line('    { tidak ada variabel lokal }'),
      line('algoritma'),
      line('    if n ≤ 1 then'),
      line('        return 1'),
      line('    else'),
      key('        return n × faktorialRekursif(n − 1)'),
      line('    endif'),
      line('endfunction'),
    ],
    explanation: [
      <>
        Relasi rekurensnya{' '}
        <M>
          <i>C</i>(<i>n</i>) = <i>C</i>(<i>n</i> − 1) + 1
        </M>{' '}
        dengan <M><i>C</i>(1) = 0</M>. Dengan substitusi mundur diperoleh{' '}
        <M>
          <i>C</i>(<i>n</i>) = <i>n</i> − 1 ∈ O(<i>n</i>)
        </M>
        .
      </>,
      <>
        Perkalian baru dapat dikerjakan setelah pemanggilan di dalamnya kembali, jadi <i>n</i> frame menumpuk di call
        stack dan ruangnya <M>O(<i>n</i>)</M>.
      </>,
      <>
        Bila kapasitas call stack terlampaui, program berhenti dengan <i>stack overflow</i> sebelum satu perkalian pun
        selesai.
      </>,
    ],
  },
};

export function Pseudocode() {
  return (
    <Panel
      title="Pseudocode dan kompleksitas"
      description="Pseudocode adalah langkah kerja algoritma dalam bentuk tulisan semi-kode agar mudah dibaca manusia sebelum ditulis ke bahasa pemrograman."
    >
      <div className="grid gap-8 lg:grid-cols-2">
        {(Object.keys(CONTENT) as Algorithm[]).map((algorithm) => {
          const { code, explanation } = CONTENT[algorithm];
          const accent = algorithm === 'iterative' ? 'border-iter bg-iter-soft' : 'border-rec bg-rec-soft';
          return (
            <article key={algorithm} className="min-w-0">
              <h3 className="text-lg font-bold">
                <AlgorithmTag algorithm={algorithm} />
              </h3>
              {/* Baris kode panjang digeser di dalam kotak ini saja, tidak melebarkan halaman di HP. */}
              <pre className="mt-3 overflow-x-auto overscroll-x-contain rounded-md border border-line bg-plane py-3 font-mono text-[0.82rem] leading-7 sm:text-[0.92rem]">
                <code className="block w-max min-w-full">
                  {code.map(({ text, highlight }, index) => (
                    <span
                      key={index}
                      className={`block border-l-4 px-3 sm:px-4 ${highlight ? `font-semibold ${accent}` : 'border-transparent'}`}
                    >
                      {text}
                    </span>
                  ))}
                </code>
              </pre>
              <ul className="mt-4 list-disc space-y-2 pl-5">
                {explanation.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
              <Derivation algorithm={algorithm} />
            </article>
          );
        })}
      </div>
    </Panel>
  );
}
