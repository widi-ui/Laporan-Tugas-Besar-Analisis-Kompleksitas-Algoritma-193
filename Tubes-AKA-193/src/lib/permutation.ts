/** Urutan diwakili array nomor kelompok, misalnya [3, 1, 2] berarti Kelompok 3 tampil pertama. */

export function identityOrder(size: number): number[] {
  return Array.from({ length: size }, (_, index) => index + 1);
}

export function smallFactorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

/** Fisher-Yates, sehingga setiap urutan berpeluang sama. */
export function shuffled(order: readonly number[], random: () => number = Math.random): number[] {
  const next = [...order];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

/** Peringkat leksikografis suatu urutan, dari 1 sampai n!. */
export function orderRank(order: readonly number[]): number {
  return order.reduce((rank, value, index) => {
    const smallerAfter = order.slice(index + 1).filter((other) => other < value).length;
    return rank + smallerAfter * smallFactorial(order.length - 1 - index);
  }, 1);
}
