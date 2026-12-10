import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, Plus, Sparkles, Workflow } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/Button';
import { GlassCard } from '../components/ui/GlassCard';
import { ActivityFeed } from '../features/dashboard/ActivityFeed';
import { ExperimentCard, ReviewStatusBadge } from '../features/dashboard/ExperimentCard';
import { GettingStarted } from '../features/dashboard/GettingStarted';
import { StatsRow } from '../features/dashboard/StatsRow';
import { useAuth } from '../hooks/useAuth';
import { useAllRuns, useAssignedReviews, useExperiments } from '../hooks/queries';
import { STAGES } from '../lib/pipelineInfo';
import { timeAgo } from '../lib/format';
import { api } from '../services/api';
import { errorMessage } from '../services/errors';

export default function DashboardPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const exps = useExperiments('');
  const allRuns = useAllRuns();
  const reviews = useAssignedReviews();
  const activity = useQuery({ queryKey: ['activity', 'all'], queryFn: () => api.getActivity() });
  const sample = useMutation({
    mutationFn: () => api.loadSampleData(),
    onSuccess: (n) => {
      qc.invalidateQueries();
      toast.success(n ? `Loaded ${n} sample experiment${n > 1 ? 's' : ''}` : 'Sample experiments are already loaded');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const firstName = user?.name.replace(/^(Dr\.|Prof\.)\s*/i, '').split(' ')[0];
  const runs = (allRuns.data ?? []).flatMap((g) => g.runs);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-cyan-300/80">Researcher workspace</motion.p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            {greet}, <span className="gradient-text">{firstName}</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button icon={<Sparkles className="h-4 w-4" />} loading={sample.isPending} onClick={() => sample.mutate()}>Load sample data</Button>
          <Link to="/experiments?new=1"><Button variant="primary" icon={<Plus className="h-4 w-4" />}>New experiment</Button></Link>
        </div>
      </div>

      <StatsRow experiments={exps.data ?? []} />

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <GlassCard className="p-6" spotlight={false}>
          <GettingStarted experiments={exps.data ?? []} runs={runs} />
        </GlassCard>

        <div className="space-y-6">
          <GlassCard strong className="gradient-border relative overflow-hidden p-6">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/30 blur-3xl" />
            <p className="relative text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300">New · Pipeline Lab</p>
            <h3 className="relative mt-1 font-display text-xl font-semibold">See all nine processing steps</h3>
            <p className="relative mt-1 text-sm text-slate-400">Step through grayscale, blur, threshold, morphology, watershed and more — with live controls.</p>
            <div className="relative mt-4 flex items-center gap-1.5">
              {STAGES.map((s, i) => (
                <motion.span key={s.id} title={s.short} className="h-2 flex-1 rounded-full bg-white/10" animate={{ backgroundColor: ['rgba(255,255,255,0.1)', 'rgba(34,211,238,0.9)', 'rgba(255,255,255,0.1)'] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.22 }} />
              ))}
            </div>
            <Link to="/lab" className="relative mt-5 inline-block"><Button variant="primary" icon={<Workflow className="h-4 w-4" />}>Open Pipeline Lab</Button></Link>
          </GlassCard>

          <GlassCard className="p-6" spotlight={false}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Review inbox</h3>
              <Link to="/reviews" className="flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200">All reviews <ArrowRight className="h-3 w-3" /></Link>
            </div>
            {reviews.data?.length ? (
              <ul className="space-y-2">
                {reviews.data.slice(0, 3).map((r) => (
                  <li key={r.id}>
                    <Link to={`/reviews/${r.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm transition hover:-translate-y-0.5 hover:border-white/25">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-white">{r.experimentTitle}</span>
                        <span className="text-xs text-slate-500">v{r.runVersion} → {r.reviewerName} · {timeAgo(r.assignedAt)}</span>
                      </span>
                      <ReviewStatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No reviews yet. Open an analysis and choose <b className="text-slate-400">Send for review</b>.</p>
            )}
          </GlassCard>
        </div>
      </div>

      {!!exps.data?.length && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Recent experiments</h2>
            <Link to="/experiments" className="flex items-center gap-1 text-sm text-cyan-300 hover:text-cyan-200">View all <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {exps.data.slice(0, 3).map((e, i) => <ExperimentCard key={e.id} experiment={e} index={i} onDelete={() => toast.info('Open the Experiments page to delete')} />)}
          </div>
        </section>
      )}

      <GlassCard className="p-6" spotlight={false}>
        <h2 className="mb-4 font-display text-xl font-semibold">Recent activity</h2>
        <ActivityFeed events={activity.data} loading={activity.isLoading} limit={8} showExperiment />
      </GlassCard>
    </div>
  );
}
