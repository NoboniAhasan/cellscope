import { motion } from 'framer-motion';
import { Filter } from 'lucide-react';
import type { PipelineResult } from '../../services/mock/pipeline';

export function ObjectFunnel({ r }: { r: PipelineResult }) {
  const small = r.regions.filter((x) => x.status === 'too_small').length;
  const large = r.regions.filter((x) => x.status === 'too_large').length;
  const rows = [
    { label: 'Foreground blobs', value: r.componentCount, note: 'after threshold + morphology', color: 'from-cyan-400 to-sky-500' },
    { label: 'After watershed', value: r.regionCount, note: r.regionCount > r.componentCount ? `${r.regionCount - r.componentCount} touching objects separated` : 'no touching objects found', color: 'from-violet-400 to-fuchsia-500' },
    { label: 'Kept as candidates', value: r.kept.length, note: `${small} too small · ${large} too large rejected`, color: 'from-lime-300 to-emerald-400' },
  ];
  const max = Math.max(1, ...rows.map((x) => x.value));
  return (
    <div>
      <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
        <Filter className="h-5 w-5 text-lime-300" /> Object funnel
      </h3>
      <div className="space-y-3.5">
        {rows.map((row, i) => (
          <div key={row.label}>
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="text-slate-200">{row.label}</span>
              <span className="font-display text-xl font-bold text-white">{row.value}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div className={`h-full rounded-full bg-gradient-to-r ${row.color}`} initial={{ width: 0 }} animate={{ width: `${(row.value / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.12 }} />
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{row.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
