import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => cleanup());

class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('IntersectionObserver', IO);
vi.stubGlobal('ResizeObserver', RO);
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
Element.prototype.scrollIntoView = vi.fn();
if (!window.matchMedia) {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
}
URL.createObjectURL = vi.fn(() => 'blob:mock');
URL.revokeObjectURL = vi.fn();

// Konva needs a real <canvas>; jsdom has none, so stub react-konva in tests.
vi.mock('react-konva', () => {
  const Stub = () => null;
  return { Stage: Stub, Layer: Stub, Line: Stub, Rect: Stub, Image: Stub, Text: Stub };
});

// jsdom has no 2D canvas: provide an inert context so sample-image generation etc. can run in tests.
const inertCtx = (): unknown => {
  const target = function () {} as unknown as Record<string, unknown>;
  const proxy: unknown = new Proxy(target, {
    get: (_t, k) => (k === 'canvas' ? undefined : k === 'measureText' ? () => ({ width: 0 }) : () => proxy),
    set: () => true,
  });
  return proxy;
};
HTMLCanvasElement.prototype.getContext = (() => inertCtx()) as unknown as typeof HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.toBlob = function (cb: BlobCallback) {
  cb(new Blob(['x'], { type: 'image/png' }));
};
