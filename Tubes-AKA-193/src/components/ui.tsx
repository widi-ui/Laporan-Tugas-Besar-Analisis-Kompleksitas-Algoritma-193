import { ArrowRight } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary';

const BUTTON_STYLE: Record<ButtonVariant, string> = {
  primary: 'bg-telu text-white hover:bg-telu-dark',
  secondary: 'border border-line-strong bg-sheet text-ink hover:bg-plane',
};

type ButtonSize = 'default' | 'compact';

/**
 * Ukuran ditentukan di sini, bukan lewat className, karena di Tailwind kelas yang menang ditentukan urutan CSS,
 * bukan urutan di atribut class: `min-h-8` tambahan tidak bisa mengalahkan `min-h-11` bawaan.
 */
const BUTTON_SIZE: Record<ButtonSize, string> = {
  default: 'min-h-11 gap-2 px-4 py-2',
  /** Ramping di HP (misalnya tombol di header), ukuran normal mulai `sm`. */
  compact: 'min-h-8 gap-1.5 px-2.5 py-1 text-xs sm:min-h-11 sm:gap-2 sm:px-4 sm:py-2 sm:text-base',
};

export function Button({
  variant = 'secondary',
  size = 'default',
  className = '',
  ...props
}: ComponentPropsWithRef<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${BUTTON_SIZE[size]} ${BUTTON_STYLE[variant]} ${className}`}
      {...props}
    />
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-line bg-sheet p-5 shadow-xs sm:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="max-w-[68ch]">
          {/* Garis pendek marun di atas judul, seperti judul seksi di portal Telkom University. */}
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-full bg-telu" />
          <h2 className="text-xl font-bold">{title}</h2>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** Tombol di akhir setiap tab yang mengantar pengguna ke langkah berikutnya dari alur 1 sampai 4. */
export function NextStep({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <nav aria-label="Langkah berikutnya" className="flex justify-end border-t border-line pt-5">
      <Button variant="primary" className="w-full text-center sm:w-auto" onClick={onClick}>
        {label}
        <ArrowRight aria-hidden size={18} />
      </Button>
    </nav>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
}

/**
 * Pilihan tunggal berbasis radio bawaan, sehingga navigasi keyboard dan pembaca layar langsung berfungsi.
 * Di HP kontrol ini selebar wadahnya dan tiap pilihan minimal setengah lebar, sehingga dua pilihan terbagi rata
 * dan pilihan yang panjang turun ke baris sendiri.
 */
export function Segmented<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  disabled = false,
}: {
  legend: string;
  name: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="w-full min-w-0 disabled:opacity-60 sm:w-auto">
      <legend className="mb-1.5 text-sm font-semibold text-muted">{legend}</legend>
      <div className="flex flex-wrap gap-1 rounded-md bg-plane p-1 sm:inline-flex">
        {options.map((option) => (
          <label key={option.value} className="grow basis-[calc(50%-0.125rem)] cursor-pointer sm:grow-0 sm:basis-auto">
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className="flex min-h-9 items-center justify-center gap-2 rounded px-3 py-1 whitespace-nowrap text-ink peer-checked:bg-telu peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink sm:justify-start">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const INPUT_CLASS =
  'min-h-11 w-full rounded-md border border-line-strong bg-sheet px-3 py-2 text-ink disabled:opacity-60 aria-invalid:border-danger aria-invalid:outline-danger';

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm font-semibold text-danger">
      {children}
    </p>
  );
}

/** Notasi matematika dalam teks, misalnya n, k, O(n). */
export function M({ children }: { children: ReactNode }) {
  return <span className="font-math text-[1.08em] whitespace-nowrap">{children}</span>;
}

export function V({ children }: { children: ReactNode }) {
  return <i className="font-math text-[1.08em]">{children}</i>;
}
