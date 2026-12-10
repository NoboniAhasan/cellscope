import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Braces, Copy, Fingerprint, ScrollText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { methodsParagraph, provenanceJson, sha256Hex } from '../../lib/methods';
import type { AnalysisRun } from '../../types';

/** Auto-written methods paragraph + reproducibility record (parameters, algorithm version, image fingerprint). */
export function MethodsCard({ run, count, imageUrl, filename }: { run: AnalysisRun; count: number; imageUrl: string; filename: string }) {
  const [hash, setHash] = useState<string>();
  const [showJson, setShowJson] = useState(false);
  const text = methodsParagraph(run, count, run.pipeline);
  const json = JSON.stringify(provenanceJson(run, hash, filename), null, 2);
  const fingerprint = useMutation({
    mutationFn: async () => sha256Hex(await (await fetch(imageUrl)).arrayBuffer()),
    onSuccess: setHash,
    onError: () => toast.error('Could not compute the fingerprint'),
  });
  const copy = (s: string, what: string) => {
    navigator.clipboard?.writeText(s);
    toast.success(`${what} copied`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold"><ScrollText className="h-5 w-5 text-violet-300" /> Methods &amp; provenance</h3>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => copy(text, 'Methods paragraph')}>Copy methods</Button>
          <Button size="sm" variant="ghost" icon={<Braces className="h-3.5 w-3.5" />} onClick={() => setShowJson((v) => !v)}>{showJson ? 'Hide' : 'Show'} provenance JSON</Button>
        </div>
      </div>
      <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-relaxed text-slate-300">{text}</p>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
        <Button size="sm" variant="ghost" icon={<Fingerprint className="h-3.5 w-3.5" />} loading={fingerprint.isPending} onClick={() => fingerprint.mutate()}>Fingerprint image (SHA-256)</Button>
        {hash && <code className="max-w-full truncate rounded-lg bg-white/10 px-2.5 py-1 font-mono text-cyan-100" title={hash}>{hash.slice(0, 16)}…{hash.slice(-8)}</code>}
      </div>
      {showJson && (
        <div className="group relative">
          <pre className="max-h-72 overflow-auto rounded-2xl border border-white/10 bg-ink-950/70 p-4 font-mono text-[11px] leading-relaxed text-cyan-100">{json}</pre>
          <button aria-label="Copy JSON" onClick={() => copy(json, 'Provenance JSON')} className="absolute right-3 top-3 rounded-lg bg-white/10 p-1.5 text-slate-300 opacity-0 transition hover:bg-white/20 group-hover:opacity-100"><Copy className="h-3.5 w-3.5" /></button>
        </div>
      )}
    </div>
  );
}
