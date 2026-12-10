import { motion } from 'framer-motion';
import { ScanEye } from 'lucide-react';
import { Skeleton } from '../../components/ui/Feedback';
import { cn } from '../../lib/cn';
import type { QualityReport } from '../../types';
import { QualityWarnings } from './QualityWarnings';

const tone = (v: number) => (v >= 75 ? ['#34d399', 'from-emerald-400 to-teal-400'] : v >= 50 ? ['#fbbf24', 'from-amber-300 to-orange-400'] : ['#fb7185', 'from-rose-400 to-pink-500']);

export function QualityScorecard({ report, loading }: { report?: QualityReport; loading?: boolean }) {
  if (loading || !report) return <div className="grid gap-4 sm:grid-cols-[auto_1fr]"><Skeleton className="h-32 w-32 !rounded-full" /><Skeleton className="h-32" /></div>;
  const R = 52;
  const C = 2 * Math.PI * R;
  const [color] = tone(report.score);
  const verdict = report.score >= 75 ? 'Great for analysis' : report.score >= 50 ? 'Usable — check results' : 'Challenging image';
  return (
    <div>
      <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        <div className="relative mx-auto h-32 w-32">
          <svg viewBox="0 0 120 120" className="-rotate-90">
            <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
            <motion.circle cx="60" cy="60" r={R} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - report.score / 100) }} transition={{ duration: 1.2, ease: 'easeOut' }} style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-bold text-white">{report.score}</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-500">quality</span>
          </div>
        </div>
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm font-medium text-white"><ScanEye className="h-4 w-4 text-cyan-300" /> {verdict}</p>
          {report.metrics.map((m) => (
            <div key={m.key} title={m.detail}>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">{m.label}</span><span className="font-mono tabular-nums text-slate-400">{m.value}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div className={cn('h-full rounded-full bg-gradient-to-r', tone(m.value)[1])} initial={{ width: 0 }} animate={{ width: `${m.value}%` }} transition={{ duration: 0.9 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <QualityWarnings warnings={report.warnings} emptyText="No warnings — this image looks well suited to automated analysis." />
      </div>
    </div>
  );
}
