import { describe, expect, it } from 'vitest';
import {
  countComponents,
  distanceTransform,
  fillHoles,
  gaussianBlur,
  openMask,
  otsuFromHist,
  histogram256,
  runPipeline,
  simplifyClosed,
  traceContour,
  watershedDynamics,
} from '../services/mock/pipeline';
import { segmentGray } from '../services/mock/segmentation';
import { defaultParameters } from '../lib/presets';
import { polygonArea } from '../lib/geometry';
import type { GrayImage } from '../services/mock/imageStats';

type Shape = { cx: number; cy: number; rx: number; ry: number };
function paint(bg: number, fg: number, shapes: Shape[], w = 320, h = 240): GrayImage {
  const gray = new Uint8ClampedArray(w * h).fill(bg);
  for (const s of shapes) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (((x - s.cx) / s.rx) ** 2 + ((y - s.cy) / s.ry) ** 2 <= 1) gray[y * w + x] = fg;
  }
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = gray[i];
    rgba[i * 4 + 3] = 255;
  }
  return { gray, rgba, w, h, scale: 1, origW: w, origH: h };
}
const disc = (cx: number, cy: number, r: number): Shape => ({ cx, cy, rx: r, ry: r });
const P = () => defaultParameters('fluorescence');

describe('building blocks', () => {
  it('otsu separates a bimodal histogram', () => {
    const g = new Uint8ClampedArray(1000);
    g.fill(20, 0, 500);
    g.fill(220, 500);
    const t = otsuFromHist(histogram256(g));
    expect(t).toBeGreaterThanOrEqual(20);
    expect(t).toBeLessThan(220);
  });

  it('gaussian blur preserves flat images and smooths edges', () => {
    const w = 20, h = 20;
    const flat = new Uint8ClampedArray(w * h).fill(100);
    expect(Array.from(gaussianBlur(flat, w, h, 2)).every((v) => v === 100)).toBe(true);
    const edge = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) for (let x = 10; x < w; x++) edge[y * w + x] = 200;
    const b = gaussianBlur(edge, w, h, 2);
    expect(b[5 * w + 9]).toBeGreaterThan(0);
    expect(b[5 * w + 9]).toBeLessThan(200);
  });

  it('opening removes speckle but keeps big blobs; hole filling fills holes', () => {
    const w = 40, h = 40;
    const m = new Uint8Array(w * h);
    for (let y = 10; y < 30; y++) for (let x = 10; x < 30; x++) m[y * w + x] = 1;
    m[2 * w + 2] = 1; // speckle
    const o = openMask(m, w, h, 1);
    expect(o[2 * w + 2]).toBe(0);
    expect(o[20 * w + 20]).toBe(1);
    m[20 * w + 20] = 0; // hole
    const { out, filled } = fillHoles(m, w, h);
    expect(out[20 * w + 20]).toBe(1);
    expect(filled).toBe(1);
  });

  it('distance transform peaks at the centre of a disc', () => {
    const img = paint(0, 255, [disc(50, 50, 20)], 100, 100);
    const mask = Uint8Array.from(img.gray, (v) => (v > 0 ? 1 : 0));
    const d = distanceTransform(mask, 100, 100);
    expect(d[50 * 100 + 50]).toBeGreaterThan(18);
    expect(d[50 * 100 + 50]).toBeLessThan(22);
    expect(d[0]).toBe(0);
  });

  it('traces a square boundary and recovers its area', () => {
    const w = 30, h = 30;
    const lab = new Int32Array(w * h);
    for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) lab[y * w + x] = 1;
    const pts = traceContour(lab, w, h, 1, 5 * w + 5);
    expect(pts.length).toBe(36);
    expect(polygonArea(pts)).toBe(81);
    expect(simplifyClosed(pts, 0.5).length).toBeLessThan(10);
  });
});

describe('watershed splitting', () => {
  it('splits two touching discs into two regions', () => {
    const img = paint(10, 230, [disc(100, 100, 20), disc(130, 100, 20)]);
    const r = runPipeline(img, P());
    expect(r.componentCount).toBe(1);
    expect(r.regionCount).toBe(2);
    expect(r.kept.length).toBe(2);
  });

  it('does NOT split a single elongated oval', () => {
    const img = paint(10, 230, [{ cx: 160, cy: 120, rx: 34, ry: 20 }]);
    expect(runPipeline(img, P()).kept.length).toBe(1);
  });

  it('keeps touching objects merged when splitting is turned off', () => {
    const img = paint(10, 230, [disc(100, 100, 20), disc(130, 100, 20)]);
    const r = runPipeline(img, { ...P(), splitTouching: false });
    expect(r.kept.length).toBe(1);
  });

  it('plain watershed with infinite depth equals connected components', () => {
    const img = paint(0, 255, [disc(60, 60, 15), disc(200, 60, 15), disc(60, 180, 15)]);
    const mask = Uint8Array.from(img.gray, (v) => (v > 0 ? 1 : 0));
    const d = distanceTransform(mask, img.w, img.h);
    const { count } = watershedDynamics(mask, d, img.w, img.h, Infinity);
    expect(count).toBe(countComponents(mask, img.w, img.h));
    expect(count).toBe(3);
  });
});

describe('full pipeline', () => {
  const discs = [disc(60, 60, 16), disc(160, 70, 20), disc(250, 60, 14), disc(90, 170, 18), disc(210, 170, 22)];

  it('reports all nine stages in order, with timings and stats', () => {
    const r = runPipeline(paint(10, 230, discs), P());
    expect(r.stages.map((s) => s.id)).toEqual([
      'input', 'validation', 'grayscale', 'blur', 'threshold', 'morphology', 'watershed', 'filtering', 'measurements',
    ]);
    expect(r.stages.every((s) => s.ms > 0)).toBe(true);
    expect(r.kept.length).toBe(5);
    expect(r.validation.every((v) => v.status !== 'fail')).toBe(true);
  });

  it('pixel-count area is close to πr²', () => {
    const r = runPipeline(paint(10, 230, [disc(160, 120, 20)]), P());
    expect(r.kept[0].areaPx2).toBeGreaterThan(1180);
    expect(r.kept[0].areaPx2).toBeLessThan(1340);
    expect(Math.abs(r.kept[0].centroid.x - 160)).toBeLessThan(1);
  });

  it('manual threshold overrides Otsu and is reported', () => {
    const r = runPipeline(paint(10, 230, discs), { ...P(), thresholdMethod: 'manual', thresholdValue: 200 });
    expect(r.threshold).toBe(200);
    expect(r.autoThreshold).not.toBe(200);
  });

  it('flags a blank image during validation', () => {
    const r = runPipeline(paint(100, 100, []), P());
    expect(r.validation.find((v) => v.label === 'Dynamic range')?.status).toBe('fail');
    expect(r.kept.length).toBe(0);
  });

  it('works on the dark-on-bright polarity and segmentGray still exposes the legacy shape', () => {
    const seg = segmentGray(paint(235, 30, discs), defaultParameters('dark_stained'));
    expect(seg.contours.length).toBe(5);
    expect(seg.pixelAreas).toHaveLength(5);
  });

  it('wrong polarity yields no objects and a large foreground fraction', () => {
    const seg = segmentGray(paint(10, 230, discs), { ...P(), polarity: 'dark_on_bright' });
    expect(seg.contours.length).toBe(0);
    expect(seg.fgFraction).toBeGreaterThan(0.55);
    expect(seg.largeRejected).toBeGreaterThan(0);
  });

  it('is fast enough for live slider use at 640×480', () => {
    const img = paint(10, 230, discs.concat([disc(300, 300, 18), disc(400, 200, 16), disc(500, 400, 20)]), 640, 480);
    const t = performance.now();
    runPipeline(img, P());
    expect(performance.now() - t).toBeLessThan(1500);
  });
});
