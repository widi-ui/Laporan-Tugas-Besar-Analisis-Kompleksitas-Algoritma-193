/**
 * Algoritma inti Topik 193: banyaknya urutan presentasi n kelompok = P(n, n) = n!
 *
 * Setiap algoritma punya dua versi:
 *   - versi "Pure"  : tanpa penghitung operasi, dipakai KHUSUS untuk mengukur running time;
 *   - versi lengkap : memvalidasi masukan serta melaporkan hasil, operasi dasar, dan jumlah digit.
 *
 * Operasi dasar yang dihitung adalah perkalian BigInt.
 */

export interface FactorialSuccess {
  stackOverflow: false;
  value: bigint;
  /** Banyaknya operasi dasar (perkalian) yang benar-benar dijalankan. */
  operations: number;
  /** Banyaknya digit desimal pada hasil. */
  digits: number;
}

export interface FactorialStackOverflow {
  stackOverflow: true;
  value: null;
  /** Null karena rekursi terputus sebelum satu pun perkalian selesai. */
  operations: null;
  digits: null;
  message: string;
}

export type RecursiveFactorialResult = FactorialSuccess | FactorialStackOverflow;

export class InvalidInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidInputError';
  }
}

export function assertValidInput(n: number): void {
  if (typeof n !== 'number' || !Number.isInteger(n)) {
    throw new InvalidInputError(`Nilai n harus berupa bilangan bulat, diterima: ${String(n)}.`);
  }
  if (n < 0) {
    throw new InvalidInputError(`Nilai n tidak boleh negatif, diterima: ${n}.`);
  }
}

/** Chrome, Edge, dan Safari melempar RangeError; Firefox melempar InternalError "too much recursion". */
export function isStackOverflowError(error: unknown): boolean {
  return error instanceof Error && /call stack|too much recursion/i.test(error.message);
}

export function stackOverflowMessage(n: number): string {
  const size = n.toLocaleString('id-ID');
  return `Rekursi untuk n = ${size} membutuhkan ${size} frame bertumpuk dan melampaui kapasitas call stack (Maximum call stack size exceeded).`;
}

export function countDigits(value: bigint): number {
  return value.toString().length;
}

/** Banyaknya perkalian menurut teori, sama untuk kedua algoritma: C(n) = n - 1 untuk n >= 1. */
export function theoreticalOperations(n: number): number {
  return n <= 1 ? 0 : n - 1;
}

// ---------------------------------------------------------------------------
// Versi murni untuk pengukuran waktu
// ---------------------------------------------------------------------------

/** Waktu O(n), ruang tambahan O(1) di luar ukuran BigInt hasil. */
export function factorialIterativePure(n: number): bigint {
  let result = 1n;
  for (let i = 2; i <= n; i++) {
    result *= BigInt(i);
  }
  return result;
}

/** Waktu O(n), ruang tambahan O(n) karena setiap pemanggilan menempati satu frame call stack. */
export function factorialRecursivePure(n: number): bigint {
  if (n <= 1) return 1n;
  return BigInt(n) * factorialRecursivePure(n - 1);
}

// ---------------------------------------------------------------------------
// Versi lengkap dengan penghitung operasi dasar
// ---------------------------------------------------------------------------

export function factorialIterative(n: number): FactorialSuccess {
  assertValidInput(n);

  let result = 1n;
  let operations = 0;
  for (let i = 2; i <= n; i++) {
    result *= BigInt(i);
    operations++;
  }

  return { stackOverflow: false, value: result, operations, digits: countDigits(result) };
}

/**
 * Penghitung disimpan di tingkat modul, bukan sebagai parameter, supaya ukuran frame
 * versi ini tetap setara dengan versi murni dan batas call stack-nya tidak bergeser.
 */
let recursiveOperations = 0;

function recurseCounted(n: number): bigint {
  if (n <= 1) return 1n;
  const previous = recurseCounted(n - 1);
  recursiveOperations++;
  return BigInt(n) * previous;
}

export function factorialRecursive(n: number): RecursiveFactorialResult {
  assertValidInput(n);

  recursiveOperations = 0;
  try {
    const value = recurseCounted(n);
    return {
      stackOverflow: false,
      value,
      operations: recursiveOperations,
      digits: countDigits(value),
    };
  } catch (error) {
    if (!isStackOverflowError(error)) throw error;
    return {
      stackOverflow: true,
      value: null,
      operations: null,
      digits: null,
      message: stackOverflowMessage(n),
    };
  }
}
