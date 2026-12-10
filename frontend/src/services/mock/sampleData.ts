import { ellipseContour } from '../../lib/geometry';
import { defaultParameters } from '../../lib/presets';
import type { PresetId } from '../../types';
import { DEMO_REVIEWER, fileUrl, getDb, nextId, persist, saveImageBlob, type DbUser } from './db';
import { createCorrectedRun, executeAnalysis } from './runs';

export type SampleKind = 'fluorescence' | 'touching' | 'stained' | 'lowcontrast';
type Kind = SampleKind;

function rng(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SAMPLE_W = 960;
export const SAMPLE_H = 720;

/** Paints a synthetic microscopy field so the demo works without any real image. */
export function generateSampleImage(kind: Kind, seed: number): Promise<Blob> {
  const rand = rng(seed);
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_W;
  canvas.height = SAMPLE_H;
  const ctx = canvas.getContext('2d')!;

  const bg = { fluorescence: '#04060c', touching: '#04060c', stained: '#efe3d2', lowcontrast: '#6b7078' }[kind];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SAMPLE_W, SAMPLE_H);

  const cells: Array<{ x: number; y: number; rx: number; ry: number; rot: number }> = [];
  const target = kind === 'fluorescence' ? 46 : kind === 'stained' ? 38 : 34;
  if (kind === 'touching') {
    // clusters of 2–3 overlapping nuclei: the classic case that needs watershed
    const centres: Array<{ x: number; y: number }> = [];
    for (let tries = 0; tries < 3000 && centres.length < 15; tries++) {
      const sx = 90 + rand() * (SAMPLE_W - 180);
      const sy = 90 + rand() * (SAMPLE_H - 180);
      if (centres.some((c) => Math.hypot(c.x - sx, c.y - sy) < 120)) continue;
      centres.push({ x: sx, y: sy });
      const r0 = 15 + rand() * 7;
      const count = rand() < 0.4 ? 3 : 2;
      const a0 = rand() * Math.PI * 2;
      for (let j = 0; j < count; j++) {
        const a = a0 + j * 2.1;
        const off = j === 0 ? 0 : r0 * 1.55;
        const r = r0 * (0.9 + rand() * 0.2);
        cells.push({ x: sx + Math.cos(a) * off, y: sy + Math.sin(a) * off, rx: r, ry: r * (0.85 + rand() * 0.15), rot: rand() * Math.PI });
      }
    }
  }
  for (let tries = 0; tries < 4000 && kind !== 'touching' && cells.length < target; tries++) {
    const rx = 15 + rand() * 13;
    const ry = rx * (0.72 + rand() * 0.28);
    const x = 40 + rand() * (SAMPLE_W - 80);
    const y = 40 + rand() * (SAMPLE_H - 80);
    if (cells.every((c) => Math.hypot(c.x - x, c.y - y) > c.rx + rx + 14)) {
      cells.push({ x, y, rx, ry, rot: rand() * Math.PI });
    }
  }

  for (const c of cells) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.scale(1, c.ry / c.rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, c.rx * 1.35);
    if (kind === 'fluorescence' || kind === 'touching') {
      g.addColorStop(0, 'rgba(150,255,235,0.98)');
      g.addColorStop(0.6, 'rgba(60,190,255,0.85)');
      g.addColorStop(0.82, 'rgba(40,120,255,0.45)');
      g.addColorStop(1, 'rgba(20,60,200,0)');
    } else if (kind === 'stained') {
      g.addColorStop(0, 'rgba(70,25,95,0.98)');
      g.addColorStop(0.65, 'rgba(120,55,140,0.92)');
      g.addColorStop(0.85, 'rgba(170,110,175,0.55)');
      g.addColorStop(1, 'rgba(220,190,200,0)');
    } else {
      g.addColorStop(0, 'rgba(150,156,166,0.95)');
      g.addColorStop(0.7, 'rgba(132,138,148,0.75)');
      g.addColorStop(1, 'rgba(110,115,122,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, c.rx * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const noiseAlpha = kind === 'lowcontrast' ? 0.12 : 0.05;
  for (let i = 0; i < 9000; i++) {
    const v = Math.floor(rand() * 255);
    ctx.fillStyle = `rgba(${v},${v},${v},${noiseAlpha})`;
    ctx.fillRect(rand() * SAMPLE_W, rand() * SAMPLE_H, 2, 2);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create sample image.'))), 'image/png'),
  );
}

const SPECS: Array<{ title: string; description: string; ref: string; kind: Kind; preset: PresetId; seed: number }> = [
  {
    title: 'HeLa nuclei · DAPI fluorescence',
    description: 'Synthetic fluorescence field with bright nuclei. Great for trying the Fluorescence preset.',
    ref: 'SMP-001',
    kind: 'fluorescence',
    preset: 'fluorescence',
    seed: 11,
  },
  {
    title: 'Tissue section · stained cells',
    description: 'Dark-stained cells on a light background. Uses the Dark-stained preset.',
    ref: 'SMP-002',
    kind: 'stained',
    preset: 'dark_stained',
    seed: 29,
  },
  {
    title: 'Yeast culture · low contrast',
    description: 'Faint cells with noise. Shows quality warnings and the Low contrast preset.',
    ref: 'SMP-003',
    kind: 'lowcontrast',
    preset: 'low_contrast',
    seed: 47,
  },
];

export async function loadSampleData(user: DbUser): Promise<number> {
  const d = getDb();
  let created = 0;
  for (const spec of SPECS) {
    if (d.experiments.some((e) => e.ownerId === user.id && e.title === spec.title)) continue;
    const now = new Date().toISOString();
    const expId = nextId('experiment');
    d.experiments.push({
      id: expId,
      ownerId: user.id,
      title: spec.title,
      description: spec.description,
      sampleReference: spec.ref,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
    const blob = await generateSampleImage(spec.kind, spec.seed);
    const fileId = nextId('file');
    d.files.push({
      id: fileId,
      experimentId: expId,
      filename: `${spec.ref.toLowerCase()}.png`,
      fileType: 'image/png',
      width: SAMPLE_W,
      height: SAMPLE_H,
      sizeBytes: blob.size,
      originalUrl: '',
      uploadedAt: now,
    });
    await saveImageBlob(fileId, blob);
    void fileUrl(fileId);
    const run = await executeAnalysis(user.id, expId, fileId, defaultParameters(spec.preset));

    if (created === 0) {
      // Showcase versioning + review on the first sample experiment
      const ms = d.measurements[run.id];
      const v2 = createCorrectedRun(user.id, run.id, {
        deleteObjectIds: ms.slice(0, 2).map((m) => m.id),
        addObjects: [{ contour: ellipseContour(150, 120, 22, 18) }],
        adjusted: [],
      });
      const reviewer = d.users.find((u) => u.email === DEMO_REVIEWER.email);
      if (reviewer) {
        const reviewId = nextId('review');
        d.reviews.push({
          id: reviewId,
          experimentId: expId,
          runId: v2.id,
          researcherId: user.id,
          reviewerId: reviewer.id,
          status: 'pending',
          assignedAt: new Date().toISOString(),
        });
        d.comments.push({
          id: nextId('comment'),
          reviewId,
          authorId: user.id,
          authorName: user.name,
          text: 'Could you check the objects near the edges? I corrected two false detections in v2.',
          createdAt: new Date().toISOString(),
        });
      }
    }
    created++;
  }
  persist();
  return created;
}
