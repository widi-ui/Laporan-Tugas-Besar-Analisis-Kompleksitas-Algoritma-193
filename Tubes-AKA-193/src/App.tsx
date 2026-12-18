import { BookOpen } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnalysisView } from './components/AnalysisView';
import { BatchView } from './components/BatchView';
import { GlossaryDialog } from './components/GlossaryDialog';
import { HomeView } from './components/HomeView';
import { SingleRunView } from './components/SingleRunView';
import { DEFAULT_TEST_SETTINGS } from './components/TestSettings';
import { Button } from './components/ui';
import { useBenchmarkWorker } from './hooks/useBenchmarkWorker';
import { useDataset } from './hooks/useDataset';
import { BATCH_PRESETS, formatInputList } from './lib/inputs';

/** Label tab mengikuti urutan alur pemakaian; id tetap sama agar tautan hash lama masih berlaku. */
const TABS = [
  { id: 'beranda', label: '1. Pengenalan & Data' },
  { id: 'uji-tunggal', label: '2. Coba 1 Angka' },
  { id: 'benchmark', label: '3. Adu Kecepatan & Grafik' },
  { id: 'analisis', label: '4. Kesimpulan & Kode' },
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

export default function App() {
  const [tab, selectTab] = useHashTab();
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
    <>
      {/* Di layar kecil header tidak menempel, supaya tidak menutupi sebagian besar layar. */}
      <header className="z-10 border-b border-line bg-sheet sm:sticky sm:top-0">
        <div className="mx-auto max-w-[80rem] px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 pt-3">
            <p className="leading-tight">
              <b>
                <span className="sm:hidden">Tubes AKA</span>
                <span className="hidden sm:inline">Tugas Besar Analisis Kompleksitas Algoritma</span>
              </b>
              <span className="block text-sm text-muted">Topik 193, faktorial iteratif dan rekursif</span>
            </p>
            <Button ref={glossaryButtonRef} className="shrink-0 px-3 sm:px-4" onClick={() => setGlossaryOpen(true)}>
              <BookOpen aria-hidden size={18} />
              Kamus Istilah
            </Button>
          </div>
          <TabBar active={tab} onSelect={selectTab} />
        </div>
      </header>
      {glossaryOpen && <GlossaryDialog onClose={closeGlossary} />}

      <main
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mx-auto max-w-[80rem] px-4 py-6 sm:px-6"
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
    </>
  );
}

function TabBar({ active, onSelect }: { active: TabId; onSelect: (tab: TabId) => void }) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.id === active);
    const next = TABS[(index + step + TABS.length) % TABS.length]!;
    onSelect(next.id);
    listRef.current?.querySelector<HTMLElement>(`#tab-${next.id}`)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Bagian aplikasi"
      onKeyDown={handleKeyDown}
      className="mt-1 grid grid-cols-2 lg:-ml-4 lg:flex"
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
          className="border-b-4 border-transparent px-1 pt-3 pb-2 text-left leading-snug text-muted hover:text-ink focus-visible:-outline-offset-4 aria-selected:border-ink aria-selected:font-bold aria-selected:text-ink lg:shrink-0 lg:px-4 lg:pt-4 lg:pb-3 lg:whitespace-nowrap"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
