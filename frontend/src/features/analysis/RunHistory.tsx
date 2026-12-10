import { Link } from 'react-router-dom';
import { ChevronRight, GitBranch, Sparkles } from 'lucide-react';
import { Badge, DemoBadge } from '../../components/ui/Badge';
import { cn } from '../../lib/cn';
import { timeAgo } from '../../lib/format';
import type { AnalysisRun } from '../../types';

/** Version history list: v1 automated, v2 corrected, … Each links to its results. */
export function RunHistory({
  runs,
  experimentId,
  currentRunId,
}: {
  runs: AnalysisRun[];
  experimentId: number;
  currentRunId?: number;
}) {
  if (!runs.length) {
    return <p className="rounded-xl border border-dashed border-white/12 px-4 py-6 text-center text-sm text-slate-500">No analyses yet. Upload an image and run one.</p>;
  }
  return (
    <ol className="relative space-y-2 pl-5 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-gradient-to-b before:from-cyan-400/60 before:to-violet-400/10">
      {[...runs].reverse().map((r) => (
        <li key={r.id} className="relative">
          <span className={cn('absolute -left-5 top-4 h-3.5 w-3.5 rounded-full border-2 border-ink-900', r.kind === 'corrected' ? 'bg-pink-400' : 'bg-cyan-400', r.id === currentRunId && 'shadow-[0_0_14px_3px_rgba(34,211,238,0.7)]')} />
          <Link
            to={`/experiments/${experimentId}/runs/${r.id}`}
            className={cn(
              'group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-all hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.08]',
              r.id === currentRunId ? 'border-cyan-300/40 bg-cyan-400/10' : 'border-white/10 bg-white/[0.04]',
            )}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-display font-semibold text-white">v{r.version}</span>
                <Badge tone={r.kind === 'corrected' ? 'pink' : 'cyan'} icon={r.kind === 'corrected' ? <GitBranch className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}>
                  {r.kind}
                </Badge>
                <DemoBadge />
              </div>
              <p className="mt-1 truncate text-xs text-slate-400">
                {r.objectCount} candidate objects · {timeAgo(r.createdAt)}
                {r.changeNote ? ` · ${r.changeNote}` : ''}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-white" />
          </Link>
        </li>
      ))}
    </ol>
  );
}
