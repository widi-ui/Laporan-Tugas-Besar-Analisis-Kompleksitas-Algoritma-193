import { ArrowDown, Timer } from 'lucide-react';
import type { TabId } from '../App';
import type { DatasetState } from '../hooks/useDataset';
import { AlgorithmTag } from './AlgorithmTag';
import { ComplexitySummary } from './ComplexitySummary';
import { DatasetPanel } from './DatasetPanel';
import { PermutationDemo } from './PermutationDemo';
import { Button, M, NextStep, V } from './ui';

const DATASET_SECTION_ID = 'data-siswa';

function scrollToDataset() {
  const section = document.getElementById(DATASET_SECTION_ID);
  if (!section) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  // Fokus ikut pindah supaya pengguna keyboard dan pembaca layar langsung berada di panel dataset.
  section.focus({ preventScroll: true });
}

export function HomeView({
  dataset,
  onUseN,
  onNavigate,
}: {
  dataset: DatasetState;
  onUseN: (n: number) => void;
  onNavigate: (tab: TabId) => void;
}) {
  const steps: { label: string; action: () => void }[] = [
    { label: 'Ambil jumlah kelompok dari data siswa', action: scrollToDataset },
    { label: 'Coba hitung satu angka', action: () => onNavigate('uji-tunggal') },
    { label: 'Adu kecepatan banyak angka & lihat grafik', action: () => onNavigate('benchmark') },
    { label: 'Baca kesimpulan', action: () => onNavigate('analisis') },
  ];

  return (
    <div className="space-y-5">
      <section
        aria-labelledby="about-title"
        className="rounded-lg border-2 border-ink bg-sheet p-5 sm:p-7 sm:pb-8"
      >
        <h1 id="about-title" className="text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
          Tentang Web Ini <span className="font-normal text-muted">(Baca 30 Detik)</span>
        </h1>

        <div className="mt-6 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div className="max-w-[64ch] space-y-5 text-lg">
            <div>
              <h2 className="font-bold">Masalahnya</h2>
              <p className="mt-1">
                Jika ada <V>n</V> kelompok di kelas yang harus maju presentasi bergiliran, ada berapa banyak
                kemungkinan urutannya? Jawabannya adalah <V>n</V>! (faktorial), yang dalam rumus permutasi ditulis{' '}
                <M>
                  <i>P</i>(<i>n</i>, <i>n</i>) = <i>n</i>!
                </M>
                .
              </p>
            </div>
            <div>
              <h2 className="font-bold">Yang Diuji</h2>
              <p className="mt-1">
                Web ini membandingkan dua cara komputer menghitung <V>n</V>!, yaitu{' '}
                <b>
                  <AlgorithmTag algorithm="iterative" />
                </b>{' '}
                dan{' '}
                <b>
                  <AlgorithmTag algorithm="recursive" />
                </b>
                , untuk melihat mana yang lebih cepat dan aman saat jumlah kelompok makin banyak.
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold">Alur 4 Langkah</h2>
            <ol className="mt-2 space-y-1">
              {steps.map((step, index) => (
                <li key={step.label}>
                  <button
                    type="button"
                    onClick={step.action}
                    className="group flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-plane"
                  >
                    <span
                      aria-hidden
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white"
                    >
                      {index + 1}
                    </span>
                    <span className="sr-only">Langkah {index + 1}: </span>
                    <span className="underline decoration-line-strong underline-offset-4 group-hover:decoration-ink">
                      {step.label}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <Button variant="primary" onClick={scrollToDataset}>
            <ArrowDown aria-hidden size={18} />
            Mulai dari Data Siswa
          </Button>
          <Button onClick={() => onNavigate('benchmark')}>
            <Timer aria-hidden size={18} />
            Langsung Adu Kecepatan
          </Button>
        </div>
      </section>

      <PermutationDemo />
      <ComplexitySummary />
      <div id={DATASET_SECTION_ID} tabIndex={-1} className="scroll-mt-4 focus:outline-none sm:scroll-mt-48 lg:scroll-mt-32">
        <DatasetPanel state={dataset} onUseN={onUseN} />
      </div>
      <NextStep label="Lanjut ke Langkah 2: Coba 1 Angka" onClick={() => onNavigate('uji-tunggal')} />
    </div>
  );
}
