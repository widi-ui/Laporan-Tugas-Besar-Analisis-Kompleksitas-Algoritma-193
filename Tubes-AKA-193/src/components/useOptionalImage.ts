import { useEffect, useState } from 'react';

export type OptionalImageStatus = 'loading' | 'ok' | 'missing';

/** Hasil pengecekan disimpan per URL, sehingga logo di header dan footer hanya diminta sekali. */
const cache = new Map<string, Promise<OptionalImageStatus>>();

function probe(src: string): Promise<OptionalImageStatus> {
  let result = cache.get(src);
  if (!result) {
    result = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image.naturalWidth > 0 ? 'ok' : 'missing');
      // Server pengembangan Vite membalas file yang tidak ada dengan index.html, yang juga gagal didekode.
      image.onerror = () => resolve('missing');
      image.src = src;
    });
    cache.set(src, result);
  }
  return result;
}

/**
 * Gambar lokal opsional di public/images/. Selama file belum ditaruh oleh mahasiswa,
 * statusnya 'missing' dan komponen pemanggil menampilkan cadangan vektor tanpa pesan error.
 */
export function useOptionalImage(src: string): OptionalImageStatus {
  const [status, setStatus] = useState<OptionalImageStatus>('loading');
  useEffect(() => {
    let active = true;
    void probe(src).then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [src]);
  return status;
}
