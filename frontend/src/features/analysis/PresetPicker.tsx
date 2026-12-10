import { motion } from 'framer-motion';
import { Check, Moon, Sparkles, SunMedium } from 'lucide-react';
import { PRESET_LIST } from '../../lib/presets';
import { cn } from '../../lib/cn';
import type { PresetId } from '../../types';

const ICONS = { fluorescence: Sparkles, dark_stained: Moon, low_contrast: SunMedium } as const;

/** "Cell type" presets. `list` = compact vertical layout for the settings sidebar. */
export function PresetPicker({ value, onChange, list }: { value: PresetId; onChange: (p: PresetId) => void; list?: boolean }) {
  return (
    <div className={list ? 'grid gap-2' : 'grid gap-3 sm:grid-cols-3'} role="radiogroup" aria-label="Analysis preset">
      {PRESET_LIST.map((p) => {
        const active = p.id === value;
        const Icon = ICONS[p.id];
        return (
          <motion.button
            type="button"
            key={p.id}
            role="radio"
            aria-checked={active}
            whileHover={{ y: list ? -2 : -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onChange(p.id)}
            className={cn(
              'relative overflow-hidden rounded-2xl border text-left transition-all duration-300',
              list ? 'p-3' : 'p-4',
              active ? 'border-white/40 bg-white/[0.1] shadow-[0_0_40px_-10px_rgba(139,92,246,0.8)]' : 'border-white/10 bg-white/[0.04] hover:border-white/25',
            )}
          >
            {active && <div className={`absolute inset-0 bg-gradient-to-br ${p.accent} opacity-20`} />}
            <div className={cn('relative', list ? 'flex items-center gap-3' : 'block')}>
              <div className={cn(!list && 'flex items-center justify-between')}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${p.accent} text-white`}>
                  <Icon className="h-5 w-5" />
                </span>
                {!list && active && <Check className="h-4 w-4 text-cyan-200" />}
              </div>
              <div className={cn('min-w-0 flex-1', !list && 'mt-3')}>
                <p className="font-medium text-white">{p.name}</p>
                <p className="text-xs text-slate-400">{p.tagline}</p>
              </div>
              {list && active && <Check className="h-4 w-4 shrink-0 text-cyan-200" />}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
