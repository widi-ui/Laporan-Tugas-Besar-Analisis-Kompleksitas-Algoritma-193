import { describe, expect, it } from 'vitest';
import {
  InvalidInputError,
  factorialIterative,
  factorialIterativePure,
  factorialRecursive,
  factorialRecursivePure,
  theoreticalOperations,
} from './factorial';

const SAMPLE_INPUTS = [0, 1, 2, 5, 10, 20, 50, 100, 500];
const OVERFLOW_INPUT = 200_000;

describe('kesetaraan hasil iteratif dan rekursif', () => {
  it.each(SAMPLE_INPUTS)('n = %i menghasilkan nilai yang sama pada semua versi', (n) => {
    const iterative = factorialIterative(n);
    const recursive = factorialRecursive(n);

    expect(recursive.stackOverflow).toBe(false);
    expect(iterative.value === recursive.value).toBe(true);
    expect(factorialIterativePure(n) === iterative.value).toBe(true);
    expect(factorialRecursivePure(n) === iterative.value).toBe(true);
    expect(recursive.digits).toBe(iterative.digits);
  });
});

describe('nilai eksak', () => {
  it.each([
    [0, 1n],
    [1, 1n],
    [5, 120n],
    [20, 2432902008176640000n],
  ])('%i! bernilai tepat', (n, expected) => {
    expect(factorialIterative(n).value).toBe(expected);
    expect(factorialRecursive(n).value).toBe(expected);
  });

  it('1000! memiliki 2.568 digit', () => {
    expect(factorialIterative(1000).digits).toBe(2568);
  });
});

describe('jumlah operasi dasar', () => {
  it.each([
    [0, 0],
    [1, 0],
    [2, 1],
    [5, 4],
    [500, 499],
  ])('C(%i) = %i pada kedua algoritma', (n, expected) => {
    expect(factorialIterative(n).operations).toBe(expected);
    expect(factorialRecursive(n).operations).toBe(expected);
    expect(theoreticalOperations(n)).toBe(expected);
  });

  it('penghitung rekursif diatur ulang pada setiap pemanggilan', () => {
    factorialRecursive(100);
    expect(factorialRecursive(5).operations).toBe(4);
  });
});

describe('validasi masukan', () => {
  it.each([-1, -100])('n = %i ditolak karena negatif', (n) => {
    expect(() => factorialIterative(n)).toThrow(InvalidInputError);
    expect(() => factorialIterative(n)).toThrow(/tidak boleh negatif/);
    expect(() => factorialRecursive(n)).toThrow(InvalidInputError);
    expect(() => factorialRecursive(n)).toThrow(/tidak boleh negatif/);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])('n = %d ditolak karena bukan bilangan bulat', (n) => {
    expect(() => factorialIterative(n)).toThrow(/bilangan bulat/);
    expect(() => factorialRecursive(n)).toThrow(/bilangan bulat/);
  });
});

describe('stack overflow pada rekursif', () => {
  it('ditangkap dan dilaporkan tanpa melempar error', () => {
    const result = factorialRecursive(OVERFLOW_INPUT);

    expect(result.stackOverflow).toBe(true);
    expect(result.value).toBeNull();
    if (result.stackOverflow) expect(result.message).toMatch(/call stack/i);
  });

  it('proses tetap dapat menghitung setelah stack overflow terjadi', () => {
    factorialRecursive(OVERFLOW_INPUT);
    expect(factorialRecursive(10)).toMatchObject({ stackOverflow: false, value: 3628800n, operations: 9 });
  });
});
