import { Check, Copy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/download';
import { formatInt } from '../lib/format';
import { Button } from './ui';

export function FullNumberDialog({ n, value, onClose }: { n: number; value: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const copy = async () => {
    const copied = await copyText(value);
    if (!copied) textRef.current?.select();
    setCopyState(copied ? 'copied' : 'failed');
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby="full-number-title"
      className="m-auto w-[min(52rem,calc(100vw-2rem))] rounded-lg bg-sheet p-0 text-ink backdrop:bg-ink/55"
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="full-number-title" className="text-xl font-bold">
            Nilai lengkap {formatInt(n)}! ({formatInt(value.length)} digit)
          </h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-m-2 rounded p-2 hover:bg-plane">
            <X aria-hidden size={22} />
          </button>
        </div>
        <textarea
          ref={textRef}
          readOnly
          value={value}
          rows={12}
          aria-label={`Nilai lengkap ${n}!`}
          className="mt-4 w-full resize-y rounded-md border border-line-strong bg-plane p-3 font-mono text-sm break-all"
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={() => void copy()}>
            {copyState === 'copied' ? <Check aria-hidden size={18} /> : <Copy aria-hidden size={18} />}
            {copyState === 'copied' ? 'Tersalin' : 'Salin angka'}
          </Button>
          {copyState === 'failed' && (
            <p role="alert">Browser menolak akses papan klip. Angka sudah dipilih, tekan Ctrl+C untuk menyalin.</p>
          )}
        </div>
      </div>
    </dialog>
  );
}
