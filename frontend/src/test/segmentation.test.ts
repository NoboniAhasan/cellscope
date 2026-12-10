import { describe, expect, it } from 'vitest';
import { segmentGray } from '../services/mock/segmentation';
import { defaultParameters } from '../lib/presets';
import type { GrayImage } from '../services/mock/imageStats';

function makeImage(bg: number, fg: number, discs: Array<[number, number, number]>, w = 320, h = 240): GrayImage {
  const gray = new Uint8ClampedArray(w * h).fill(bg);
  for (const [cx, cy, r] of discs) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) gray[y * w + x] = fg;
      }
    }
  }
  return { gray, w, h, scale: 1, origW: w, origH: h };
}

const discs: Array<[number, number, number]> = [
  [60, 60, 16],
  [160, 70, 20],
  [250, 60, 14],
  [90, 170, 18],
  [210, 170, 22],
];

describe('demo segmentation', () => {
  it('finds bright discs on a dark background', () => {
    const img = makeImage(10, 230, discs);
    const r = segmentGray(img, defaultParameters('fluorescence'));
    expect(r.contours.length).toBe(5);
  });

  it('finds dark discs on a bright background with the other polarity', () => {
    const img = makeImage(235, 30, discs);
    const r = segmentGray(img, defaultParameters('dark_stained'));
    expect(r.contours.length).toBe(5);
  });

  it('wrong polarity yields no objects and a large foreground fraction', () => {
    const img = makeImage(10, 230, discs);
    const p = { ...defaultParameters('fluorescence'), polarity: 'dark_on_bright' as const };
    const r = segmentGray(img, p);
    expect(r.contours.length).toBe(0);
    expect(r.fgFraction).toBeGreaterThan(0.55);
  });

  it('area is close to the true disc area', () => {
    const img = makeImage(10, 230, [[160, 120, 20]]);
    const [c] = segmentGray(img, defaultParameters('fluorescence')).contours;
    const xs = c.map((p) => p[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(34);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(46);
  });

  it('min-area parameter removes small objects', () => {
    const img = makeImage(10, 230, discs);
    const p = { ...defaultParameters('fluorescence'), minArea: 900 };
    const r = segmentGray(img, p);
    expect(r.contours.length).toBeLessThan(5);
    expect(r.contours.length).toBeGreaterThan(0);
  });
});
