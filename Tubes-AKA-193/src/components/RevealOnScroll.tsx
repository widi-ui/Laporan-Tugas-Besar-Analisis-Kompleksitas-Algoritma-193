import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Tanpa animasi bila pengguna meminta gerakan dikurangi, atau browser tidak mengenal IntersectionObserver. */
function startsVisible(): boolean {
  return (
    typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Seksi muncul halus (memudar dan naik sedikit) saat pertama kali masuk layar ketika digulir, lalu tetap tampil.
 * Hanya memakai IntersectionObserver bawaan browser, tanpa pustaka animasi.
 */
export function RevealOnScroll({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(startsVisible);

  useEffect(() => {
    const element = ref.current;
    if (visible || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setVisible(true);
        observer.disconnect();
      },
      // threshold 0 agar seksi yang lebih tinggi daripada layar tetap terpicu; muncul begitu tepi atasnya
      // naik 20px di atas tepi bawah layar, jadi cukup digulir sedikit.
      { threshold: 0, rootMargin: '0px 0px -20px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`transition-[opacity,translate] duration-700 ease-out motion-reduce:transition-none ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}
