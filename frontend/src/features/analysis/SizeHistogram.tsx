import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { histogram } from '../../lib/geometry';

export const chartTooltip = {
  contentStyle: {
    background: 'rgba(13,19,36,0.88)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 12,
    backdropFilter: 'blur(12px)',
    color: '#e2e8f0',
    fontSize: 12,
  },
  cursor: { fill: 'rgba(255,255,255,0.06)' },
  labelStyle: { color: '#94a3b8' },
};

export function SizeHistogram({
  areas,
  minFilter,
  onFilterChange,
  maxArea,
  total,
}: {
  areas: number[];
  minFilter: number;
  onFilterChange: (v: number) => void;
  maxArea: number;
  total: number;
}) {
  const bins = useMemo(() => histogram(areas, 14), [areas]);
  return (
    <div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bins} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="hist" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.7} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
            <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip {...chartTooltip} formatter={(v: number) => [v, 'objects']} labelFormatter={(l) => `≈ ${l} px²`} />
            <Bar dataKey="count" radius={[6, 6, 0, 0]} animationDuration={900}>
              {bins.map((_, i) => (
                <Cell key={i} fill="url(#hist)" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <label htmlFor="minfilter" className="font-medium uppercase tracking-wider text-slate-400">
            Min-area display filter
          </label>
          <span className="tabular-nums text-cyan-200">
            ≥ {Math.round(minFilter)} px² · showing {areas.length} of {total}
          </span>
        </div>
        <input
          id="minfilter"
          type="range"
          className="range"
          min={0}
          max={Math.max(1, Math.round(maxArea))}
          step={1}
          value={minFilter}
          onChange={(e) => onFilterChange(Number(e.target.value))}
        />
        <p className="mt-2 text-[11px] text-slate-500">Display only — hidden objects stay stored and are still included in CSV exports.</p>
      </div>
    </div>
  );
}
