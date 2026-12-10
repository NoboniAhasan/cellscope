import { motion } from 'framer-motion';
import { Activity, Hexagon, ScanLine } from 'lucide-react';

const CELLS: Array<[number, number, number, number, number, number]> = [
  [120, 110, 24, 19, 20, 0.1],
  [215, 80, 20, 17, 70, 0.3],
  [290, 150, 26, 20, 140, 0.5],
  [95, 220, 21, 18, 100, 0.7],
  [190, 195, 28, 22, 30, 0.9],
  [275, 265, 22, 18, 160, 1.1],
  [150, 310, 24, 19, 60, 1.3],
  [235, 335, 18, 15, 10, 1.5],
  [330, 225, 16, 13, 120, 1.7],
  [60, 140, 14, 12, 40, 1.9],
  [330, 90, 15, 13, 80, 2.1],
  [60, 300, 15, 12, 150, 2.3],
];

export function HeroScope() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[460px]">
      <div className="absolute inset-4 animate-pulseGlow rounded-full bg-gradient-to-tr from-cyan-500/30 via-violet-500/25 to-pink-500/20 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="glass-strong gradient-border relative h-full w-full !rounded-full p-4"
      >
        <svg viewBox="0 0 400 400" className="h-full w-full">
          <defs>
            <clipPath id="fov">
              <circle cx="200" cy="200" r="190" />
            </clipPath>
            <radialGradient id="field" cx="50%" cy="45%" r="65%">
              <stop offset="0" stopColor="#0f1d3a" />
              <stop offset="1" stopColor="#04060e" />
            </radialGradient>
            <radialGradient id="cell" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#a5f3fc" />
              <stop offset=".6" stopColor="#38bdf8" stopOpacity=".85" />
              <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="scan" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#22d3ee" stopOpacity="0" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity=".55" />
            </linearGradient>
          </defs>
          <g clipPath="url(#fov)">
            <rect width="400" height="400" fill="url(#field)" />
            {CELLS.map(([x, y, rx, ry, rot, d], i) => (
              <g key={i} className="animate-drift" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}>
                <ellipse cx={x} cy={y} rx={rx * 1.35} ry={ry * 1.35} fill="url(#cell)" transform={`rotate(${rot} ${x} ${y})`} />
                <ellipse
                  cx={x}
                  cy={y}
                  rx={rx * 1.08}
                  ry={ry * 1.08}
                  fill="none"
                  stroke="#ff4d6d"
                  strokeWidth="1.8"
                  strokeDasharray="220"
                  strokeDashoffset="220"
                  className="animate-dash"
                  style={{ animationDelay: `${0.6 + d}s`, filter: 'drop-shadow(0 0 4px rgba(255,77,109,.8))' }}
                  transform={`rotate(${rot} ${x} ${y})`}
                />
              </g>
            ))}
            <motion.rect
              x="0"
              width="400"
              height="70"
              fill="url(#scan)"
              initial={{ y: -80 }}
              animate={{ y: [-80, 400] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: 'linear' }}
            />
            <circle cx="200" cy="200" r="190" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="2" />
          </g>
        </svg>
      </motion.div>

      <FloatingChip className="-left-2 top-10" delay={0.2} icon={<Hexagon className="h-3.5 w-3.5 text-cyan-300" />}>
        12 candidate cells
      </FloatingChip>
      <FloatingChip className="-right-3 top-1/3" delay={0.6} icon={<Activity className="h-3.5 w-3.5 text-pink-300" />}>
        Circularity 0.91
      </FloatingChip>
      <FloatingChip className="bottom-8 left-2" delay={1} icon={<ScanLine className="h-3.5 w-3.5 text-amber-300" />}>
        v2 · corrected
      </FloatingChip>
    </div>
  );
}

function FloatingChip({
  children,
  icon,
  className,
  delay,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  className: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: [0, -8, 0] }}
      transition={{ opacity: { delay: 1 + delay }, y: { duration: 4 + delay, repeat: Infinity, ease: 'easeInOut', delay } }}
      className={`glass-pill absolute flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white shadow-lg ${className}`}
    >
      {icon}
      {children}
    </motion.div>
  );
}
