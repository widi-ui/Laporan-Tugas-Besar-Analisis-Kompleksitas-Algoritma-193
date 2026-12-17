/** Batas dan garis skala logaritmik pada pangkat sepuluh yang mengapit seluruh data. */
export function logAxis(values: readonly number[]): { domain: [number, number]; ticks: number[] } {
  const positive = values.filter((value) => value > 0);
  if (positive.length === 0) return { domain: [1, 10], ticks: [1, 10] };

  const low = Math.floor(Math.log10(Math.min(...positive)));
  const high = Math.max(low + 1, Math.ceil(Math.log10(Math.max(...positive))));
  // Number(`1e${p}`) menghindari galat pembulatan seperti 0.0010000000000000002.
  const ticks = Array.from({ length: high - low + 1 }, (_, index) => Number(`1e${low + index}`));
  return { domain: [ticks[0]!, ticks.at(-1)!], ticks };
}
