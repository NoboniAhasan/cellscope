import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Loader2, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';
import { GlassCard } from './GlassCard';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} />;
}

export function FullSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-slate-400">
      <div className="relative">
        <div className="absolute inset-0 animate-pulseGlow rounded-full bg-cyan-400/30 blur-xl" />
        <Loader2 className="relative h-9 w-9 animate-spin text-cyan-300" />
      </div>
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('glass flex flex-col items-center px-6 py-14 text-center', className)}
    >
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-violet-500/20 text-cyan-200 shadow-[0_0_40px_-8px_rgba(34,211,238,0.6)]">
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </motion.div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <GlassCard className="flex flex-col items-center gap-3 px-6 py-10 text-center" spotlight={false}>
      <AlertTriangle className="h-8 w-8 text-rose-300" />
      <p className="max-w-md text-sm text-slate-300">{message}</p>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </GlassCard>
  );
}

export function AccessDenied({ message }: { message?: string }) {
  return (
    <EmptyState
      icon={<ShieldAlert className="h-8 w-8 text-rose-300" />}
      title="Access denied"
      description={message ?? 'You do not have permission to view this page.'}
    />
  );
}
