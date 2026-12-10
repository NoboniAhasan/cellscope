import { motion } from 'framer-motion';
import { Clock3, FlaskConical, Images, ScanSearch } from 'lucide-react';
import { CountUp } from '../../components/ui/CountUp';
import { GlassCard } from '../../components/ui/GlassCard';
import type { Experiment } from '../../types';

export function StatsRow({ experiments }: { experiments: Experiment[] }) {
  const stats = [
    { label: 'Experiments', value: experiments.length, icon: FlaskConical, tone: 'text-cyan-300 bg-cyan-400/15' },
    { label: 'Images', value: experiments.reduce((s, e) => s + e.files.length, 0), icon: Images, tone: 'text-violet-300 bg-violet-400/15' },
    { label: 'Analysed', value: experiments.filter((e) => e.latestRunId).length, icon: ScanSearch, tone: 'text-pink-300 bg-pink-400/15' },
    { label: 'Pending reviews', value: experiments.filter((e) => e.reviewStatus === 'pending').length, icon: Clock3, tone: 'text-amber-300 bg-amber-400/15' },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((s, i) => (
        <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
          <GlassCard className="flex items-center gap-4 p-5">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${s.tone}`}>
              <s.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-white">
                <CountUp value={s.value} />
              </p>
              <p className="text-xs uppercase tracking-wider text-slate-400">{s.label}</p>
            </div>
          </GlassCard>
        </motion.div>
      ))}
    </div>
  );
}
