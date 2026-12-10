import { useEffect, useRef } from 'react';

/** Aurora orbs + grid + a soft glow that follows the cursor. */
export function Background() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        glow.current?.style.setProperty('transform', `translate3d(${e.clientX - 260}px, ${e.clientY - 260}px, 0)`);
      });
    };
    window.addEventListener('pointermove', move);
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.07),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(139,92,246,0.09),transparent_55%)]" />
      <div className="absolute -left-40 -top-40 h-[34rem] w-[34rem] animate-float rounded-full bg-cyan-500/25 blur-[120px]" />
      <div className="absolute -right-32 top-1/4 h-[32rem] w-[32rem] animate-floatAlt rounded-full bg-violet-600/25 blur-[130px]" />
      <div className="absolute -bottom-48 left-1/4 h-[30rem] w-[30rem] animate-float rounded-full bg-pink-500/15 blur-[120px]" />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />
      <div
        ref={glow}
        className="absolute left-0 top-0 h-[520px] w-[520px] rounded-full opacity-60 transition-transform duration-300 ease-out"
        style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.10), transparent 65%)', willChange: 'transform' }}
      />
    </div>
  );
}
