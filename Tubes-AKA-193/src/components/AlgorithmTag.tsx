import { Layers, Repeat } from 'lucide-react';
import { ALGORITHM_LABEL, type Algorithm } from '../lib/types';

const ICON = { iterative: Repeat, recursive: Layers } as const;
const ICON_COLOR: Record<Algorithm, string> = { iterative: 'text-iter', recursive: 'text-rec' };

export function AlgorithmTag({
  algorithm,
  label = ALGORITHM_LABEL[algorithm],
  inherit = false,
}: {
  algorithm: Algorithm;
  label?: string;
  inherit?: boolean;
}) {
  const Icon = ICON[algorithm];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Icon aria-hidden size={18} strokeWidth={2.4} className={inherit ? '' : ICON_COLOR[algorithm]} />
      {label}
    </span>
  );
}
