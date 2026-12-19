export function identityOrder(size: number): number[] {
  return Array.from({ length: size }, (_, index) => index + 1);
}

export function smallFactorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

export function shuffled(order: readonly number[], random: () => number = Math.random): number[] {
  const next = [...order];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

export function orderRank(order: readonly number[]): number {
  return order.reduce((rank, value, index) => {
    const smallerAfter = order.slice(index + 1).filter((other) => other < value).length;
    return rank + smallerAfter * smallFactorial(order.length - 1 - index);
  }, 1);
}
