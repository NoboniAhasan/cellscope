import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'glass' | 'ghost' | 'danger' | 'success';
type Size = 'sm' | 'md' | 'lg';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-[linear-gradient(110deg,#22d3ee,#8b5cf6_55%,#f472b6)] bg-[length:200%_auto] text-white shadow-[0_8px_30px_-8px_rgba(139,92,246,0.7)] hover:bg-right hover:shadow-[0_10px_40px_-6px_rgba(34,211,238,0.6)] hover:-translate-y-0.5',
  glass:
    'bg-white/[0.07] text-slate-100 border border-white/12 backdrop-blur-md hover:bg-white/[0.13] hover:border-white/25 hover:-translate-y-0.5',
  ghost: 'text-slate-300 hover:bg-white/[0.08] hover:text-white',
  danger:
    'bg-rose-500/15 text-rose-200 border border-rose-400/30 hover:bg-rose-500/25 hover:shadow-[0_0_30px_-8px_rgba(244,63,94,0.7)]',
  success:
    'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30 hover:bg-emerald-500/25 hover:shadow-[0_0_30px_-8px_rgba(16,185,129,0.7)]',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-2xl',
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'glass', size = 'md', loading, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-all duration-300 active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});
