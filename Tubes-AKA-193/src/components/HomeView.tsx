import type { DatasetState } from '../hooks/useDataset';
import { ComplexitySummary } from './ComplexitySummary';
import { DatasetPanel } from './DatasetPanel';
import { PermutationDemo } from './PermutationDemo';
import { M, V } from './ui';

export function HomeView({ dataset, onUseN }: { dataset: DatasetState; onUseN: (n: number) => void }) {
  return (
    <div className="space-y-5">
      <div className="max-w-[46rem] pt-3 pb-4 sm:pt-8">
        <h1 className="text-4xl leading-[1.12] font-bold tracking-tight sm:text-5xl">
          Banyaknya kemungkinan urutan presentasi kelompok
        </h1>
        <p className="mt-4 text-lg">
          Jika <V>n</V> kelompok di satu kelas presentasi bergiliran, banyaknya urutan yang mungkin adalah{' '}
          <M>
            <i>P</i>(<i>n</i>, <i>n</i>) = <i>n</i>!
          </M>
          . Aplikasi ini menghitung <V>n</V>! dengan cara iteratif dan rekursif, lalu membandingkan running time
          keduanya. Nilai <V>n</V> diambil dari dataset <i>Students Performance in Exams</i>.
        </p>
      </div>
      <PermutationDemo />
      <ComplexitySummary />
      <DatasetPanel state={dataset} onUseN={onUseN} />
    </div>
  );
}
