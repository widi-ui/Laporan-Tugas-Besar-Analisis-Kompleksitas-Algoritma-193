export interface FactorialSuccess {
  stackOverflow: false;
  value: bigint;
  operations: number;
  digits: number;
}

export interface FactorialStackOverflow {
  stackOverflow: true;
  value: null;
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

export function theoreticalOperations(n: number): number {
  return n <= 1 ? 0 : n - 1;
}

export function factorialIterativePure(n: number): bigint {
  let result = 1n;
  for (let i = 2; i <= n; i++) {
    result *= BigInt(i);
  }
  return result;
}

export function factorialRecursivePure(n: number): bigint {
  if (n <= 1) return 1n;
  return BigInt(n) * factorialRecursivePure(n - 1);
}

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

// counter sengaja di luar fungsi biar ukuran frame-nya sama kayak versi Pure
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
