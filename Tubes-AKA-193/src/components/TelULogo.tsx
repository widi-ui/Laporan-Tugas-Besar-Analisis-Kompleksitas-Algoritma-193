import { SITE_IMAGES, SITE_INFO } from '../lib/siteInfo';
import { useOptionalImage } from './useOptionalImage';

type LogoVariant = 'light' | 'dark';

const EMBLEM_COLOR: Record<LogoVariant, { u: string; book: string; title: string; subtitle: string }> = {
  light: { u: '#8c9096', book: '#b5121b', title: 'text-ink', subtitle: 'text-muted' },
  dark: { u: '#d5d8dc', book: '#ef4444', title: 'text-white', subtitle: 'text-white/75' },
};

/** Ukuran logo; `compact` sedikit lebih kecil di HP agar header tetap ramping, lalu normal mulai `sm`. */
const SIZE = {
  normal: { height: 'h-11', title: 'text-[1.22rem]', subtitle: 'text-[0.8rem]' },
  compact: {
    height: 'h-9 sm:h-11',
    title: 'text-[1.05rem] sm:text-[1.22rem]',
    subtitle: 'text-[0.7rem] sm:text-[0.8rem]',
  },
} as const;

/**
 * Logo di header dan footer. Bila public/images/logo-telu.png tersedia, gambar resmi itu yang dipakai;
 * bila belum, tampil emblem vektor sederhana: huruf U dengan buku terbuka di atasnya.
 */
export function TelULogo({ variant = 'light', compact = false }: { variant?: LogoVariant; compact?: boolean }) {
  const status = useOptionalImage(SITE_IMAGES.logo);
  const size = SIZE[compact ? 'compact' : 'normal'];

  if (status === 'ok') {
    return (
      <img
        src={SITE_IMAGES.logo}
        alt={SITE_INFO.university}
        className={`${size.height} w-auto ${variant === 'dark' ? 'rounded-md bg-white px-2.5 py-1.5' : ''}`}
      />
    );
  }

  const color = EMBLEM_COLOR[variant];
  return (
    // Selama status masih dicek, emblem disembunyikan tetapi tetap memakan tempat agar header tidak bergeser.
    <span className={`inline-flex items-center gap-2.5 ${status === 'loading' ? 'invisible' : ''}`}>
      <svg aria-hidden viewBox="0 0 40 48" className={`${size.height} w-auto shrink-0`}>
        <path d="M2 4 L19 8.5 V16 L2 11.5 Z" fill={color.book} />
        <path d="M38 4 L21 8.5 V16 L38 11.5 Z" fill={color.book} />
        <path d="M7 20 V31 A13 13 0 0 0 33 31 V20" fill="none" stroke={color.u} strokeWidth="7" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={`${size.title} font-extrabold tracking-tight ${color.title}`}>Telkom</span>
        <span className={`mt-1 ${size.subtitle} font-semibold tracking-[0.06em] ${color.subtitle}`}>University</span>
      </span>
    </span>
  );
}
