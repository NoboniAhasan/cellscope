import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { cn } from '../../lib/cn';
import { fmt } from '../../lib/format';
import type { CellMeasurement } from '../../types';

type SortKey = 'id' | 'area' | 'perimeter' | 'circularity';

export function MeasurementsTable({
  rows,
  selectedId,
  onSelect,
}: {
  rows: CellMeasurement[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  const [key, setKey] = useState<SortKey>('id');
  const [asc, setAsc] = useState(true);
  const sel = useRef<HTMLTableRowElement>(null);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => (asc ? 1 : -1) * (key === 'id' ? a.id - b.id : a[key] - b[key])),
    [rows, key, asc],
  );

  useEffect(() => {
    sel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  const head = (k: SortKey, label: string, className = '') => (
    <th className={cn('px-3 py-2.5 text-left font-medium', className)}>
      <button
        onClick={() => {
          if (k === key) setAsc(!asc);
          else {
            setKey(k);
            setAsc(true);
          }
        }}
        className="inline-flex items-center gap-1 uppercase tracking-wider transition hover:text-white"
      >
        {label}
        {k === key ? asc ? <ArrowUp className="h-3 w-3 text-cyan-300" /> : <ArrowDown className="h-3 w-3 text-cyan-300" /> : <ChevronsUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div className="max-h-[26rem] overflow-auto rounded-xl border border-white/10">
      <table className="w-full min-w-[520px] text-sm">
        <thead className="sticky top-0 z-10 bg-ink-800/95 text-[11px] text-slate-400 backdrop-blur-md">
          <tr>
            {head('id', 'ID')}
            {head('area', 'Area px²')}
            {head('perimeter', 'Perim. px')}
            {head('circularity', 'Circ.')}
            <th className="px-3 py-2.5 text-left font-medium uppercase tracking-wider">Centroid</th>
            <th className="px-3 py-2.5 text-left font-medium uppercase tracking-wider">BBox w×h</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((m) => {
            const active = m.id === selectedId;
            return (
              <tr
                key={m.id}
                ref={active ? sel : undefined}
                onClick={() => onSelect(m.id)}
                aria-selected={active}
                className={cn(
                  'cursor-pointer border-t border-white/[0.05] transition-colors',
                  active ? 'bg-cyan-400/15 text-white' : 'hover:bg-white/[0.06]',
                )}
              >
                <td className="px-3 py-2 font-mono text-xs">
                  <span className="flex items-center gap-2">
                    {m.id > 0 ? m.id : 'new'}
                    {m.source !== 'automated' && <Badge tone="green">{m.source}</Badge>}
                  </span>
                </td>
                <td className="px-3 py-2 tabular-nums">{fmt(m.area, 0)}</td>
                <td className="px-3 py-2 tabular-nums">{fmt(m.perimeter, 1)}</td>
                <td className="px-3 py-2 tabular-nums">{m.circularity.toFixed(3)}</td>
                <td className="px-3 py-2 tabular-nums text-slate-400">
                  {fmt(m.centroid.x, 0)}, {fmt(m.centroid.y, 0)}
                </td>
                <td className="px-3 py-2 tabular-nums text-slate-400">
                  {fmt(m.bbox.width, 0)}×{fmt(m.bbox.height, 0)}
                </td>
              </tr>
            );
          })}
          {!sorted.length && (
            <tr>
              <td colSpan={6} className="px-3 py-10 text-center text-slate-500">
                No objects to show.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
