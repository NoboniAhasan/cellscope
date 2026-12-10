import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Menu, Search } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ConnectionChip } from './ConnectionChip';
import { Logo } from './Logo';
import { cn } from '../../lib/cn';

export function Navbar({ onMenu, onPalette }: { onMenu: () => void; onPalette: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className={cn('fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:px-6', user && 'lg:pl-[17.5rem]')}>
      <motion.nav
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 22, stiffness: 180 }}
        className="glass flex w-full max-w-7xl items-center justify-between gap-3 !rounded-full py-2 pl-3 pr-2.5 sm:pl-4"
      >
        <div className="flex items-center gap-2">
          {user && (
            <button onClick={onMenu} aria-label="Open menu" className="rounded-full p-2 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
          )}
          <div className={cn(user && 'lg:hidden')}>
            <Logo to={user ? (user.role === 'reviewer' ? '/reviews' : '/dashboard') : '/'} />
          </div>
          {!user && (
            <div className="ml-4 hidden items-center gap-1 md:flex">
              <Link to="/lab" className="rounded-full px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">Pipeline Lab</Link>
              <Link to="/project" className="rounded-full px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white">Project</Link>
            </div>
          )}
        </div>

        {user && (
          <button onClick={onPalette} className="glass-pill hidden min-w-[18rem] items-center gap-3 px-4 py-2 text-sm text-slate-400 transition hover:border-white/25 hover:text-slate-200 md:flex" aria-label="Open command palette">
            <Search className="h-4 w-4" /> Search or jump to…
            <span className="ml-auto flex gap-1"><kbd className="kbd">Ctrl</kbd><kbd className="kbd">K</kbd></span>
          </button>
        )}

        <div className="flex items-center gap-2">
          <ConnectionChip />
          {user ? (
            <>
              <button onClick={onPalette} aria-label="Search" className="rounded-full p-2 text-slate-300 hover:bg-white/10 hover:text-white md:hidden">
                <Search className="h-5 w-5" />
              </button>
              <div className="hidden items-center gap-2.5 pl-1 sm:flex">
                <div className="text-right leading-tight">
                  <p className="max-w-[10rem] truncate text-sm font-medium text-white">{user.name}</p>
                  <Badge tone={user.role === 'researcher' ? 'cyan' : 'violet'} className="mt-0.5 capitalize">{user.role}</Badge>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-sm font-bold text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.8)]">
                  {user.name.replace(/^(Dr\.|Prof\.)\s*/i, '').charAt(0).toUpperCase()}
                </div>
              </div>
              <Button variant="ghost" size="sm" icon={<LogOut className="h-4 w-4" />} onClick={() => { logout(); navigate('/'); }} aria-label="Log out">
                <span className="hidden xl:inline">Log out</span>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>Sign in</Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/register')}>Get started</Button>
            </>
          )}
        </div>
      </motion.nav>
    </header>
  );
}
