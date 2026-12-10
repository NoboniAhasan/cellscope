import { NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, FileText, FlaskConical, GitCompareArrows, Keyboard, LayoutDashboard, MessagesSquare, Workflow, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useAssignedReviews } from '../../hooks/queries';
import { api } from '../../services/api';
import { cn } from '../../lib/cn';
import { ConnectionChip } from './ConnectionChip';
import { Logo } from './Logo';

interface Item {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
  end?: boolean;
}

export function Sidebar({ open, onClose, onShortcuts }: { open: boolean; onClose: () => void; onShortcuts: () => void }) {
  const { user } = useAuth();
  const reviews = useAssignedReviews();
  const exps = useQuery({ queryKey: ['experiments', ''], queryFn: () => api.listExperiments({ search: '' }), enabled: user?.role === 'researcher' });
  if (!user) return null;
  const pending = (reviews.data ?? []).filter((r) => r.status === 'pending').length;

  const groups: Array<{ title: string; items: Item[] }> =
    user.role === 'researcher'
      ? [
          {
            title: 'Workspace',
            items: [
              { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { to: '/experiments', label: 'Experiments', icon: FlaskConical, badge: exps.data?.length },
              { to: '/compare', label: 'Compare', icon: GitCompareArrows },
              { to: '/reports', label: 'Reports', icon: FileText },
              { to: '/reviews', label: 'Reviews', icon: MessagesSquare, badge: pending || undefined },
            ],
          },
          { title: 'Explore', items: [{ to: '/lab', label: 'Pipeline Lab', icon: Workflow }, { to: '/project', label: 'Project hub', icon: BookOpen }] },
        ]
      : [
          { title: 'Workspace', items: [{ to: '/reviews', label: 'Assigned reviews', icon: MessagesSquare, badge: pending || undefined }] },
          { title: 'Explore', items: [{ to: '/lab', label: 'Pipeline Lab', icon: Workflow }, { to: '/project', label: 'Project hub', icon: BookOpen }] },
        ];

  const body = (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-center justify-between px-2 pb-5 pt-1">
        <Logo to={user.role === 'reviewer' ? '/reviews' : '/dashboard'} />
        <button onClick={onClose} aria-label="Close menu" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden">
          <X className="h-4 w-4" />
        </button>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{g.title}</p>
            <ul className="space-y-1">
              {g.items.map((it) => (
                <li key={it.to}>
                  <NavLink to={it.to} onClick={onClose} className="relative block rounded-xl px-3 py-2.5 text-sm font-medium">
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span layoutId="side-pill" className="absolute inset-0 rounded-xl border border-white/10 bg-gradient-to-r from-cyan-400/15 to-violet-500/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_24px_-8px_rgba(34,211,238,0.6)]" transition={{ type: 'spring', damping: 28, stiffness: 340 }} />
                        )}
                        {isActive && <motion.span layoutId="side-bar" className="absolute -left-4 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-violet-400" />}
                        <span className={cn('relative flex items-center gap-3 transition-colors', isActive ? 'text-white' : 'text-slate-400 group-hover:text-white hover:text-white')}>
                          <it.icon className={cn('h-[18px] w-[18px]', isActive && 'text-cyan-300')} />
                          {it.label}
                          {it.badge ? <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[11px] tabular-nums text-slate-200">{it.badge}</span> : null}
                        </span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-4 space-y-3">
        <ConnectionChip variant="card" />
        <button onClick={onShortcuts} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-400 transition hover:bg-white/[0.06] hover:text-white">
          <Keyboard className="h-4 w-4" /> Keyboard shortcuts <span className="kbd ml-auto">?</span>
        </button>
        <button
          onClick={async () => {
            if (!window.confirm('Reset all demo data in this browser? Experiments, images and reviews will be erased.')) return;
            await api.resetDemoData();
            window.location.assign('/');
          }}
          className="w-full rounded-xl px-3 py-2 text-left text-xs text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          Reset demo data…
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="glass-strong fixed bottom-3 left-3 top-3 z-30 hidden w-[16rem] !rounded-3xl lg:block">{body}</aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-[45] bg-ink-950/60 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
            <motion.aside initial={{ x: '-110%' }} animate={{ x: 0 }} exit={{ x: '-110%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="glass-strong fixed bottom-3 left-3 top-3 z-[46] w-[16rem] !rounded-3xl lg:hidden">
              {body}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
