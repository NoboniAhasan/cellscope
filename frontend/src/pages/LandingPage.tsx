import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bot, GitBranch, Microscope, MousePointerClick, ScanHeart, UsersRound, Workflow } from 'lucide-react';
import { STAGES } from '../lib/pipelineInfo';
import { HeroScope } from '../components/landing/HeroScope';
import { Button } from '../components/ui/Button';
import { GlassCard } from '../components/ui/GlassCard';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../hooks/useAuth';
import { homeFor } from '../routes/ProtectedRoute';

const FEATURES = [
  { icon: Workflow, title: 'Pipeline Lab', text: 'Watch all nine processing steps — grayscale, blur, threshold, watershed and more — with live controls and real intermediate images.', tone: 'from-cyan-400/30' },
  { icon: ScanHeart, title: 'Segmentation Doctor', text: 'Every outline gets a confidence score. Possible merges, debris and edge-cut cells are flagged — with the reason why.', tone: 'from-pink-400/30' },
  { icon: MousePointerClick, title: 'Interactive viewer', text: 'Zoom, pan, colour by metric, and click any outline for a “cell passport” with a radar fingerprint.', tone: 'from-violet-400/30' },
  { icon: GitBranch, title: 'Versioned corrections', text: 'Fix detections and every change becomes a new version. Diff any two versions with a reveal slider.', tone: 'from-amber-300/30' },
  { icon: UsersRound, title: 'Reviewer workflow', text: 'Send a version to a reviewer, collect object-level suggestions and comments, then approve or revise.', tone: 'from-emerald-400/30' },
  { icon: Bot, title: 'Bilingual AI guide', text: 'Ask what a warning or metric means in English or বাংলা — grounded in your analysis, with a methods paragraph ready for your paper.', tone: 'from-sky-400/30' },
];

const STEPS = ['Upload an image', 'Pick a preset & run', 'Inspect & correct', 'Review & export'];

export default function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="space-y-28">
      {/* hero */}
      <section className="grid items-center gap-12 pt-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-wrap gap-2">
            <Badge tone="cyan" icon={<Microscope className="h-3 w-3" />}>Microscopy image analysis</Badge>
            <Badge tone="slate">Educational &amp; research use</Badge>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.7 }}
            className="font-display text-5xl font-bold leading-[1.05] sm:text-6xl xl:text-7xl"
          >
            From microscope image to <span className="gradient-text">measurable cells</span>.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.7 }}
            className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400"
          >
            Upload an image, detect candidate cells, inspect every measurement, correct mistakes with full version
            history, and collaborate with reviewers — all in one beautifully simple workspace.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.7 }}
            className="mt-9 flex flex-wrap gap-3"
          >
            {user ? (
              <Link to={homeFor(user.role)}>
                <Button variant="primary" size="lg" icon={<ArrowRight className="h-5 w-5" />}>Open workspace</Button>
              </Link>
            ) : (
              <>
                <Link to="/register">
                  <Button variant="primary" size="lg" icon={<ArrowRight className="h-5 w-5" />}>Get started free</Button>
                </Link>
                <Link to="/lab">
                  <Button variant="glass" size="lg" icon={<Workflow className="h-5 w-5" />}>Explore the pipeline</Button>
                </Link>
              </>
            )}
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-500"
          >
            {['9-step transparent pipeline', 'CSV · PDF · annotated image', 'English + বাংলা guide'].map((t) => (
              <span key={t} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
                {t}
              </span>
            ))}
          </motion.div>
        </div>
        <HeroScope />
      </section>

      {/* pipeline teaser */}
      <section>
        <GlassCard strong className="gradient-border relative overflow-hidden p-8 sm:p-12" spotlight={false}>
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300/80">Nothing hidden</p>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">See <span className="gradient-text">every step</span> your image goes through</h2>
              <p className="mt-4 text-slate-400">Most tools hand you a number. CellScope shows its work: nine transparent stages from upload to measurement, each with the image it produced, the setting that shaped it and the OpenCV call behind it.</p>
              <Link to="/lab" className="mt-7 inline-block"><Button variant="primary" size="lg" icon={<ArrowRight className="h-5 w-5" />}>Open the Pipeline Lab</Button></Link>
            </div>
            <ol className="grid grid-cols-3 gap-2.5">
              {STAGES.map((s, i) => (
                <motion.li key={s.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
                  <motion.span className="font-display text-xl font-bold" animate={{ color: ['rgba(255,255,255,0.3)', 'rgba(103,232,249,1)', 'rgba(255,255,255,0.3)'] }} transition={{ duration: 2.7, repeat: Infinity, delay: i * 0.3 }}>{s.num}</motion.span>
                  <p className="mt-1 text-[13px] font-medium leading-tight text-white">{s.short}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </GlassCard>
      </section>

      {/* features */}
      <section>
        <SectionTitle eyebrow="Everything in one place" title="Built for the whole analysis workflow" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 3) * 0.08, duration: 0.55 }}
              whileHover={{ y: -6 }}
            >
              <GlassCard className="h-full p-6">
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.tone} to-white/5 text-white shadow-inner`}>
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.text}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section>
        <SectionTitle eyebrow="How it works" title="Four steps, no setup" />
        <div className="relative mt-12 grid gap-5 md:grid-cols-4">
          <div className="absolute left-[12%] right-[12%] top-9 hidden h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent md:block" />
          {STEPS.map((s, i) => (
            <motion.div
              key={s}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              className="relative text-center"
            >
              <div className="glass-strong relative mx-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center !rounded-full font-display text-2xl font-bold">
                <span className="gradient-text">{i + 1}</span>
              </div>
              <p className="mt-4 font-medium text-white">{s}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
      >
        <GlassCard strong className="gradient-border relative overflow-hidden px-6 py-14 text-center sm:px-16">
          <div className="absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-violet-500/25 blur-[90px]" />
          <h2 className="relative font-display text-3xl font-bold sm:text-4xl">Ready to see your cells?</h2>
          <p className="relative mx-auto mt-3 max-w-lg text-slate-400">
            Sign in with a one-click demo account and load sample images — no upload needed.
          </p>
          <div className="relative mt-8 flex justify-center gap-3">
            <Link to={user ? homeFor(user.role) : '/login'}>
              <Button variant="primary" size="lg" icon={<ArrowRight className="h-5 w-5" />}>
                {user ? 'Open workspace' : 'Try the demo'}
              </Button>
            </Link>
          </div>
        </GlassCard>
      </motion.section>
    </div>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300/80">{eyebrow}</p>
      <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{title}</h2>
    </div>
  );
}
