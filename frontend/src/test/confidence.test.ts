import { describe, expect, it } from 'vitest';
import { assessObjects, healthSummary, percentileRank } from '../lib/confidence';
import { ellipseContour, measureContour } from '../lib/geometry';
import { methodsParagraph, provenanceJson } from '../lib/methods';
import { defaultParameters } from '../lib/presets';
import type { AnalysisRun } from '../types';

const obj = (id: number, cx: number, cy: number, rx: number, ry: number) =>
  measureContour(id, 1, ellipseContour(cx, cy, rx, ry, 48), 'automated');

const population = () => {
  const ms = [];
  for (let i = 0; i < 10; i++) ms.push(obj(i + 1, 80 + (i % 5) * 120, 100 + Math.floor(i / 5) * 120, 20 + (i % 3), 19));
  return ms;
};

describe('segmentation doctor', () => {
  it('rates a normal population as good', () => {
    const q = assessObjects(population(), 800, 600);
    const h = healthSummary(q);
    expect(h.good).toBe(10);
    expect(h.score).toBeGreaterThan(90);
  });

  it('flags a huge irregular blob as a possible merge', () => {
    const ms = [...population(), obj(99, 400, 400, 62, 28)];
    const q = assessObjects(ms, 800, 600);
    expect(q.get(99)!.flags).toContain('possible_merge');
    expect(q.get(99)!.level).not.toBe('good');
  });

  it('flags tiny debris, edge-cut and elongated objects', () => {
    const ms = [...population(), obj(50, 300, 300, 4, 4), obj(51, 3, 300, 20, 20), obj(52, 600, 500, 50, 12)];
    const q = assessObjects(ms, 800, 600);
    expect(q.get(50)!.flags).toContain('possible_debris');
    expect(q.get(51)!.flags).toContain('edge_cut');
    expect(q.get(52)!.flags).toContain('elongated');
  });

  it('percentile rank is monotonic', () => {
    const v = [1, 2, 3, 4, 5];
    expect(percentileRank(v, 1)).toBeLessThan(percentileRank(v, 5));
  });
});

describe('methods & provenance', () => {
  const run = {
    id: 3, version: 2, kind: 'corrected', changeNote: 'deleted 2 objects', algorithmVersion: 'browser-demo-0.2',
    parameters: defaultParameters('fluorescence'), createdAt: new Date().toISOString(), isDemo: true,
  } as unknown as AnalysisRun;

  it('writes a methods paragraph that reflects the parameters', () => {
    const t = methodsParagraph(run, 41);
    expect(t).toContain('41 candidate cells');
    expect(t).toContain('Otsu');
    expect(t).toContain('watershed');
    expect(t).toContain('manually corrected');
  });

  it('builds provenance JSON', () => {
    const j = provenanceJson(run, 'abc', 'x.png');
    expect(j.image.sha256).toBe('abc');
    expect(j.parameters.preset).toBe('fluorescence');
  });
});
