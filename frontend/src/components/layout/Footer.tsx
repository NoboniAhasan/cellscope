import { ShieldCheck } from 'lucide-react';
import { LogoMark } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-ink-950/40 py-6 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 text-xs text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <LogoMark size={20} />
          <span>CellScope · Software Engineering Lab project</span>
        </div>
        <p className="flex items-center gap-1.5 text-center">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-300/70" />
          For educational/research use. Not for medical diagnosis. Objects are candidate cells and may contain errors.
        </p>
      </div>
    </footer>
  );
}
