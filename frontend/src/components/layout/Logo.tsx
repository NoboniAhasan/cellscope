import { Link } from 'react-router-dom';

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden>
      <defs>
        <linearGradient id="lg" x1="6" y1="6" x2="58" y2="58">
          <stop stopColor="#22d3ee" />
          <stop offset=".55" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="22" stroke="url(#lg)" strokeWidth="5" />
      <circle cx="25" cy="28" r="6" fill="#22d3ee" opacity=".95" />
      <circle cx="38.5" cy="37" r="4.5" fill="#f472b6" opacity=".95" />
      <circle cx="36" cy="24" r="2.5" fill="#a78bfa" />
      <path d="M49 49l9 9" stroke="url(#lg)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="group flex items-center gap-2.5">
      <span className="transition-transform duration-500 group-hover:rotate-[20deg] group-hover:scale-110">
        <LogoMark />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight text-white">
        Cell<span className="gradient-text">Scope</span>
      </span>
    </Link>
  );
}
