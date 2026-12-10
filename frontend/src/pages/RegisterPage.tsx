import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Lock, Mail, Microscope, ScanSearch, UserRound } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { GlassCard } from '../components/ui/GlassCard';
import { useAuth } from '../hooks/useAuth';
import { homeFor } from '../routes/ProtectedRoute';
import { errorMessage } from '../services/errors';
import { cn } from '../lib/cn';

export const registerSchema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().min(1, 'Enter your email').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['researcher', 'reviewer']),
});
type Values = z.infer<typeof registerSchema>;

const ROLES = [
  { id: 'researcher' as const, title: 'Researcher', text: 'Upload images, run analyses, correct results and request reviews.', icon: Microscope },
  { id: 'reviewer' as const, title: 'Reviewer', text: 'Inspect assigned analyses, comment, suggest changes and approve.', icon: ScanSearch },
];

export default function RegisterPage() {
  const { user, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(registerSchema), defaultValues: { role: 'researcher' } });
  const role = watch('role');

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (v: Values) => {
    setError('');
    try {
      const u = await signUp(v);
      navigate(homeFor(u.role), { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="mx-auto max-w-xl py-6">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard strong className="gradient-border p-8">
          <h1 className="text-2xl font-semibold">Create your account</h1>
          <p className="mt-1 text-sm text-slate-400">Choose how you’ll use CellScope.</p>

          <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4" noValidate>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Role">
              {ROLES.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  role="radio"
                  aria-checked={role === r.id}
                  onClick={() => setValue('role', r.id)}
                  className={cn(
                    'rounded-2xl border p-4 text-left transition-all duration-300',
                    role === r.id
                      ? 'border-cyan-300/60 bg-cyan-400/10 shadow-[0_0_30px_-8px_rgba(34,211,238,0.6)]'
                      : 'border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]',
                  )}
                >
                  <r.icon className={cn('mb-2 h-6 w-6', role === r.id ? 'text-cyan-300' : 'text-slate-400')} />
                  <p className="font-medium text-white">{r.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{r.text}</p>
                </button>
              ))}
            </div>

            <Field label="Full name" autoComplete="name" placeholder="Your name" icon={<UserRound className="h-4 w-4" />} error={errors.name?.message} {...register('name')} />
            <Field label="Email" type="email" autoComplete="email" placeholder="you@lab.edu" icon={<Mail className="h-4 w-4" />} error={errors.email?.message} {...register('email')} />
            <Field label="Password" type="password" autoComplete="new-password" placeholder="At least 6 characters" icon={<Lock className="h-4 w-4" />} error={errors.password?.message} {...register('password')} />

            {error && (
              <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-cyan-300 hover:text-cyan-200">
              Sign in
            </Link>
          </p>
        </GlassCard>
      </motion.div>
    </div>
  );
}
