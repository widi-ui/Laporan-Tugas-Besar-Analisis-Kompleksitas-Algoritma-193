import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnalysisView } from './components/AnalysisView';
import { BatchView } from './components/BatchView';
import { HomeView } from './components/HomeView';
import { SingleRunView } from './components/SingleRunView';
import { DEFAULT_TEST_SETTINGS } from './components/TestSettings';
import { useBenchmarkWorker } from './hooks/useBenchmarkWorker';
import { useDataset } from './hooks/useDataset';
import { BATCH_PRESETS, formatInputList } from './lib/inputs';

const TABS = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'uji-tunggal', label: 'Uji tunggal' },
  { id: 'benchmark', label: 'Benchmark' },
  { id: 'analisis', label: 'Analisis dan pseudocode' },
] as const;

type TabId = (typeof TABS)[number]['id'];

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

  const applyDatasetN = (n: number) => {
    setSingleText(String(n));
    selectTab('uji-tunggal');
  };

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-sheet">
        <div className="mx-auto flex max-w-[80rem] flex-wrap items-center justify-between gap-x-8 px-4 sm:px-6">
          <p className="py-3 leading-tight">
            <b>Tugas Besar Analisis Kompleksitas Algoritma</b>
            <span className="block text-sm text-muted">Topik 193, faktorial iteratif dan rekursif</span>
          </p>
          <TabBar active={tab} onSelect={selectTab} />
        </div>
      </header>

      <main
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mx-auto max-w-[80rem] px-4 py-6 sm:px-6"
      >
        {tab === 'beranda' && <HomeView dataset={dataset} onUseN={applyDatasetN} />}
        {tab === 'uji-tunggal' && (
          <SingleRunView
            worker={worker}
            nText={singleText}
            onNTextChange={setSingleText}
            settings={settings}
            onSettingsChange={setSettings}
            datasetN={dataset.groupCount}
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
      className="-mx-4 flex max-w-[100vw] overflow-x-auto px-4 sm:mx-0 sm:px-0"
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
          className="shrink-0 border-b-4 border-transparent px-3 pt-4 pb-3 whitespace-nowrap text-muted hover:text-ink focus-visible:-outline-offset-4 aria-selected:border-ink aria-selected:font-bold aria-selected:text-ink sm:px-4"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
