import { ArrowRight } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary';

const BUTTON_STYLE: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-white hover:bg-ink-hover',
  secondary: 'border border-line-strong bg-sheet text-ink hover:bg-plane',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ComponentPropsWithRef<'button'> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${BUTTON_STYLE[variant]} ${className}`}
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
    <section className="rounded-lg border border-line bg-sheet p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="max-w-[68ch]">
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
      <Button variant="primary" onClick={onClick}>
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

/** Pilihan tunggal berbasis radio bawaan, sehingga navigasi keyboard dan pembaca layar langsung berfungsi. */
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
    <fieldset disabled={disabled} className="min-w-0 disabled:opacity-60">
      <legend className="mb-1.5 text-sm font-semibold text-muted">{legend}</legend>
      <div className="inline-flex flex-wrap gap-1 rounded-md bg-plane p-1">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span className="flex min-h-9 items-center gap-2 rounded px-3 py-1 text-ink peer-checked:bg-ink peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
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
