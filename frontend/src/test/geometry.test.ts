import { describe, expect, it } from 'vitest';
import { circularity, ellipseContour, histogram, measureContour, polygonArea, summarize } from '../lib/geometry';
import { measurementsToCsv } from '../lib/export';
import type { AnalysisRun } from '../types';

describe('geometry', () => {
  it('computes area of a square', () => {
    expect(polygonArea([[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(100);
  });

  it('circle has circularity close to 1', () => {
    const m = measureContour(1, 1, ellipseContour(50, 50, 20, 20, 72), 'added');
    expect(m.circularity).toBeGreaterThan(0.98);
    expect(m.area).toBeGreaterThan(1200);
    expect(m.centroid.x).toBeCloseTo(50, 1);
  });

  it('elongated shape has lower circularity', () => {
    const m = measureContour(1, 1, ellipseContour(0, 0, 40, 8, 72), 'added');
    expect(m.circularity).toBeLessThan(0.6);
  });

  it('circularity of degenerate perimeter is 0', () => {
    expect(circularity(10, 0)).toBe(0);
  });

  it('summarises and bins values', () => {
    const ms = [10, 20, 30].map((r, i) => measureContour(i, 1, ellipseContour(0, 0, r, r), 'automated'));
    expect(summarize(ms).count).toBe(3);
    const bins = histogram(ms.map((m) => m.area), 5);
    expect(bins.reduce((s, b) => s + b.count, 0)).toBe(3);
  });
});

describe('csv export', () => {
  it('contains every stored object and the px² note', () => {
    const ms = [1, 2, 3].map((i) => measureContour(i, 9, ellipseContour(i * 30, 30, 10, 10), 'automated'));
    const run = { id: 9, version: 2, kind: 'corrected' } as AnalysisRun;
    const csv = measurementsToCsv(run, ms);
    expect(csv).toContain('px²');
    expect(csv.split('\n').filter((l) => !l.startsWith('#')).length).toBe(1 + 3);
    expect(csv).toContain('object_id,area_px2');
  });
});
