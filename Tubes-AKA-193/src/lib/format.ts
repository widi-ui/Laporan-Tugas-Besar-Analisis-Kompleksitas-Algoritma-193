import type { TimeUnit, TimedMeasurement } from './types';

const LOCALE = 'id-ID';
const integerFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

export const UNIT_LABEL: Record<TimeUnit, string> = { us: 'µs', ms: 'ms' };

export function formatInt(value: number): string {
  return integerFormat.format(value);
}

export function formatDecimal(value: number, fractionDigits: number): string {
  return value.toLocaleString(LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

export function toUnit(valueMs: number, unit: TimeUnit): number {
  return unit === 'us' ? valueMs * 1000 : valueMs;
}

/**
 * Banyaknya desimal menyesuaikan besar nilai: 4-6 desimal untuk ms, dan ditambah bila perlu
 * supaya waktu yang sangat kecil tetap menampilkan tiga angka penting, bukan "0".
 */
function fractionDigitsFor(value: number, unit: TimeUnit): number {
  const base = unit === 'ms' ? (value >= 1 ? 4 : 6) : value >= 100 ? 2 : 4;
  if (value <= 0) return base;
  const forThreeSignificantDigits = 2 - Math.floor(Math.log10(value));
  return Math.min(12, Math.max(base, forThreeSignificantDigits));
}

export function formatTime(valueMs: number, unit: TimeUnit): string {
  const value = toUnit(valueMs, unit);
  return `${formatDecimal(value, fractionDigitsFor(value, unit))} ${UNIT_LABEL[unit]}`;
}

export function formatMeasuredTime(measurement: TimedMeasurement, unit: TimeUnit): string {
  return `${measurement.belowResolution ? '< ' : ''}${formatTime(measurement.avgTimeMs, unit)}`;
}

export function formatRatio(ratio: number): string {
  return `${formatDecimal(ratio, 2)}×`;
}

export interface ScientificParts {
  mantissa: string;
  exponent: number;
}

/** Mengubah deret digit desimal menjadi bentuk a × 10^b dengan pembulatan ke tiga angka penting. */
export function toScientific(digits: string): ScientificParts {
  let exponent = digits.length - 1;
  let leading = Math.round(Number(digits.slice(0, 4).padEnd(4, '0')) / 10);
  if (leading >= 1000) {
    leading = 100;
    exponent += 1;
  }
  return { mantissa: formatDecimal(leading / 100, 2), exponent };
}

/** 2432902008 menjadi 2.432.902.008. */
export function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+$)/g, '.');
}
