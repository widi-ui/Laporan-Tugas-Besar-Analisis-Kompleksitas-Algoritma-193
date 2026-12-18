import { Shuffle } from 'lucide-react';
import { useState } from 'react';
import { formatInt } from '../lib/format';
import { identityOrder, orderRank, shuffled, smallFactorial } from '../lib/permutation';
import { Button, M, V } from './ui';

const MIN_GROUPS = 3;
const MAX_GROUPS = 8;

/** Peraga n!: setiap giliran presentasi punya satu pilihan lebih sedikit daripada giliran sebelumnya. */
export function PermutationDemo() {
  const [order, setOrder] = useState(() => [3, 1, 5, 2, 4]);
  const size = order.length;
  const slotWidth = `${100 / size}%`;

  const shuffle = () => {
    let next = shuffled(order);
    while (next.every((group, index) => group === order[index])) next = shuffled(order);
    setOrder(next);
  };

  return (
    <section aria-labelledby="permutation-title" className="rounded-lg border border-line bg-sheet p-5 sm:p-7">
      <h2 id="permutation-title" className="text-xl font-bold">
        Coba sendiri: acak urutan presentasi
      </h2>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <label className="block">
          <span className="text-sm font-semibold text-muted">
            Jumlah kelompok <V>n</V> = <b className="text-ink">{size}</b>
          </span>
          <input
            type="range"
            min={MIN_GROUPS}
            max={MAX_GROUPS}
            value={size}
            onChange={(event) => setOrder(shuffled(identityOrder(Number(event.target.value))))}
            className="mt-2 block w-52"
          />
        </label>
        <Button onClick={shuffle}>
          <Shuffle aria-hidden size={18} />
          Acak urutan
        </Button>
      </div>

      <div className="mt-6" aria-hidden>
        <div className="flex text-center text-sm text-muted">
          {order.map((_, index) => (
            <span key={index} style={{ width: slotWidth }}>
              <span className="hidden sm:inline">Giliran </span>
              {index + 1}
            </span>
          ))}
        </div>
        <div className="relative mt-1.5 h-16 rounded-md bg-plane sm:h-20">
          {identityOrder(size).map((group) => (
            <div
              key={group}
              className="absolute inset-y-0 left-0 p-1.5 transition-transform duration-500 ease-in-out"
              style={{ width: slotWidth, transform: `translateX(${order.indexOf(group) * 100}%)` }}
            >
              <div className="flex h-full items-center justify-center rounded bg-ink font-semibold text-white">
                <span className={size > 6 ? 'hidden' : 'hidden lg:inline'}>Kelompok&nbsp;</span>
                <span className={size > 6 ? '' : 'lg:hidden'}>K</span>
                {group}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex text-center font-math text-2xl sm:text-3xl">
          {order.map((_, index) => (
            <span key={index} className="relative" style={{ width: slotWidth }}>
              {index > 0 && <span className="absolute left-0 -translate-x-1/2 text-muted">×</span>}
              {size - index}
            </span>
          ))}
        </div>
      </div>

      <p className="mt-4" aria-live="polite">
        Angka di bawah tiap giliran adalah banyaknya kelompok yang masih bisa dipilih. Hasil kalinya{' '}
        <M>
          {size}! = {formatInt(smallFactorial(size))}
        </M>
        , dan susunan di atas adalah urutan ke-{formatInt(orderRank(order))} dari{' '}
        {formatInt(smallFactorial(size))}.
      </p>
    </section>
  );
}
