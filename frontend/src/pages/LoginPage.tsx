import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Lock, Mail, Microscope, UserRound, Wand2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { GlassCard } from '../components/ui/GlassCard';
import { useAuth } from '../hooks/useAuth';
import { homeFor } from '../routes/ProtectedRoute';
import { DEMO_RESEARCHER, DEMO_REVIEWER } from '../services/mock/db';
import { errorMessage } from '../services/errors';

export const loginSchema = z.object({
  email: z.string().min(1, 'Enter your email').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});
type Values = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from;
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(loginSchema) });

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (v: Values) => {
    setError('');
    try {
      const u = await login(v.email, v.password);
      navigate(from ?? homeFor(u.role), { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const demo = (c: { email: string; password: string }) => submit(c);

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 py-6 lg:grid-cols-[1fr_1.05fr]">
      <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} className="hidden lg:block">
        <h1 className="font-display text-4xl font-bold leading-tight">
          Welcome back to <span className="gradient-text">CellScope</span>
        </h1>
        <p className="mt-4 max-w-sm text-slate-400">
          Pick up where you left off — your experiments, versions and reviews are waiting.
        </p>
        <div className="mt-8 space-y-3">
          {['Analyse images with smart presets', 'Correct detections with full version history', 'Collaborate with reviewers'].map((t, i) => (
            <motion.div
              key={t}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
              className="glass-pill flex w-fit items-center gap-3 px-4 py-2.5 text-sm text-slate-200"
            >
              <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
              {t}
            </motion.div>
          ))}
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <GlassCard strong className="gradient-border p-8">
          <h2 className="text-2xl font-semibold">Sign in</h2>
          <p className="mt-1 text-sm text-slate-400">Use your account, or jump in with a demo.</p>

          <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
            <Field label="Email" type="email" autoComplete="email" placeholder="you@lab.edu" icon={<Mail className="h-4 w-4" />} error={errors.email?.message} {...register('email')} />
            <Field label="Password" type="password" autoComplete="current-password" placeholder="••••••••" icon={<Lock className="h-4 w-4" />} error={errors.password?.message} {...register('password')} />
            {error && (
              <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
                {error}
              </motion.p>
            )}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-slate-500">
            <span className="h-px flex-1 bg-white/10" /> demo accounts <span className="h-px flex-1 bg-white/10" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button type="button" icon={<Microscope className="h-4 w-4" />} onClick={() => demo(DEMO_RESEARCHER)}>
              Researcher demo
            </Button>
            <Button type="button" icon={<UserRound className="h-4 w-4" />} onClick={() => demo(DEMO_REVIEWER)}>
              Reviewer demo
            </Button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <Wand2 className="h-3.5 w-3.5" /> Demo data lives only in this browser.
          </p>

          <p className="mt-6 text-center text-sm text-slate-400">
            New here?{' '}
            <Link to="/register" className="font-medium text-cyan-300 hover:text-cyan-200">
              Create an account
            </Link>
          </p>
        </GlassCard>
      </motion.div>
    </div>
  );
}
