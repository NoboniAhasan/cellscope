import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bot,
  Download,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  GitCompareArrows,
  Hash,
  Layers,
  Pencil,
  Send,
  Workflow,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge, DemoBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CountUp } from '../components/ui/CountUp';
import { AccessDenied, EmptyState, ErrorState, FullSpinner } from '../components/ui/Feedback';
import { GlassCard } from '../components/ui/GlassCard';
import { Modal } from '../components/ui/Modal';
import { Segmented } from '../components/ui/Segmented';
import { TextArea } from '../components/ui/Field';
import { ExplorerScatter } from '../features/analysis/ExplorerScatter';
import { MeasurementsTable } from '../features/analysis/MeasurementsTable';
import { MethodsCard } from '../features/analysis/MethodsCard';
import { ObjectInspector } from '../features/analysis/ObjectInspector';
import { OriginalVsSegmented } from '../features/analysis/OriginalVsSegmented';
import { PipelineStrip } from '../features/analysis/PipelineStrip';
import { QualityWarnings } from '../features/analysis/QualityWarnings';
import { RunHistory } from '../features/analysis/RunHistory';
import { SizeHistogram } from '../features/analysis/SizeHistogram';
import { SuspectsPanel } from '../features/analysis/SuspectsPanel';
import { AssistantPanel } from '../features/assistant/AssistantPanel';
import { FLAG_EXPORTED } from '../features/dashboard/GettingStarted';
import { EditToolbar, type Tool } from '../features/image-editor/EditToolbar';
import { ImageCanvas } from '../features/image-editor/ImageCanvas';
import { SendForReviewModal } from '../features/reviews/SendForReviewModal';
import { useAuth } from '../hooks/useAuth';
import { useEditSession } from '../hooks/useEditSession';
import { useExperiment, useMeasurements, useQuality, useRun, useRuns } from '../hooks/queries';
import { assessObjects } from '../lib/confidence';
import { buildColorScale, COLOR_MODES, type ColorMode } from '../lib/colorBy';
import { downloadBlob } from '../lib/export';
import { ellipseContour, summarize } from '../lib/geometry';
import { fmt } from '../lib/format';
import { PRESETS, POLARITY_LABEL } from '../lib/presets';
import { cn } from '../lib/cn';
import { api } from '../services/api';
import { errorMessage, isForbidden } from '../services/errors';
import type { AnalysisRun, CellMeasurement, Experiment, ExperimentFile, QualityWarning } from '../types';

export default function ResultsPage() {
  const params = useParams();
  const expId = Number(params.id);
  const runId = Number(params.runId);
  const runQ = useRun(runId);
  const expQ = useExperiment(expId);
  const msQ = useMeasurements(runId);
  const qualQ = useQuality(runId);
  const runsQ = useRuns(expId);

  const err = runQ.error ?? expQ.error ?? msQ.error;
  if (err) {
    if (isForbidden(err)) return <AccessDenied message={errorMessage(err)} />;
    return (
      <ErrorState
        message={errorMessage(err)}
        onRetry={() => {
          runQ.refetch();
          expQ.refetch();
          msQ.refetch();
        }}
      />
    );
  }
  if (!runQ.data || !expQ.data || !msQ.data) return <FullSpinner label="Loading results…" />;
  const file = expQ.data.files.find((f) => f.id === runQ.data!.fileId);
  if (!file) return <EmptyState icon={<FileImage className="h-8 w-8" />} title="Image not found" description="The image for this analysis is no longer available." />;

  return (
    <ResultsView
      key={runId}
      run={runQ.data}
      experiment={expQ.data}
      file={file}
      measurements={msQ.data}
      warnings={qualQ.data ?? []}
      runs={runsQ.data ?? []}
    />
  );
}

function ResultsView({
  run,
  experiment,
  file,
  measurements,
  warnings,
  runs,
}: {
  run: AnalysisRun;
  experiment: Experiment;
  file: ExperimentFile;
  measurements: CellMeasurement[];
  warnings: QualityWarning[];
  runs: AnalysisRun[];
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isOwner = user?.id === experiment.ownerId;

  const session = useEditSession(measurements, run.id);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [tool, setTool] = useState<Tool>('select');
  const [showOutlines, setShowOutlines] = useState(true);
  const [showMask, setShowMask] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [viewMode, setViewMode] = useState<'interactive' | 'compare'>('interactive');
  const [colorMode, setColorMode] = useState<ColorMode>('default');
  const [fitSignal, setFitSignal] = useState(0);
  const [minFilter, setMinFilter] = useState(0);
  const [assistant, setAssistant] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [note, setNote] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const quality = useMemo(() => assessObjects(session.objects, file.width, file.height), [session.objects, file.width, file.height]);
  const scale = useMemo(() => buildColorScale(colorMode, session.objects, quality), [colorMode, session.objects, quality]);
  const visible = useMemo(() => session.objects.filter((o) => o.area >= minFilter), [session.objects, minFilter]);
  const stats = useMemo(() => summarize(visible), [visible]);
  const maxArea = useMemo(() => Math.max(1, ...session.objects.map((o) => o.area)), [session.objects]);
  const selected = session.objects.find((o) => o.id === selectedId);
  const suspects = useMemo(() => [...quality.values()].filter((q) => q.level !== 'good').sort((a, b) => a.score - b.score).map((q) => q.id), [quality]);

  const save = useMutation({
    mutationFn: () => api.saveCorrection({ parentRunId: run.id, ...session.payload, changeNote: note }),
    onSuccess: (r) => {
      qc.invalidateQueries();
      toast.success(`Saved as version ${r.version}`);
      setSaveOpen(false);
      navigate(`/experiments/${experiment.id}/runs/${r.id}`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const exportMut = useMutation({
    mutationFn: async (kind: 'csv' | 'png' | 'pdf') => {
      const base = `${experiment.title.replace(/\W+/g, '_').slice(0, 30)}_v${run.version}`;
      if (kind === 'csv') downloadBlob(await api.exportCsv(run.id), `${base}.csv`);
      if (kind === 'png') downloadBlob(await api.exportAnnotatedImage(run.id), `${base}_annotated.png`);
      if (kind === 'pdf') downloadBlob(await api.exportPdf(run.id), `${base}_report.pdf`);
    },
    onSuccess: () => {
      localStorage.setItem(FLAG_EXPORTED, '1');
      toast.success('Export ready');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const deleteById = (id: number) => {
    session.deleteObjects([id]);
    if (selectedId === id) setSelectedId(null);
  };
  const nextSuspect = () => {
    if (!suspects.length) return toast.info('No suspect objects — nice segmentation!');
    const i = suspects.indexOf(selectedId ?? -999);
    setSelectedId(suspects[(i + 1) % suspects.length]);
    setViewMode('interactive');
  };

  // keyboard shortcuts (see the "?" sheet)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'z') {
        if (!editing) return;
        e.preventDefault();
        e.shiftKey ? session.redo() : session.undo();
      } else if (mod && k === 'y') {
        if (!editing) return;
        e.preventDefault();
        session.redo();
      } else if (!mod && !e.altKey) {
        if ((e.key === 'Delete' || e.key === 'Backspace') && editing && selectedId != null) {
          e.preventDefault();
          deleteById(selectedId);
        } else if (k === 'e' && isOwner) {
          setViewMode('interactive');
          setEditing((v) => !v);
          setTool('select');
        } else if (k === 's' && editing) setTool('select');
        else if (k === 'a' && isOwner) {
          setViewMode('interactive');
          setEditing(true);
          setTool('add');
        } else if (k === 'o') setShowOutlines((v) => !v);
        else if (k === 'm') setShowMask((v) => !v);
        else if (k === 'l') setShowLabels((v) => !v);
        else if (k === 'f') setFitSignal((v) => v + 1);
        else if (k === 'n') nextSuspect();
        else if (k === 'g') setAssistant(true);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const preset = PRESETS[run.parameters.preset];
  const statTiles = [
    { label: 'Candidate objects', value: stats.count, decimals: 0, suffix: '' },
    { label: 'Mean area', value: stats.meanArea, decimals: 0, suffix: ' px²' },
    { label: 'Mean perimeter', value: stats.meanPerimeter, decimals: 1, suffix: ' px' },
    { label: 'Mean circularity', value: stats.meanCircularity, decimals: 3, suffix: '' },
  ];

  return (
    <div className="space-y-6">
      {/* header */}
      <div>
        <Link to={`/experiments/${experiment.id}`} className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-white">
          <ArrowLeft className="h-4 w-4" /> {experiment.title}
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-bold sm:text-4xl">Results</h1>
              <span className="rounded-full bg-gradient-to-r from-cyan-400/25 to-violet-500/25 px-3 py-1 font-display text-lg font-semibold text-white">v{run.version}</span>
              <Badge tone={run.kind === 'corrected' ? 'pink' : 'cyan'}>{run.kind}</Badge>
              <DemoBadge />
              {run.id !== runs[runs.length - 1]?.id && <Badge tone="slate">older version</Badge>}
            </div>
            <p className="mt-2 text-sm text-slate-400">
              {preset.name} · {POLARITY_LABEL[run.parameters.polarity]} · blur σ {run.parameters.blurSigma} · area {run.parameters.minArea}–{run.parameters.maxArea} px²
              {run.changeNote ? ` · ${run.changeNote}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/experiments/${experiment.id}/lab?run=${run.id}`}><Button icon={<Workflow className="h-4 w-4" />}>Pipeline</Button></Link>
            <Button icon={<Bot className="h-4 w-4" />} onClick={() => setAssistant(true)}>Ask guide</Button>
            {isOwner && <Button icon={<Send className="h-4 w-4" />} onClick={() => setReviewOpen(true)}>Send for review</Button>}
            <Link to={`/compare?runs=${[...runs.slice(-2).map((r) => r.id)].join(',')}`}>
              <Button icon={<GitCompareArrows className="h-4 w-4" />}>Compare</Button>
            </Link>
            <div className="relative">
              <Button variant="primary" icon={<Download className="h-4 w-4" />} loading={exportMut.isPending} onClick={() => setExportOpen((v) => !v)}>Export</Button>
              {exportOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setExportOpen(false)} />
                  <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="glass-strong absolute right-0 top-12 z-30 w-60 p-1.5">
                    {[
                      { k: 'csv' as const, icon: FileSpreadsheet, label: 'Measurements (CSV)' },
                      { k: 'png' as const, icon: FileImage, label: 'Annotated image (PNG)' },
                      { k: 'pdf' as const, icon: FileText, label: 'Report (PDF)' },
                    ].map((o) => (
                      <button key={o.k} onClick={() => { setExportOpen(false); exportMut.mutate(o.k); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-white/10">
                        <o.icon className="h-4 w-4 text-cyan-300" /> {o.label}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statTiles.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <GlassCard className="p-5">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">{s.label}</p>
              <p className="mt-1 font-display text-3xl font-bold text-white"><CountUp value={s.value} decimals={s.decimals} suffix={s.suffix} /></p>
              {i === 0 && minFilter > 0 && <p className="mt-0.5 text-[11px] text-cyan-300">filtered · {session.objects.length} stored</p>}
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* viewer + side */}
      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <GlassCard className="space-y-4 p-4 sm:p-5" spotlight={false}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Segmented
                id="viewmode"
                size="sm"
                value={viewMode}
                onChange={(v) => { setViewMode(v); if (v === 'compare') setEditing(false); }}
                options={[{ value: 'interactive', label: 'Interactive' }, { value: 'compare', label: 'Original ↔ Segmented' }]}
              />
              {viewMode === 'interactive' && (
                <div className="glass-pill flex p-1">
                  <ToggleBtn active={showOutlines} onClick={() => setShowOutlines((v) => !v)} icon={<Eye className="h-4 w-4" />}>Outlines</ToggleBtn>
                  <ToggleBtn active={showMask} onClick={() => setShowMask((v) => !v)} icon={<Layers className="h-4 w-4" />}>Mask</ToggleBtn>
                  <ToggleBtn active={showLabels} onClick={() => setShowLabels((v) => !v)} icon={<Hash className="h-4 w-4" />}>IDs</ToggleBtn>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-400">
                Colour by
                <select value={colorMode} onChange={(e) => setColorMode(e.target.value as ColorMode)} aria-label="Colour objects by" className="input !w-auto !py-1.5 !text-xs">
                  {COLOR_MODES.map((m) => <option key={m.value} value={m.value} className="bg-ink-800">{m.label}</option>)}
                </select>
              </label>
              {isOwner && viewMode === 'interactive' && (
                <Button size="sm" variant={editing ? 'primary' : 'glass'} icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => { setEditing((v) => !v); setTool('select'); }}>
                  {editing ? 'Editing' : 'Edit objects'}
                </Button>
              )}
            </div>
          </div>

          {editing && viewMode === 'interactive' && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <EditToolbar
                tool={tool}
                onTool={setTool}
                canDelete={selectedId != null}
                onDelete={() => selectedId != null && deleteById(selectedId)}
                canUndo={session.canUndo}
                canRedo={session.canRedo}
                onUndo={session.undo}
                onRedo={session.redo}
                dirty={session.dirty}
                onReset={() => { session.reset(); setSelectedId(null); }}
                onSave={() => setSaveOpen(true)}
              />
            </motion.div>
          )}

          {viewMode === 'interactive' ? (
            <ImageCanvas
              imageUrl={file.originalUrl}
              objects={visible}
              selectedId={selectedId}
              onSelect={setSelectedId}
              mode={editing && tool === 'add' ? 'add' : 'select'}
              onDraw={(b) => {
                const id = session.addObject(ellipseContour(b.x + b.width / 2, b.y + b.height / 2, b.width / 2, b.height / 2));
                setSelectedId(id);
                setTool('select');
              }}
              showOutlines={showOutlines}
              showMask={showMask}
              showLabels={showLabels}
              colorFor={scale.fn}
              fitSignal={fitSignal}
            />
          ) : (
            <OriginalVsSegmented imageUrl={file.originalUrl} width={file.width} height={file.height} objects={visible} colorFor={scale.fn} />
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            {colorMode === 'default' ? (
              <>
                <Legend color="bg-brand-red" label="Automated candidate" />
                <Legend color="bg-brand-lime" label="Manually added" />
                <Legend color="bg-brand-cyan" label="Selected" />
              </>
            ) : (
              scale.legend && (
                <span className="flex items-center gap-2">
                  {scale.legend.from}
                  <i className="h-2.5 w-28 rounded-full" style={{ background: scale.legend.gradient }} />
                  {scale.legend.to}
                </span>
              )
            )}
            {session.dirty && <span className="ml-auto text-amber-300">Unsaved changes — save as a new version to keep them</span>}
          </div>
        </GlassCard>

        <div className="space-y-6">
          <GlassCard className="p-5" spotlight={false}>
            <ObjectInspector object={selected} imageUrl={file.originalUrl} population={session.objects} quality={selected ? quality.get(selected.id) : undefined} />
          </GlassCard>
          <GlassCard className="p-5" spotlight={false}>
            <SuspectsPanel quality={quality} selectedId={selectedId} onSelect={(id) => { setSelectedId(id); setViewMode('interactive'); }} canDelete={editing && viewMode === 'interactive'} onDelete={deleteById} />
          </GlassCard>
          <GlassCard className="p-5" spotlight={false}>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Image quality</h3>
            <QualityWarnings warnings={warnings} />
          </GlassCard>
          <GlassCard className="p-5" spotlight={false}>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">Version history</h3>
            <RunHistory runs={runs} experimentId={experiment.id} currentRunId={run.id} />
          </GlassCard>
        </div>
      </div>

      {/* charts + table */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-5" spotlight={false}>
          <h3 className="mb-4 font-display text-lg font-semibold">Size distribution</h3>
          {session.objects.length ? (
            <SizeHistogram areas={visible.map((o) => o.area)} minFilter={minFilter} onFilterChange={setMinFilter} maxArea={maxArea} total={session.objects.length} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No objects to chart.</p>
          )}
        </GlassCard>
        <GlassCard className="p-5" spotlight={false}>
          <h3 className="mb-4 font-display text-lg font-semibold">Measurement explorer</h3>
          {session.objects.length ? (
            <ExplorerScatter objects={visible} quality={quality} selectedId={selectedId} onSelect={(id) => { setSelectedId(id); setViewMode('interactive'); }} />
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">No objects to plot.</p>
          )}
        </GlassCard>
      </div>

      <GlassCard className="p-5" spotlight={false}>
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="font-display text-lg font-semibold">Measurements</h3>
          <span className="text-xs text-slate-500">{fmt(visible.length, 0)} shown</span>
        </div>
        <MeasurementsTable rows={visible} selectedId={selectedId} onSelect={setSelectedId} />
        <p className="mt-3 text-[11px] text-slate-500">Areas and lengths are in pixels (uncalibrated). Area = pixels inside the object. Objects are candidate cells and may contain errors.</p>
      </GlassCard>

      <GlassCard className="p-5 sm:p-6" spotlight={false}>
        <PipelineStrip run={run} />
      </GlassCard>

      <GlassCard className="p-5 sm:p-6" spotlight={false}>
        <MethodsCard run={run} count={session.objects.length} imageUrl={file.originalUrl} filename={file.filename} />
      </GlassCard>

      <SendForReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} runId={run.id} version={run.version} />
      <AssistantPanel open={assistant} onClose={() => setAssistant(false)} analysisId={run.id} />
      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save as new version"
        description={`Creates v${(runs[runs.length - 1]?.version ?? run.version) + 1}. The current version stays untouched.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSaveOpen(false)}>Cancel</Button>
            <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>Save version</Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-300">{session.payload.deleteObjectIds.length} deleted · {session.payload.addObjects.length} added</p>
        <TextArea label="Change note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Removed debris near the top edge" />
      </Modal>
    </div>
  );
}

function ToggleBtn({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={cn('flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition', active ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white')}>
      {icon}
      {children}
    </button>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-2.5 w-2.5 rounded-full', color)} /> {label}
    </span>
  );
}
