/** Penjelasan metode yang bisa dibuka saat ditanya dosen, tanpa memenuhi layar utama. */
export function MethodNote({ timerResolutionMs }: { timerResolutionMs: number | null }) {
  return (
    <details className="text-muted">
      <summary className="inline-block font-semibold text-ink underline decoration-line-strong underline-offset-4">
        Cara pengukuran waktu
      </summary>
      <ol className="mt-3 max-w-[75ch] list-decimal space-y-1.5 pl-5">
        <li>Kedua fungsi dijalankan berulang sebagai pemanasan sampai compiler JIT V8 stabil.</li>
        <li>
          Satu sampel menjalankan fungsi R kali, lalu waktunya dirata-rata: durasi total / R. Pada mode otomatis, R
          dinaikkan (10 sampai 50.000) hingga durasinya sekitar 15 ms. Untuk n ≥ 2.000, R dibatasi 1 sampai 5.
        </li>
        <li>
          Iteratif dan rekursif memakai R yang sama dan diukur bergantian. Pada benchmark, satu putaran mengambil satu
          sampel untuk semua n, lalu diulang, supaya naik turunnya kecepatan prosesor tersebar merata.
        </li>
        <li>Angka yang ditampilkan adalah median semua sampel, sehingga tahan terhadap jeda garbage collection.</li>
        <li>
          Fungsi yang diukur tidak memuat penghitung operasi. Nilai C(n) dihitung terpisah di luar pengukuran waktu.
        </li>
      </ol>
      {timerResolutionMs !== null && (
        <p className="mt-3">
          Resolusi timer browser ini {timerResolutionMs.toLocaleString('id-ID', { maximumSignificantDigits: 2 })} ms.
        </p>
      )}
    </details>
  );
}
