import { TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { AlgorithmTag } from './AlgorithmTag';
import { M, V } from './ui';

interface Term {
  term: ReactNode;
  meaning: ReactNode;
}

const TERMS: Term[] = [
  {
    term: (
      <>
        Faktorial (<M><i>n</i>!</M>)
      </>
    ),
    meaning: (
      <>
        Hasil perkalian semua bilangan dari 1 sampai <V>n</V>, misalnya <M>4! = 4 × 3 × 2 × 1 = 24</M>. Di web ini,{' '}
        <V>n</V>! adalah banyaknya cara mengurutkan <V>n</V> kelompok yang maju presentasi.
      </>
    ),
  },
  {
    term: <AlgorithmTag algorithm="iterative" label="Algoritma Iteratif" />,
    meaning: (
      <>
        Menghitung dengan perulangan: mulai dari 1, dikali 2, dikali 3, dan seterusnya sampai <V>n</V>. Cukup satu
        tempat untuk menyimpan hasil sementara.
      </>
    ),
  },
  {
    term: <AlgorithmTag algorithm="recursive" label="Algoritma Rekursif" />,
    meaning: (
      <>
        Menghitung dengan fungsi yang memanggil dirinya sendiri: <V>n</V>! dihitung sebagai{' '}
        <M>
          <i>n</i> × (<i>n</i> − 1)!
        </M>
        , terus sampai 1!. Setiap panggilan yang belum selesai disimpan dulu di memori.
      </>
    ),
  },
  {
    term: 'Running Time (µs dan ms)',
    meaning: (
      <>
        Lama waktu komputer menjalankan algoritma. 1 milidetik (ms) = 1.000 mikrodetik (µs), dan semakin kecil
        angkanya, semakin cepat.
      </>
    ),
  },
  {
    term: (
      <>
        Operasi Dasar <M><i>C</i>(<i>n</i>)</M>
      </>
    ),
    meaning: (
      <>
        Banyaknya langkah utama yang dikerjakan algoritma, di sini banyaknya perkalian. Untuk menghitung <V>n</V>!,
        Iteratif dan Rekursif sama-sama melakukan <M><i>n</i> − 1</M> perkalian (untuk <M><i>n</i> ≥ 1</M>, dan 0
        perkalian untuk <M><i>n</i> = 0</M>).
      </>
    ),
  },
  {
    term: (
      <>
        Kompleksitas <M>O(<i>n</i>)</M>
      </>
    ),
    meaning: (
      <>
        Gambaran seberapa cepat pekerjaan bertambah saat <V>n</V> membesar. <M>O(<i>n</i>)</M> berarti kerjanya naik
        sebanding: kelompok dua kali lebih banyak, perkaliannya juga sekitar dua kali lebih banyak.
      </>
    ),
  },
  {
    term: (
      <span className="inline-flex items-center gap-2">
        <TriangleAlert aria-hidden size={18} strokeWidth={2.4} className="text-danger" />
        Stack Overflow
      </span>
    ),
    meaning: (
      <>
        Kegagalan karena tumpukan panggilan fungsi (call stack) sudah penuh. Ini terjadi pada Rekursif saat <V>n</V>{' '}
        terlalu besar, sehingga perhitungan berhenti sebelum selesai.
      </>
    ),
  },
];

export function GlossaryDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby="glossary-title"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100vw-2rem))] rounded-lg bg-sheet p-0 text-ink backdrop:bg-ink/55"
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="glossary-title" className="text-xl font-bold">
              Kamus Istilah
            </h2>
            <p className="mt-1 text-muted">Istilah yang sering muncul di web ini, dijelaskan dengan bahasa sehari-hari.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-m-2 rounded p-2 hover:bg-plane">
            <X aria-hidden size={22} />
          </button>
        </div>
        <dl className="mt-5 divide-y divide-line border-y border-line">
          {TERMS.map(({ term, meaning }, index) => (
            <div key={index} className="py-3.5 sm:grid sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-bold">{term}</dt>
              <dd className="mt-1 sm:mt-0">{meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
