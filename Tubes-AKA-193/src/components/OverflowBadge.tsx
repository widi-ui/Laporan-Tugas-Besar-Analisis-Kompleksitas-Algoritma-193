import { TriangleAlert } from 'lucide-react';

export function OverflowBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded bg-danger px-2 py-0.5 text-sm font-bold whitespace-nowrap text-white">
      <TriangleAlert aria-hidden size={15} strokeWidth={2.5} />
      Stack Overflow
    </span>
  );
}
