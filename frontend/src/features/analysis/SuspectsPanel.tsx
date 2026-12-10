import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ScanHeart, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { FLAG_INFO, healthSummary, type ObjectQuality } from '../../lib/confidence';
import { cn } from '../../lib/cn';

const LEVEL = {
  good: 'bg-emerald-400',
  review: 'bg-amber-400',
  suspect: 'bg-rose-500',
} as const;

/** "Segmentation Doctor": explains which detections look unreliable and why. */
export function SuspectsPanel({
  quality,
  selectedId,
  onSelect,
  canDelete,
  onDelete,
}: {
  quality: Map<number, ObjectQuality>;
  selectedId: number | null;
  onSelect: (id: number) => void;
  canDelete: boolean;
  onDelete: (id: number) => void;
}) {
  const [all, setAll] = useState(false);
  const h = useMemo(() => healthSummary(quality), [quality]);
  const flagged = useMemo(() => [...quality.values()].filter((q) => q.level !== 'good').sort((a, b) => a.score - b.score), [quality]);
  const shown = all ? flagged : flagged.slice(0, 5);
  const R = 30;
  const C = 2 * Math.PI * R;
  const tone = h.score >= 85 ? '#34d399' : h.score >= 65 ? '#fbbf24' : '#fb7185';

  return (
    <div>
      <div className="mb-4 flex items-center gap-4">
        <div className="relative h-[4.5rem] w-[4.5rem] shrink-0">
          <svg viewBox="0 0 72 72" className="-rotate-90">
            <circle cx="36" cy="36" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
            <motion.circle cx="36" cy="36" r={R} fill="none" stroke={tone} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - h.score / 100) }} transition={{ duration: 1 }} style={{ filter: `drop-shadow(0 0 6px ${tone})` }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display text-lg font-bold text-white">{h.total ? h.score : '—'}</span>
        </div>
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 font-display text-lg font-semibold"><ScanHeart className="h-5 w-5 text-pink-300" /> Segmentation Doctor</h3>
          <p className="text-xs text-slate-400">
            <span className="text-emerald-300">{h.good} confident</span> · <span className="text-amber-300">{h.review} to review</span> · <span className="text-rose-300">{h.suspect} suspect</span>
          </p>
        </div>
      </div>

      {flagged.length === 0 ? (
        <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-3.5 py-3 text-sm text-emerald-200">No suspicious detections — every outline looks consistent with its neighbours.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((q) => (
            <li key={q.id}>
              <div role="button" tabIndex={0} onClick={() => onSelect(q.id)} onKeyDown={(e) => e.key === 'Enter' && onSelect(q.id)} className={cn('cursor-pointer rounded-xl border px-3 py-2.5 transition hover:border-white/30', q.id === selectedId ? 'border-cyan-300/50 bg-cyan-400/10' : 'border-white/10 bg-white/[0.04]')}>
                <div className="flex items-center gap-2.5">
                  <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', LEVEL[q.level])} />
                  <span className="font-mono text-xs text-white">{q.id > 0 ? `#${q.id}` : 'new'}</span>
                  <span className="flex min-w-0 flex-1 flex-wrap gap-1">
                    {q.flags.map((f) => (
                      <span key={f} title={FLAG_INFO[f].hint} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-200">{FLAG_INFO[f].label}</span>
                    ))}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-400">{q.score}</span>
                  {canDelete && (
                    <button aria-label={`Delete object ${q.id}`} onClick={(e) => { e.stopPropagation(); onDelete(q.id); }} className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {flagged.length > 5 && (
        <Button size="sm" variant="ghost" className="mt-2" icon={<ChevronDown className={cn('h-3.5 w-3.5 transition', all && 'rotate-180')} />} onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${flagged.length}`}
        </Button>
      )}
      <p className="mt-3 text-[11px] leading-snug text-slate-500">Scores come from transparent rules (size vs. neighbours, roundness, edge contact) — a second opinion, not a verdict. Press <span className="kbd">N</span> to jump to the next suspect.</p>
    </div>
  );
}
