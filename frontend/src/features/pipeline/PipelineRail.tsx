import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronRight, FileSpreadsheet } from 'lucide-react';
import { ACCENT_CLASSES, STAGES } from '../../lib/pipelineInfo';
import { cn } from '../../lib/cn';
import type { PipelineStageSummary } from '../../types';

/** The 9-step chain from the proposal, interactive: click a step to inspect the image it produced. */
export function PipelineRail({
  active,
  onSelect,
  stages,
  playing,
}: {
  active: number;
  onSelect: (i: number) => void;
  stages?: PipelineStageSummary[];
  playing: boolean;
}) {
  return (
    <div className="glass overflow-x-auto !rounded-3xl p-4">
      <div className="flex min-w-max items-stretch gap-1.5">
        {STAGES.map((s, i) => {
          const a = ACCENT_CLASSES[s.accent];
          const isActive = i === active;
          const done = i < active;
          const ms = stages?.find((x) => x.id === s.id)?.ms;
          return (
            <Fragment key={s.id}>
              <button
                onClick={() => onSelect(i)}
                aria-current={isActive}
                className={cn(
                  'group relative flex w-[7.4rem] flex-col rounded-2xl border px-3 py-2.5 text-left transition-all duration-300',
                  isActive ? `${a.border} ${a.bg} ${a.ring} -translate-y-0.5` : done ? 'border-white/15 bg-white/[0.06]' : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07]',
                )}
              >
                {isActive && playing && (
                  <motion.span layoutId="rail-pulse" className="absolute inset-0 rounded-2xl ring-2 ring-white/40" animate={{ opacity: [0.2, 0.8, 0.2] }} transition={{ duration: 1.4, repeat: Infinity }} />
                )}
                <span className="flex items-center justify-between">
                  <span className={cn('font-display text-lg font-bold', isActive ? a.text : done ? 'text-slate-300' : 'text-slate-500')}>{s.num}</span>
                  {done && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                  {isActive && <span className={cn('h-2 w-2 animate-pulse rounded-full', a.text, 'bg-current')} />}
                </span>
                <span className={cn('mt-0.5 text-[13px] font-medium leading-tight', isActive ? 'text-white' : 'text-slate-300')}>{s.short}</span>
                <span className="mt-1 font-mono text-[10px] text-slate-500">{ms != null ? `${ms.toFixed(1)} ms` : '—'}</span>
              </button>
              {i < STAGES.length - 1 && (
                <div className="flex items-center">
                  <ChevronRight className={cn('h-4 w-4 transition-colors', i < active ? 'text-cyan-300' : 'text-slate-600')} />
                </div>
              )}
            </Fragment>
          );
        })}
        <div className="flex items-center">
          <ChevronRight className="h-4 w-4 text-slate-600" />
        </div>
        <div className="flex w-[8.5rem] flex-col justify-center rounded-2xl border border-dashed border-lime-300/40 bg-lime-400/[0.06] px-3 py-2.5">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-lime-300">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Output
          </span>
          <span className="mt-1 text-[12px] leading-tight text-slate-200">Annotated image + measurement table</span>
        </div>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-lime-400" animate={{ width: `${((active + 1) / STAGES.length) * 100}%` }} transition={{ type: 'spring', damping: 24, stiffness: 160 }} />
      </div>
    </div>
  );
}
