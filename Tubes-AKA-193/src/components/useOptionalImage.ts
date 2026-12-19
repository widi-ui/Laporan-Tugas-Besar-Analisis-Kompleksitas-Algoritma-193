import { useEffect, useState } from 'react';

export type OptionalImageStatus = 'loading' | 'ok' | 'missing';

const cache = new Map<string, Promise<OptionalImageStatus>>();

function probe(src: string): Promise<OptionalImageStatus> {
  let result = cache.get(src);
  if (!result) {
    result = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image.naturalWidth > 0 ? 'ok' : 'missing');
      image.onerror = () => resolve('missing');
      image.src = src;
    });
    cache.set(src, result);
  }
  return result;
}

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
