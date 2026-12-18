import { ArrowDownToLine, CircleAlert, Database, FileCheck, RotateCcw } from 'lucide-react';
import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { BUNDLED_FILE_NAME, type DatasetState } from '../hooks/useDataset';
import { groupMembers, type Student, type StudentFilter } from '../lib/dataset';
import { formatDecimal, formatInt } from '../lib/format';
import { MAX_GROUP_SIZE } from '../lib/limits';
import { Button, INPUT_CLASS, M, Panel, V } from './ui';

type FilterKey = keyof StudentFilter;

/** Label ramah awam dengan nama kolom asli dataset di dalam kurung; value tetap sama dengan isi CSV. */
const FILTER_FIELDS: { key: FilterKey; label: string; column: string; options: [string, string][] }[] = [
  {
    key: 'ethnicity',
    label: 'Kelompok Kelas',
    column: 'race/ethnicity',
    options: [['all', 'Semua'], ...['a', 'b', 'c', 'd', 'e'].map((g): [string, string] => [`group ${g}`, `group ${g.toUpperCase()}`])],
  },
  {
    key: 'preparation',
    label: 'Kursus Persiapan',
    column: 'test preparation course',
    options: [['all', 'Semua'], ['completed', 'Selesai (completed)'], ['none', 'Belum (none)']],
  },
  {
    key: 'gender',
    label: 'Jenis Kelamin',
    column: 'gender',
    options: [['all', 'Semua'], ['male', 'Laki-laki (male)'], ['female', 'Perempuan (female)']],
  },
];

const GENDER_LABEL: Record<string, string> = { male: 'laki-laki', female: 'perempuan' };

const GROUPS_PER_PAGE = 6;

export function DatasetPanel({ state, onUseN }: { state: DatasetState; onUseN: (n: number) => void }) {
  const { filter, filtered, groupSize, groupCount } = state;
  const useHintId = useId();

  return (
    <Panel
      title="Jumlah kelompok dari dataset"
      description={
        <>
          Dataset asli 1.000 siswa (<i>Students Performance in Exams</i> dari Kaggle) dipakai untuk mensimulasikan
          jumlah siswa di sebuah kelas, lalu dibagi menjadi beberapa kelompok presentasi (<V>n</V>).
        </>
      }
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-6">
          <SourceStatus state={state} />
          <DropZone onFile={state.upload} />

          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
            {FILTER_FIELDS.map(({ key, label, column, options }) => (
              <label key={key} className="flex flex-col justify-end">
                <span className="mb-1.5 text-sm font-semibold text-muted">
                  {label} <span className="font-normal">({column})</span>
                </span>
                <select
                  className={INPUT_CLASS}
                  value={filter[key]}
                  onChange={(event) => state.setFilter({ ...filter, [key]: event.target.value })}
                >
                  {options.map(([value, text]) => (
                    <option key={value} value={value}>
                      {text}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <GroupSizeInput value={groupSize} onChange={state.setGroupSize} />
        </div>

        <div className="flex flex-col">
          <dl className="grid grid-cols-2 gap-4 border-b border-line pb-5">
            <div>
              <dt className="text-sm text-muted">
                Total siswa terfilter (<V>M</V>)
              </dt>
              <dd className="text-3xl font-bold sm:text-4xl">{formatInt(filtered.length)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">
                Jumlah kelompok (<V>n</V>)
              </dt>
              <dd className="text-3xl font-bold sm:text-4xl">{formatInt(groupCount)}</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            {/* Rumus dipecah dua kelompok tak terputus, supaya di HP bisa turun baris tanpa melebar ke samping. */}
            <p className="text-base sm:text-lg">
              <M>
                <i>n</i> = ⌈<i>M</i> / <i>k</i>⌉
              </M>{' '}
              <M>
                = ⌈{formatInt(filtered.length)} / {groupSize}⌉ = {formatInt(groupCount)}
              </M>
            </p>
            <div className="w-full sm:w-auto sm:max-w-[24rem]">
              <Button
                variant="primary"
                className="w-full sm:w-auto"
                disabled={groupCount === 0}
                aria-describedby={useHintId}
                onClick={() => onUseN(groupCount)}
              >
                Gunakan n = {formatInt(groupCount)} ini untuk pengujian
              </Button>
              <p id={useHintId} className="mt-1.5 text-sm text-muted">
                Tombol ini membawa angka <V>n</V> = {formatInt(groupCount)} ke tab <i>2. Coba 1 Angka</i> untuk
                langsung dihitung.
              </p>
            </div>
          </div>
          <GroupPreview students={filtered} groupSize={groupSize} groupCount={groupCount} loading={state.loading} />
        </div>
      </div>
    </Panel>
  );
}

function SourceStatus({ state }: { state: DatasetState }) {
  const { source, dataset, loading, error } = state;
  const uploaded = source.kind === 'uploaded';
  const Icon = uploaded ? FileCheck : Database;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start gap-3">
        <Icon aria-hidden size={22} className={`mt-0.5 shrink-0 ${uploaded ? 'text-ok' : 'text-muted'}`} />
        <div className="min-w-0 flex-1 basis-48" role="status">
          <p className="font-semibold">{uploaded ? 'Memakai dataset yang diunggah' : 'Memakai dataset bawaan'}</p>
          <p className="break-words text-muted">
            {loading && !dataset
              ? 'Memuat dataset...'
              : `${uploaded ? source.fileName : BUNDLED_FILE_NAME}, ${formatInt(dataset?.students.length ?? 0)} siswa`}
            {dataset && dataset.skippedRows > 0 && `, ${formatInt(dataset.skippedRows)} baris tidak lengkap dilewati`}
          </p>
        </div>
        {uploaded && (
          <Button className="shrink-0" onClick={() => void state.loadBundled()}>
            <RotateCcw aria-hidden size={17} />
            Pakai bawaan
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="flex gap-2 rounded-md border-l-4 border-danger bg-danger-soft px-3 py-2 text-ink">
          <CircleAlert aria-hidden size={20} className="mt-0.5 shrink-0 text-danger" />
          <span>
            {error}
            {dataset && ' Dataset sebelumnya tetap dipakai.'}
          </span>
        </p>
      )}
    </div>
  );
}

function DropZone({ onFile }: { onFile: (file: File) => Promise<void> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void onFile(file);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-dashed p-4 transition-colors ${
        dragging ? 'border-ink bg-plane' : 'border-line-strong'
      }`}
    >
      <p>{dragging ? 'Lepaskan file untuk memuatnya' : 'Tarik file CSV dari Kaggle ke sini'}</p>
      <Button className="w-full sm:w-auto" onClick={() => inputRef.current?.click()}>
        <ArrowDownToLine aria-hidden size={18} />
        Pilih file CSV
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        aria-label="Unggah CSV"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onFile(file);
          // Dikosongkan agar file yang sama dapat dipilih ulang.
          event.target.value = '';
        }}
      />
    </div>
  );
}

function GroupSizeInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const commit = (raw: string) => {
    setText(raw);
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= MAX_GROUP_SIZE) onChange(parsed);
  };

  return (
    <div>
      <label htmlFor="group-size" className="text-sm font-semibold text-muted">
        Jumlah siswa per kelompok (<V>k</V>), 1 sampai {MAX_GROUP_SIZE}
      </label>
      <div className="mt-1.5 flex items-center gap-4">
        <input
          type="range"
          aria-label="Geser untuk mengatur jumlah siswa per kelompok"
          min={1}
          max={MAX_GROUP_SIZE}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="grow"
        />
        <input
          id="group-size"
          type="number"
          min={1}
          max={MAX_GROUP_SIZE}
          value={text}
          onChange={(event) => commit(event.target.value)}
          onBlur={() => setText(String(value))}
          className={`${INPUT_CLASS} max-w-24`}
        />
      </div>
    </div>
  );
}

function GroupPreview({
  students,
  groupSize,
  groupCount,
  loading,
}: {
  students: Student[];
  groupSize: number;
  groupCount: number;
  loading: boolean;
}) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(groupCount / GROUPS_PER_PAGE));
  useEffect(() => setPage(0), [students, groupSize]);

  if (groupCount === 0) {
    return (
      <p className="mt-6 text-muted">
        {loading ? 'Memuat dataset...' : 'Tidak ada siswa yang cocok dengan filter ini. Longgarkan salah satu filter.'}
      </p>
    );
  }

  const firstGroup = page * GROUPS_PER_PAGE;
  const visible = Array.from(
    { length: Math.min(GROUPS_PER_PAGE, groupCount - firstGroup) },
    (_, offset) => firstGroup + offset,
  );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">
          Kelompok {formatInt(firstGroup + 1)} sampai {formatInt(firstGroup + visible.length)} dari{' '}
          {formatInt(groupCount)}
        </h3>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Sebelumnya
          </Button>
          <Button className="flex-1 sm:flex-none" disabled={page >= pageCount - 1} onClick={() => setPage(page + 1)}>
            Berikutnya
          </Button>
        </div>
      </div>
      <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
        {visible.map((index) => (
          <GroupItem key={index} number={index + 1} members={groupMembers(students, groupSize, index)} />
        ))}
      </ul>
    </div>
  );
}

const MEMBERS_SHOWN = 3;

function GroupItem({ number, members }: { number: number; members: Student[] }) {
  const hidden = members.length - MEMBERS_SHOWN;
  return (
    <li className="border-t border-line py-3">
      <p className="font-semibold">
        Kelompok {formatInt(number)} <span className="font-normal text-muted">({members.length} siswa)</span>
      </p>
      <ul className="text-sm text-muted">
        {members.slice(0, MEMBERS_SHOWN).map((student) => (
          <li key={student.id}>
            Siswa #{student.id}, {GENDER_LABEL[student.gender] ?? student.gender}, {student.ethnicity.replace(/[a-e]$/, (g) => g.toUpperCase())}, rerata{' '}
            {formatDecimal(student.averageScore, 1)}
          </li>
        ))}
        {hidden > 0 && <li>dan {hidden} siswa lain</li>}
      </ul>
    </li>
  );
}
