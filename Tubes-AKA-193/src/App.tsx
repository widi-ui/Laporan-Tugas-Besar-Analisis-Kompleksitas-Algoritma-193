import { ArrowUp, BookOpen } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnalysisView } from './components/AnalysisView';
import { BatchView } from './components/BatchView';
import { GlossaryDialog } from './components/GlossaryDialog';
import { HomeView } from './components/HomeView';
import { TelULogo } from './components/TelULogo';
import { SingleRunView } from './components/SingleRunView';
import { DEFAULT_TEST_SETTINGS } from './components/TestSettings';
import { Button } from './components/ui';
import { useBenchmarkWorker } from './hooks/useBenchmarkWorker';
import { useDataset } from './hooks/useDataset';
import { BATCH_PRESETS, formatInputList } from './lib/inputs';
import { SITE_INFO } from './lib/siteInfo';

/**
 * Label tab mengikuti urutan alur pemakaian; id tetap sama agar tautan hash lama masih berlaku.
 * `shortLabel` dipakai di bawah lg supaya keempat tab muat sebaris tanpa digeser.
 */
const TABS = [
  { id: 'beranda', label: '1. Pengenalan & Data', shortLabel: '1. Data' },
  { id: 'uji-tunggal', label: '2. Coba 1 Angka', shortLabel: '2. Uji' },
  { id: 'benchmark', label: '3. Adu Kecepatan & Grafik', shortLabel: '3. Grafik' },
  { id: 'analisis', label: '4. Kesimpulan & Kode', shortLabel: '4. Kode' },
] as const;

export type TabId = (typeof TABS)[number]['id'];

function tabFromHash(): TabId {
  const hash = window.location.hash.slice(1);
  return TABS.find((tab) => tab.id === hash)?.id ?? 'beranda';
}

/** Tab aktif disimpan di hash URL agar tetap sama setelah halaman dimuat ulang. */
function useHashTab(): [TabId, (tab: TabId) => void] {
  const [tab, setTab] = useState<TabId>(tabFromHash);
  useEffect(() => {
    const sync = () => setTab(tabFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const select = (next: TabId) => {
    window.location.hash = next;
    setTab(next);
    window.scrollTo({ top: 0 });
  };
  return [tab, select];
}

/**
 * Tinggi header (yang berbeda di HP, tablet, dan desktop) disimpan di variabel CSS --header-h,
 * supaya hero beranda bisa pas mengisi sisa layar awal tanpa celah abu di bawahnya.
 */
function useHeaderHeightVar() {
  const headerRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--header-h', `${header.getBoundingClientRect().height}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header, { box: 'border-box' });
    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-h');
    };
  }, []);
  return headerRef;
}

export default function App() {
  const [tab, selectTab] = useHashTab();
  const headerRef = useHeaderHeightVar();
  const dataset = useDataset();
  const worker = useBenchmarkWorker();
  const [settings, setSettings] = useState(DEFAULT_TEST_SETTINGS);
  const [singleText, setSingleText] = useState('20');
  const [batchText, setBatchText] = useState(formatInputList(BATCH_PRESETS[0]!.inputs));
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const glossaryButtonRef = useRef<HTMLButtonElement>(null);

  const closeGlossary = () => {
    setGlossaryOpen(false);
    glossaryButtonRef.current?.focus();
  };

  const applyDatasetN = (n: number) => {
    setSingleText(String(n));
    selectTab('uji-tunggal');
  };

  return (
    // overflow-x-clip mencegah halaman tergeser ke samping di HP tanpa mematikan header sticky.
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      {/*
        Garis marun tipis di sisi atas membawa identitas Telkom University tanpa baris teks tambahan.
        Di layar kecil navbar tidak menempel, supaya tidak menutupi sebagian besar layar.
      */}
      <header ref={headerRef} className="z-20 border-t-4 border-b border-t-telu border-b-line bg-sheet shadow-xs sm:sticky sm:top-0">
        <div className="mx-auto flex max-w-[80rem] flex-wrap items-center gap-x-4 px-4 sm:px-6 xl:flex-nowrap xl:items-stretch xl:gap-x-6">
          <button
            type="button"
            onClick={() => selectTab('beranda')}
            aria-label={`${SITE_INFO.university}, kembali ke 1. Pengenalan & Data`}
            className="order-1 -ml-1 shrink-0 self-center rounded-md px-1 py-1.5 sm:py-2.5"
          >
            <TelULogo compact />
          </button>
          {/* Di HP tombol ini dibuat ramping agar seimbang dengan logo; ukuran normal mulai sm. */}
          <Button
            ref={glossaryButtonRef}
            variant="primary"
            size="compact"
            className="order-2 ml-auto shrink-0 self-center xl:order-3"
            onClick={() => setGlossaryOpen(true)}
          >
            <BookOpen aria-hidden size={14} className="shrink-0 sm:size-[18px]" />
            Kamus Istilah
          </Button>
          <TabBar active={tab} onSelect={selectTab} />
        </div>
      </header>
      {glossaryOpen && <GlossaryDialog onClose={closeGlossary} />}

      {/* Beranda mengatur lebarnya sendiri karena hero-nya membentang selebar layar tanpa celah atas. */}
      <main
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className={`w-full flex-1 ${tab === 'beranda' ? '' : 'mx-auto max-w-[80rem] px-4 py-6 sm:px-6'}`}
      >
        {tab === 'beranda' && <HomeView dataset={dataset} onUseN={applyDatasetN} onNavigate={selectTab} />}
        {tab === 'uji-tunggal' && (
          <SingleRunView
            worker={worker}
            nText={singleText}
            onNTextChange={setSingleText}
            settings={settings}
            onSettingsChange={setSettings}
            datasetN={dataset.groupCount}
            onNext={() => selectTab('benchmark')}
          />
        )}
        {tab === 'benchmark' && (
          <BatchView
            worker={worker}
            inputText={batchText}
            onInputTextChange={setBatchText}
            settings={settings}
            onSettingsChange={setSettings}
            datasetN={dataset.groupCount}
            onNext={() => selectTab('analisis')}
          />
        )}
        {tab === 'analisis' && <AnalysisView batch={worker.batch} onOpenBenchmark={() => selectTab('benchmark')} />}
      </main>

      <SiteFooter />
      <BackToTop />
    </div>
  );
}

function SiteFooter() {
  const { dataset } = SITE_INFO;
  return (
    <footer className="on-dark mt-12 border-t-4 border-telu bg-[#1f1214] text-white">
      {/* Satu kolom bertumpuk di HP, tiga kolom mulai md. */}
      <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-x-10 gap-y-9 px-4 py-10 sm:px-6 sm:py-12 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,4fr)]">
        <div>
          <TelULogo variant="dark" />
          <p className="mt-4 max-w-[40ch] text-white/80">
            {SITE_INFO.faculty}, {SITE_INFO.university}
          </p>
          <p className="mt-1 text-sm text-white/70">
            {SITE_INFO.course}, {SITE_INFO.semester}
          </p>
        </div>
        <div>
          <h2 className="font-bold">Anggota kelompok</h2>
          <ul className="mt-2 space-y-1 text-white/80">
            {SITE_INFO.members.map((member) => (
              <li key={member}>{member}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-bold">Sumber data</h2>
          <p className="mt-2 text-white/80">
            <a
              href={dataset.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              <i>{dataset.name}</i>
            </a>{' '}
            dari {dataset.source}, dipakai untuk menentukan jumlah kelompok presentasi.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[80rem] px-4 py-4 text-sm text-white/70 sm:px-6">
          Tugas Besar {SITE_INFO.course}. {SITE_INFO.topic}.
        </p>
      </div>
    </footer>
  );
}

const BACK_TO_TOP_OFFSET = 300;

/** Tombol bulat di kanan bawah yang muncul setelah halaman digulir lebih dari 300 px. */
function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > BACK_TO_TOP_OFFSET);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      aria-label="Kembali ke atas"
      onClick={() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }}
      className="fixed right-4 bottom-4 z-30 inline-flex size-12 items-center justify-center rounded-full border border-line bg-sheet text-telu shadow-lg hover:bg-telu-soft sm:right-6 sm:bottom-6"
    >
      <ArrowUp aria-hidden size={22} strokeWidth={2.5} />
    </button>
  );
}

/** Tombol panah kiri/kanan berpindah satu tab, Home/End ke tab pertama/terakhir. */
function nextTabIndex(key: string, index: number): number | null {
  if (key === 'ArrowRight') return (index + 1) % TABS.length;
  if (key === 'ArrowLeft') return (index - 1 + TABS.length) % TABS.length;
  if (key === 'Home') return 0;
  if (key === 'End') return TABS.length - 1;
  return null;
}

/**
 * Di bawah lg, keempat tab tampil sekaligus sebagai grid 4 kolom sama lebar dengan label pendek, jadi tidak ada
 * tab yang terpotong atau perlu digeser. Mulai lg tampil label penuh; mulai xl tab duduk sebaris dengan logo.
 */
function TabBar({ active, onSelect }: { active: TabId; onSelect: (tab: TabId) => void }) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent) => {
    const index = TABS.findIndex((tab) => tab.id === active);
    const nextIndex = nextTabIndex(event.key, index);
    if (nextIndex === null) return;
    event.preventDefault();
    const next = TABS[nextIndex]!;
    onSelect(next.id);
    listRef.current?.querySelector<HTMLElement>(`#tab-${next.id}`)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Bagian aplikasi"
      onKeyDown={handleKeyDown}
      className="order-3 grid w-full grid-cols-4 lg:flex lg:gap-1 xl:order-2 xl:w-auto xl:flex-1 xl:justify-center"
    >
      {TABS.map((tab) => (
        <button
          key={tab.id}
          id={`tab-${tab.id}`}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          aria-controls={`panel-${tab.id}`}
          tabIndex={tab.id === active ? 0 : -1}
          onClick={() => onSelect(tab.id)}
          className="flex min-w-0 items-center justify-center border-b-4 border-transparent px-1 py-2.5 text-center text-xs whitespace-nowrap text-muted transition-colors hover:text-telu focus-visible:-outline-offset-4 aria-selected:border-telu aria-selected:font-bold aria-selected:text-telu sm:text-sm lg:shrink-0 lg:px-3 lg:pt-2.5 lg:pb-2 lg:text-base xl:pt-1 xl:pb-0"
        >
          <span className="lg:hidden">{tab.shortLabel}</span>
          <span className="hidden lg:inline">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
