import { Route, Scale, Users, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { TabId } from '../App';
import type { DatasetState } from '../hooks/useDataset';
import { formatInt } from '../lib/format';
import { BATCH_PRESETS } from '../lib/inputs';
import { SITE_IMAGES, SITE_INFO } from '../lib/siteInfo';
import { AlgorithmTag } from './AlgorithmTag';
import { ComplexitySummary } from './ComplexitySummary';
import { DatasetPanel } from './DatasetPanel';
import { PermutationDemo } from './PermutationDemo';
import { RevealOnScroll } from './RevealOnScroll';
import { M, NextStep, V } from './ui';
import { useOptionalImage } from './useOptionalImage';

const DATASET_SECTION_ID = 'data-siswa';

function scrollToDataset() {
  const section = document.getElementById(DATASET_SECTION_ID);
  if (!section) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  // Fokus ikut pindah supaya pengguna keyboard dan pembaca layar langsung berada di panel dataset.
  section.focus({ preventScroll: true });
}

/** Tombol teks polos bergaya situs kampus: tipografi tegas, padding lega, penuh lebar di HP. */
const HERO_BUTTON =
  'inline-flex min-h-12 w-full items-center justify-center rounded-md px-5 py-3 text-center text-base font-bold tracking-[0.01em] transition-colors duration-200 sm:w-auto sm:px-7';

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
    <>
      {/* Hero membentang selebar layar; seksi lain tetap di wadah 80rem yang sejajar dengan header. */}
      <Hero onStart={scrollToDataset} onBenchmark={() => onNavigate('benchmark')} />
      <div className="mx-auto max-w-[80rem] space-y-6 px-4 py-6 sm:px-6">
        <RevealOnScroll>
          <AboutSection steps={steps} />
        </RevealOnScroll>
        <RevealOnScroll>
          <FactStrip dataset={dataset} />
        </RevealOnScroll>
        <RevealOnScroll>
          <PermutationDemo />
        </RevealOnScroll>
        <RevealOnScroll>
          <ComplexitySummary />
        </RevealOnScroll>
        {/* Animasi ada di dalam target gulir, supaya geseran translate-y tidak menggeser posisi akhir scrollIntoView. */}
        <div
          id={DATASET_SECTION_ID}
          tabIndex={-1}
          className="scroll-mt-4 focus:outline-none sm:scroll-mt-36 xl:scroll-mt-28"
        >
          <RevealOnScroll>
            <DatasetPanel state={dataset} onUseN={onUseN} />
          </RevealOnScroll>
        </div>
        <NextStep label="Lanjut ke Langkah 2: Coba 1 Angka" onClick={() => onNavigate('uji-tunggal')} />
      </div>
    </>
  );
}

function Hero({ onStart, onBenchmark }: { onStart: () => void; onBenchmark: () => void }) {
  const photo = useOptionalImage(SITE_IMAGES.campus);

  return (
    // Hero selebar layar, menempel di bawah navbar, dan tingginya pas mengisi layar awal: --header-h adalah tinggi
    // header yang diukur App.tsx (4.75rem hanya cadangan sebelum terukur), jadi tidak ada sisa area abu di bawahnya.
    <section
      aria-labelledby="hero-title"
      className="on-dark relative isolate flex min-h-[calc(100svh-var(--header-h,4.75rem))] items-center overflow-hidden border-b-4 border-telu bg-linear-to-br from-[#6e0d12] via-[#9b141a] to-[#4a080c] text-white"
    >
      {photo === 'ok' ? (
        <>
          <img src={SITE_IMAGES.campus} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-[#5a0a0e]/90 to-[#16202c]/75" />
        </>
      ) : (
        <HeroPattern />
      )}

      {/* Isi hero tetap sejajar dengan logo header dan seksi di bawahnya. */}
      <div className="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
        <div className="max-w-[54rem] py-12 sm:py-16 lg:py-20">
          <h1
            id="hero-title"
            className="text-3xl leading-[1.15] font-bold tracking-tight sm:text-4xl sm:leading-[1.1] lg:text-5xl lg:leading-[1.08]"
          >
            Analisis Efisiensi Urutan Presentasi Kelompok (<i className="font-math font-semibold">n</i>!)
          </h1>
          <p className="mt-5 max-w-[62ch] text-base text-white/90 sm:text-lg">
            Web ini merupakan Tugas Besar Mata Kuliah Analisis Kompleksitas Algoritma yang menghitung banyaknya kemungkinan urutan presentasi <V>n</V> kelompok, yaitu <V>n</V>!, dengan dua
            cara: <b className="text-white">Faktorial Iteratif</b> dan <b className="text-white">Faktorial Rekursif</b>.
            Keduanya diadu kecepatannya memakai data nyata <i>{SITE_INFO.dataset.name}</i>.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={onStart}
              className={`${HERO_BUTTON} bg-white text-telu shadow-sm hover:bg-telu-soft`}
            >
              Mulai dari Data Siswa
            </button>
            <button
              type="button"
              onClick={onBenchmark}
              className={`${HERO_BUTTON} border-2 border-white/80 text-white hover:border-white hover:bg-white/10`}
            >
              Langsung Adu Kecepatan
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Motif segitiga halus di sisi kanan hero, dipakai bila foto kampus belum tersedia. */
function HeroPattern() {
  return (
    <svg
      aria-hidden
      className="absolute inset-0 -z-10 size-full"
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <pattern id="hero-triangles" width="64" height="56" patternUnits="userSpaceOnUse">
          <path d="M0 56 L32 0 L64 56 M0 0 H64" fill="none" stroke="#ffffff" strokeOpacity="0.1" />
        </pattern>
        <linearGradient id="hero-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.3" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="1" />
        </linearGradient>
        <mask id="hero-mask">
          <rect width="1200" height="520" fill="url(#hero-fade)" />
        </mask>
      </defs>
      <rect width="1200" height="520" fill="url(#hero-triangles)" mask="url(#hero-mask)" />
      <polygon points="1200,0 840,0 1200,360" fill="#ffffff" fillOpacity="0.06" />
      <polygon points="760,520 950,190 1140,520" fill="#ffffff" fillOpacity="0.05" />
      <polygon points="1200,520 990,520 1200,250" fill="#000000" fillOpacity="0.2" />
    </svg>
  );
}

/** Garis huruf U bertumpuk yang samar, hiasan di kiri dan kanan seksi sorotan. */
function UPattern({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 280"
      className={`pointer-events-none absolute top-1/2 hidden h-[92%] w-auto -translate-y-1/2 text-telu opacity-[0.06] lg:block ${
        side === 'left' ? '-left-36' : '-right-36 -scale-x-100'
      }`}
    >
      {[0, 1, 2, 3, 4].map((k) => {
        const radius = 84 - k * 16;
        return (
          <path
            key={k}
            d={`M${16 + k * 16} 0 V170 a${radius} ${radius} 0 0 0 ${radius * 2} 0 V0`}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
          />
        );
      })}
    </svg>
  );
}

function AboutSection({ steps }: { steps: { label: string; action: () => void }[] }) {
  return (
    <section
      aria-labelledby="about-title"
      className="relative overflow-hidden rounded-lg border border-line bg-sheet px-5 py-9 shadow-xs sm:px-10 sm:py-12"
    >
      <UPattern side="left" />
      <UPattern side="right" />
      <div className="relative mx-auto max-w-[68rem]">
        <div className="text-center">
          <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-telu" />
          <h2 id="about-title" className="text-2xl font-bold tracking-tight sm:text-[2rem]">
            Tentang Web Ini
          </h2>
        </div>

        <div className="mt-9 grid gap-x-10 gap-y-10 md:grid-cols-3">
          <ShieldCard icon={Users} title="Masalah Presentasi (n!)">
            <p>
              Jika <V>n</V> kelompok maju presentasi bergiliran, banyaknya kemungkinan urutannya dihitung dengan
              permutasi{' '}
              <M>
                <i>P</i>(<i>n</i>, <i>n</i>) = <i>n</i>!
              </M>
              . Contohnya, 5 kelompok saja sudah punya <M>5! = 120</M> urutan berbeda.
            </p>
          </ShieldCard>
          <ShieldCard icon={Scale} title="Iteratif vs Rekursif">
            <p>
              Komputer bisa menghitung <V>n</V>! dengan perulangan (
              <b>
                <AlgorithmTag algorithm="iterative" />
              </b>
              ) atau dengan fungsi yang memanggil dirinya sendiri (
              <b>
                <AlgorithmTag algorithm="recursive" />
              </b>
              ). Hasil angkanya 100% sama, tetapi kecepatan dan pemakaian memorinya berbeda.
            </p>
          </ShieldCard>
          <ShieldCard icon={Route} title="Alur 4 Langkah Mudah">
            <ol className="inline-block space-y-1 text-left">
              {steps.map((step, index) => (
                <li key={step.label}>
                  <button
                    type="button"
                    onClick={step.action}
                    className="group flex w-full items-center gap-3 rounded-md px-2 py-1 text-left hover:bg-telu-soft"
                  >
                    <span
                      aria-hidden
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-telu text-sm font-bold text-white"
                    >
                      {index + 1}
                    </span>
                    <span className="sr-only">Langkah {index + 1}: </span>
                    <span className="underline decoration-line-strong underline-offset-4 group-hover:decoration-telu">
                      {step.label}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </ShieldCard>
        </div>
      </div>
    </section>
  );
}

function ShieldCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="text-center">
      {/* Ikon perisai: persegi dengan sisi bawah melengkung penuh. */}
      <span
        aria-hidden
        className="inline-flex size-16 items-center justify-center rounded-t-lg rounded-b-full bg-linear-to-b from-[#b5121b] to-[#8c1016] pb-1 text-white shadow-md"
      >
        <Icon size={28} strokeWidth={2.2} />
      </span>
      <h3 className="mt-4 text-xl font-bold text-telu">{title}</h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}

const MAX_PRESET_N = Math.max(...BATCH_PRESETS.flatMap((preset) => preset.inputs));

function FactStrip({ dataset }: { dataset: DatasetState }) {
  const uploaded = dataset.source.kind === 'uploaded';
  const facts: { value: ReactNode; label: string }[] = [
    {
      value: formatInt(dataset.dataset?.students.length ?? 1000),
      label: uploaded ? 'Siswa di Dataset yang Diunggah' : 'Siswa di Dataset Kaggle',
    },
    { value: '2', label: 'Algoritma (Iteratif & Rekursif)' },
    {
      value: (
        <span className="font-math">
          O(<i>n</i>)
        </span>
      ),
      label: 'Kompleksitas Teoritis',
    },
    { value: formatInt(MAX_PRESET_N), label: 'Skala Uji Maksimal Preset' },
  ];

  return (
    <section
      aria-labelledby="facts-title"
      className="on-dark rounded-lg bg-telu-dark px-5 py-8 text-white shadow-sm sm:px-10"
    >
      <h2 id="facts-title" className="text-center text-lg font-bold">
        Fakta Studi Kasus & Pengujian
      </h2>
      <dl className="mt-6 grid grid-cols-2 gap-y-8 lg:grid-cols-4 lg:divide-x lg:divide-white/20">
        {facts.map(({ value, label }) => (
          <div key={label} className="flex min-w-0 flex-col-reverse items-center px-2 text-center sm:px-3">
            <dt className="mt-1 text-sm text-white/80 sm:text-base">{label}</dt>
            <dd className="text-3xl leading-none font-bold sm:text-4xl lg:text-5xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
