import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/cn';
import { Background } from './Background';
import { CommandPalette } from './CommandPalette';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { ShortcutsModal } from './ShortcutsModal';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const openShortcuts = useCallback(() => setShortcuts(true), []);

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (user) setPalette((v) => !v);
      } else if (e.key === '?' && !typing) {
        setShortcuts(true);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [user]);

  return (
    <div className="flex min-h-screen flex-col">
      <Background />
      <Navbar onMenu={() => setMenu(true)} onPalette={() => setPalette(true)} />
      <Sidebar open={menu} onClose={() => setMenu(false)} onShortcuts={openShortcuts} />
      <main className={cn('mx-auto w-full flex-1 px-4 pb-16 pt-28 sm:px-6', user ? 'max-w-[88rem] lg:pl-[17.75rem]' : 'max-w-7xl')}>
        <motion.div key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          <Outlet />
        </motion.div>
      </main>
      <div className={cn(user && 'lg:pl-[16.5rem]')}>
        <Footer />
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} onShortcuts={openShortcuts} />
      <ShortcutsModal open={shortcuts} onClose={() => setShortcuts(false)} />
    </div>
  );
}
