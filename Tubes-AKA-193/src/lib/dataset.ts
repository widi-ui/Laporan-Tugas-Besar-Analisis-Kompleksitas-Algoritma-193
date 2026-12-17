import Papa from 'papaparse';

export const REQUIRED_COLUMNS = [
  'gender',
  'race/ethnicity',
  'parental level of education',
  'lunch',
  'test preparation course',
  'math score',
  'reading score',
  'writing score',
] as const;

type Column = (typeof REQUIRED_COLUMNS)[number];

export interface Student {
  /** Nomor baris data pada CSV, dimulai dari 1. */
  id: number;
  gender: string;
  ethnicity: string;
  preparation: string;
  averageScore: number;
}

export interface Dataset {
  students: Student[];
  /** Banyaknya baris yang dilewati karena kosong atau nilainya bukan angka. */
  skippedRows: number;
}

export interface StudentFilter {
  ethnicity: 'all' | 'group a' | 'group b' | 'group c' | 'group d' | 'group e';
  preparation: 'all' | 'completed' | 'none';
  gender: 'all' | 'male' | 'female';
}

export const DEFAULT_FILTER: StudentFilter = { ethnicity: 'all', preparation: 'all', gender: 'all' };

export class DatasetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatasetError';
  }
}

export function parseDataset(csvText: string): Dataset {
  const parsed = Papa.parse<Partial<Record<Column, string>>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const columns = parsed.meta.fields ?? [];
  const missing = REQUIRED_COLUMNS.filter((column) => !columns.includes(column));
  if (missing.length > 0) {
    throw new DatasetError(
      `Struktur CSV tidak sesuai. Kolom yang tidak ditemukan: ${missing.join(', ')}.`,
    );
  }

  const students: Student[] = [];
  let skippedRows = 0;
  parsed.data.forEach((row, index) => {
    const cell = (column: Column) => (row[column] ?? '').trim();
    const gender = cell('gender').toLowerCase();
    const ethnicity = cell('race/ethnicity').toLowerCase();
    const preparation = cell('test preparation course').toLowerCase();
    const scores = [cell('math score'), cell('reading score'), cell('writing score')];

    const complete = gender !== '' && ethnicity !== '' && preparation !== '';
    if (!complete || scores.some((score) => score === '' || !Number.isFinite(Number(score)))) {
      skippedRows++;
      return;
    }
    const averageScore = scores.reduce((sum, score) => sum + Number(score), 0) / scores.length;
    students.push({ id: index + 1, gender, ethnicity, preparation, averageScore });
  });

  if (students.length === 0) {
    throw new DatasetError('CSV tidak memuat satu pun baris siswa yang lengkap.');
  }
  return { students, skippedRows };
}

export function filterStudents(students: readonly Student[], filter: StudentFilter): Student[] {
  return students.filter(
    (student) =>
      (filter.ethnicity === 'all' || student.ethnicity === filter.ethnicity) &&
      (filter.preparation === 'all' || student.preparation === filter.preparation) &&
      (filter.gender === 'all' || student.gender === filter.gender),
  );
}

/** n = ceil(M / k) */
export function countGroups(studentCount: number, groupSize: number): number {
  return Math.ceil(studentCount / groupSize);
}

/** Siswa pada kelompok ke-index (mulai dari 0); kelompok terakhir dapat berisi kurang dari k siswa. */
export function groupMembers(students: readonly Student[], groupSize: number, index: number): Student[] {
  return students.slice(index * groupSize, (index + 1) * groupSize);
}
