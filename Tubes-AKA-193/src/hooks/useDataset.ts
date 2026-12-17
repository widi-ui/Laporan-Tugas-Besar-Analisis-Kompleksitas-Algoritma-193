import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_FILTER,
  DatasetError,
  countGroups,
  filterStudents,
  parseDataset,
  type Dataset,
  type StudentFilter,
} from '../lib/dataset';

export const BUNDLED_FILE_NAME = 'StudentsPerformance.csv';

export type DatasetSource = { kind: 'bundled' } | { kind: 'uploaded'; fileName: string };

export interface DatasetState {
  dataset: Dataset | null;
  source: DatasetSource;
  loading: boolean;
  error: string | null;
  filter: StudentFilter;
  groupSize: number;
  filtered: ReturnType<typeof filterStudents>;
  groupCount: number;
  setFilter: (filter: StudentFilter) => void;
  setGroupSize: (size: number) => void;
  upload: (file: File) => Promise<void>;
  loadBundled: () => Promise<void>;
}

function describeError(error: unknown, fallback: string): string {
  return error instanceof DatasetError ? error.message : fallback;
}

export function useDataset(): DatasetState {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [source, setSource] = useState<DatasetSource>({ kind: 'bundled' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<StudentFilter>(DEFAULT_FILTER);
  const [groupSize, setGroupSize] = useState(5);
  /** Permintaan terbaru yang berlaku; hasil pemuatan yang lebih lama diabaikan. */
  const latestRequest = useRef(0);

  const load = useCallback(
    async (read: () => Promise<string>, nextSource: DatasetSource, fallbackError: string) => {
      const request = ++latestRequest.current;
      setLoading(true);
      try {
        const parsed = parseDataset(await read());
        if (request !== latestRequest.current) return;
        setDataset(parsed);
        setSource(nextSource);
        setError(null);
      } catch (cause) {
        // Dataset sebelumnya sengaja dipertahankan supaya aplikasi tetap dapat dipakai.
        if (request === latestRequest.current) setError(describeError(cause, fallbackError));
      } finally {
        if (request === latestRequest.current) setLoading(false);
      }
    },
    [],
  );

  const loadBundled = useCallback(
    () =>
      load(
        async () => {
          const response = await fetch(`${import.meta.env.BASE_URL}data/${BUNDLED_FILE_NAME}`);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.text();
        },
        { kind: 'bundled' },
        `Dataset bawaan public/data/${BUNDLED_FILE_NAME} tidak dapat dimuat. Unggah file CSV dari Kaggle sebagai gantinya.`,
      ),
    [load],
  );

  const upload = useCallback(
    (file: File) =>
      load(
        () => file.text(),
        { kind: 'uploaded', fileName: file.name },
        `File ${file.name} tidak dapat dibaca.`,
      ),
    [load],
  );

  useEffect(() => {
    void loadBundled();
  }, [loadBundled]);

  const filtered = useMemo(() => filterStudents(dataset?.students ?? [], filter), [dataset, filter]);

  return {
    dataset,
    source,
    loading,
    error,
    filter,
    groupSize,
    filtered,
    groupCount: countGroups(filtered.length, groupSize),
    setFilter,
    setGroupSize,
    upload,
    loadBundled,
  };
}
