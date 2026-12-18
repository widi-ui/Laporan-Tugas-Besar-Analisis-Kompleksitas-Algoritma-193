import type { ReactNode } from 'react';
import type { BatchState } from '../hooks/useBenchmarkWorker';
import { TIE_THRESHOLD, summarize, type BenchmarkSummary } from '../lib/analysis';
import { formatDecimal, formatInt, formatRatio } from '../lib/format';
import { ALGORITHM_LABEL, algorithmsOf, type Mode } from '../lib/types';
import { Pseudocode } from './Pseudocode';
import { Button, M, Panel } from './ui';

export function AnalysisView({ batch, onOpenBenchmark }: { batch: BatchState; onOpenBenchmark: () => void }) {
  return (
    <div className="space-y-5">
      {batch.status !== 'running' && batch.rows.length > 0 ? (
        <>
          <PlainSummary summary={summarize(batch.rows, batch.stackLimit)} mode={batch.mode} />
          <AutomaticAnalysis batch={batch} />
        </>
      ) : (
        <Panel
          title="Analisis otomatis"
          description={
            batch.status === 'running'
              ? 'Benchmark masih berjalan. Analisis muncul setelah pengukuran selesai.'
              : 'Analisis disusun dari hasil benchmark terakhir. Belum ada benchmark yang dijalankan.'
          }
        >
          <Button variant="primary" className="w-full sm:w-auto" onClick={onOpenBenchmark}>
            Buka Langkah 3: Adu Kecepatan & Grafik
          </Button>
        </Panel>
      )}
      <Pseudocode />
    </div>
  );
}

/** Jawaban bahasa sehari-hari untuk pembaca yang hanya ingin tahu intinya. */
function PlainSummary({ summary, mode }: { summary: BenchmarkSummary; mode: Mode }) {
  const tested = algorithmsOf(mode);
  const iterativeTested = tested.includes('iterative');
  const recursiveTested = tested.includes('recursive');
  const { meanRatio, comparedCount, wins, firstOverflowN } = summary;

  let speed: string;
  if (meanRatio === null) {
    speed =
      iterativeTested && recursiveTested
        ? 'Belum ada ukuran n yang bisa dibandingkan kecepatannya'
        : `Benchmark terakhir hanya menguji ${ALGORITHM_LABEL[tested[0]!]}, jadi belum ada pemenang kecepatan`;
  } else if (meanRatio > 1 + TIE_THRESHOLD) {
    speed = `Iteratif lebih cepat: unggul di ${wins.iterative} dari ${comparedCount} ukuran n, dan Rekursif rata-rata butuh ${formatDecimal(meanRatio, 2)} kali waktu Iteratif`;
  } else if (meanRatio < 1 / (1 + TIE_THRESHOLD)) {
    speed = `Rekursif justru sedikit lebih cepat (rata-rata ${formatDecimal(meanRatio, 2)} kali waktu Iteratif), tetapi selisih ini berasal dari optimasi mesin JavaScript, bukan dari cara hitungnya`;
  } else {
    speed = 'Kecepatan keduanya hampir sama, selisih rata-ratanya di bawah 5%';
  }

  let safety = '';
  if (recursiveTested && firstOverflowN !== null) {
    safety = `. Rekursif kena Stack Overflow mulai n = ${formatInt(firstOverflowN)}${
      iterativeTested ? ', sedangkan Iteratif tetap berhasil' : ''
    }`;
  } else if (recursiveTested) {
    safety = '. Rekursif tidak kena Stack Overflow pada ukuran n yang diuji';
  }

  const reason =
    meanRatio !== null && meanRatio > 1 + TIE_THRESHOLD
      ? 'hasilnya sama, lebih cepat, dan'
      : 'hasilnya sama dan';

  return (
    <section aria-labelledby="plain-summary-title" className="rounded-lg border border-l-4 border-line border-l-telu bg-sheet p-5 shadow-xs sm:p-7">
      <h2 id="plain-summary-title" className="text-xl leading-tight font-bold tracking-tight sm:text-2xl">
        Ringkasan Singkat <span className="font-normal text-muted">(Intinya Apa?)</span>
      </h2>
      <ul className="mt-4 max-w-[78ch] space-y-2.5 text-base sm:text-lg">
        <li>
          <b>Hasil hitung:</b> angka <i className="font-math">n</i>! dari Iteratif dan Rekursif selalu 100% sama
          {firstOverflowN !== null && ' setiap kali keduanya berhasil'}, jadi yang diadu hanya kecepatan dan keamanannya.
        </li>
        <li>
          <b>Siapa unggul:</b> {speed}
          {safety}.
        </li>
        <li>
          <b>Rekomendasi:</b> untuk aplikasi nyata, pilih Iteratif karena {reason} tidak bisa kehabisan call stack
          berapa pun jumlah kelompoknya.
        </li>
      </ul>
    </section>
  );
}

function AutomaticAnalysis({ batch }: { batch: BatchState }) {
  const summary = summarize(batch.rows, batch.stackLimit);
  const recursiveTested = algorithmsOf(batch.mode).includes('recursive');
  const first = batch.rows[0]!;
  const last = batch.rows.at(-1)!;

  return (
    <Panel
      title="Analisis otomatis"
      description={`Disusun dari benchmark terakhir: ${batch.rows.length} ukuran input, n = ${formatInt(first.n)} sampai ${formatInt(last.n)}${
        batch.status === 'cancelled' ? ' (dibatalkan sebelum selesai)' : ''
      }.`}
    >
      <dl className="grid gap-x-8 gap-y-7 lg:grid-cols-3">
        <Finding
          term="Rata-rata rasio rekursif / iteratif"
          value={summary.meanRatio === null ? 'Belum ada' : formatRatio(summary.meanRatio)}
        >
          <SpeedFinding summary={summary} />
        </Finding>
        <Finding term="Batas call stack rekursif" value={stackLimitValue(summary, recursiveTested)}>
          <StackFinding summary={summary} recursiveTested={recursiveTested} />
        </Finding>
        <Finding
          term="Pertumbuhan waktu empiris"
          value={
            summary.growth ? (
              <M>
                <i>n</i>
                <sup>{formatDecimal(summary.growth.exponent, 2)}</sup>
              </M>
            ) : (
              'Belum ada'
            )
          }
        >
          <GrowthFinding summary={summary} />
        </Finding>
      </dl>

      <div className="mt-8 max-w-[78ch] space-y-3 border-t border-line pt-6 text-base sm:text-lg">
        <h3 className="font-bold">Kesimpulan</h3>
        <Conclusion summary={summary} />
      </div>
    </Panel>
  );
}

function Finding({ term, value, children }: { term: string; value: ReactNode; children: ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{term}</dt>
      <dd>
        <span className="mt-1 flex h-10 items-end text-3xl leading-none font-bold sm:h-12 sm:text-4xl">{value}</span>
        <span className="mt-2 block">{children}</span>
      </dd>
    </div>
  );
}

function SpeedFinding({ summary }: { summary: BenchmarkSummary }) {
  const { comparedCount, wins, minRatio, maxRatio } = summary;
  if (comparedCount === 0 || !minRatio || !maxRatio) {
    return 'Jalankan benchmark dengan mode bandingkan keduanya untuk memperoleh rasio.';
  }
  const range =
    comparedCount > 1
      ? ` Rasio terendah ${formatRatio(minRatio.ratio)} pada n = ${formatInt(minRatio.n)} dan tertinggi ${formatRatio(maxRatio.ratio)} pada n = ${formatInt(maxRatio.n)}.`
      : '';
  const meaning = summary.meanRatio === null
    ? ''
    : ` Artinya, Rekursif rata-rata butuh ${formatDecimal(summary.meanRatio, 2)} kali waktu Iteratif. Angka di atas 1 berarti Iteratif lebih cepat, di bawah 1 berarti Rekursif lebih cepat, dan selisih di bawah 5% dianggap setara.`;
  return `Dari ${comparedCount} ukuran input yang dapat dibandingkan, iteratif lebih cepat pada ${wins.iterative}, rekursif pada ${wins.recursive}, dan ${wins.tie} hampir setara.${range} Rata-rata dihitung secara geometrik, cara merata-rata yang tepat untuk perbandingan (rasio).${meaning}`;
}

function stackLimitValue({ stackLimit, firstOverflowN }: BenchmarkSummary, recursiveTested: boolean): string {
  if (stackLimit) return `n ≈ ${formatInt(stackLimit.largestOk)}`;
  if (firstOverflowN !== null) return `n ≤ ${formatInt(firstOverflowN)}`;
  return recursiveTested ? 'Tidak tercapai' : 'Tidak diuji';
}

function StackFinding({ summary, recursiveTested }: { summary: BenchmarkSummary; recursiveTested: boolean }) {
  const { stackLimit, firstOverflowN } = summary;
  if (!recursiveTested) return 'Benchmark terakhir hanya menguji algoritma iteratif.';
  if (firstOverflowN === null) {
    return 'Tidak ada stack overflow pada daftar uji ini. Tambahkan n = 10.000 untuk melihat batasnya.';
  }
  const tested = `Stack overflow pertama pada daftar uji terjadi di n = ${formatInt(firstOverflowN)}.`;
  if (!stackLimit) return tested;
  return `${tested} Pencarian biner (menebak batasnya dengan membagi dua rentang n berulang kali) menemukan n = ${formatInt(stackLimit.largestOk)} masih berhasil dan n = ${formatInt(stackLimit.smallestOverflow)} gagal. Batas ini berubah menurut browser dan optimasi JIT.`;
}

function GrowthFinding({ summary: { growth } }: { summary: BenchmarkSummary }) {
  if (!growth) return 'Diperlukan minimal tiga ukuran input dengan n ≥ 500 untuk menaksir laju pertumbuhan.';
  return `Sederhananya, angka ini menunjukkan seberapa cepat waktu ${ALGORITHM_LABEL[growth.algorithm].toLowerCase()} bertambah saat n membesar. Nilainya ditaksir dengan regresi log-log, yaitu menarik garis lurus melalui titik-titik hasil benchmark pada n = ${formatInt(growth.fromN)} sampai ${formatInt(growth.toN)}. Pangkat 1 berarti waktu naik sebanding dengan n (n dua kali lipat, waktu juga dua kali lipat); pangkat mendekati 2 berarti waktu naik sekitar empat kali.`;
}

function Conclusion({ summary }: { summary: BenchmarkSummary }) {
  return (
    <>
      <p>
        Kedua algoritma melakukan tepat <M><i>n</i> − 1</M> perkalian untuk <M><i>n</i> ≥ 1</M>, sehingga keduanya <M>O(<i>n</i>)</M> bila satu
        perkalian dianggap berbiaya tetap. Perbedaannya terletak pada faktor konstanta dan memori: rekursif menambah
        biaya pemanggilan fungsi dan menyimpan <i>n</i> frame, sedangkan iteratif cukup dengan satu frame.
      </p>
      <p>{speedConclusion(summary.meanRatio)}</p>
      {(summary.growth?.exponent ?? 0) > 1.15 && (
        <p>
          Model teori menaksir waktu sebagai{' '}
          <M>
            <i>T</i>(<i>n</i>) ≈ <i>c</i>
            <sub>op</sub> · <i>C</i>(<i>n</i>)
          </M>
          , dengan <M><i>c</i><sub>op</sub></M> waktu untuk satu operasi dasar yang dianggap konstan. Pada faktorial
          dengan BigInt, anggapan itu tidak berlaku: biaya satu kali perkalian (<M><i>c</i><sub>op</sub></M>) membesar
          mengikuti panjang digit hasil, sehingga kurva running time empiris melengkung lebih cepat daripada garis
          linear{' '}
          <M>
            <i>C</i>(<i>n</i>) = <i>n</i> − 1
          </M>
          . Total operasi bitnya mendekati <M>O(<i>n</i>² log <i>n</i>)</M> meskipun jumlah perkaliannya tetap linear.
        </p>
      )}
      <p>
        {summary.firstOverflowN !== null
          ? 'Untuk jumlah kelompok yang besar, iteratif adalah pilihan yang lebih aman karena tidak dibatasi call stack.'
          : 'Pada ukuran yang diuji keduanya aman dipakai, tetapi hanya iteratif yang tidak dibatasi call stack bila n terus membesar.'}
      </p>
    </>
  );
}

function speedConclusion(meanRatio: number | null): string {
  if (meanRatio === null) {
    return 'Benchmark terakhir belum membandingkan kedua algoritma, jadi perbedaan kecepatannya belum dapat disimpulkan.';
  }
  if (meanRatio > 1 + TIE_THRESHOLD) {
    return `Pada pengujian ini biaya tambahan tersebut membuat waktu rekursif rata-rata ${formatDecimal(meanRatio, 2)} kali waktu iteratif.`;
  }
  if (meanRatio < 1 / (1 + TIE_THRESHOLD)) {
    return `Pada pengujian ini rekursif justru rata-rata lebih cepat (${formatDecimal(meanRatio, 2)} kali waktu iteratif). Selisihnya berasal dari optimasi JIT dan pengelolaan memori, bukan dari kelas kompleksitasnya.`;
  }
  return 'Pada pengujian ini biaya tambahan tersebut hampir tidak terlihat, karena waktu eksekusi didominasi oleh perkalian BigInt yang sama banyaknya pada kedua algoritma.';
}
