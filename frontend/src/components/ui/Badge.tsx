import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'cyan' | 'violet' | 'pink' | 'amber' | 'green' | 'red' | 'slate' | 'lime';
const tones: Record<Tone, string> = {
  cyan: 'bg-cyan-400/12 text-cyan-200 border-cyan-300/25',
  violet: 'bg-violet-400/12 text-violet-200 border-violet-300/25',
  pink: 'bg-pink-400/12 text-pink-200 border-pink-300/25',
  amber: 'bg-amber-400/12 text-amber-200 border-amber-300/25',
  green: 'bg-emerald-400/12 text-emerald-200 border-emerald-300/25',
  red: 'bg-rose-400/12 text-rose-200 border-rose-300/25',
  slate: 'bg-white/8 text-slate-300 border-white/12',
  lime: 'bg-lime-400/12 text-lime-200 border-lime-300/25',
};

export function Badge({
  tone = 'slate',
  children,
  className,
  icon,
  title,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** Required honesty marker: mock results are never presented as real analysis. */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge
      tone="amber"
      className={className}
      title="Browser-side preview analysis. The Python backend will replace this."
      icon={<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />}
    >
      Demo result
    </Badge>
  );
}
