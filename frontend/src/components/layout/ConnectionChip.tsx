import { useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { cn } from '../../lib/cn';

/** Shows whether the UI is on the in-browser demo layer or talking to the real backend. */
export function ConnectionChip({ variant = 'pill' }: { variant?: 'pill' | 'card' }) {
  const q = useQuery({ queryKey: ['health'], queryFn: () => api.health(), refetchInterval: 20_000, retry: false });
  const h = q.data;
  const state = q.isError || (h && !h.ok) ? 'offline' : h?.mode === 'live' ? 'live' : 'demo';
  const meta = {
    demo: { dot: 'bg-amber-300 shadow-[0_0_10px_#fbbf24]', label: 'Demo mode', text: 'In-browser data · backend not connected' },
    live: { dot: 'bg-emerald-300 shadow-[0_0_10px_#34d399]', label: 'Live API', text: h?.message ?? 'Connected to the CellScope backend' },
    offline: { dot: 'bg-rose-400 shadow-[0_0_10px_#fb7185]', label: 'API offline', text: 'Cannot reach the backend — check it is running' },
  }[state];

  if (variant === 'card') {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
        <p className="flex items-center gap-2 text-xs font-semibold text-white">
          <span className={cn('h-2 w-2 animate-pulse rounded-full', meta.dot)} />
          {meta.label}
          {h?.version && <span className="font-normal text-slate-500">v{h.version}</span>}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-slate-500">{meta.text}</p>
      </div>
    );
  }
  return (
    <span title={meta.text} className="glass-pill hidden items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-200 md:flex">
      <span className={cn('h-2 w-2 animate-pulse rounded-full', meta.dot)} />
      {meta.label}
    </span>
  );
}
