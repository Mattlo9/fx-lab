import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  POLY_VERTICES,
  getAsymptotes,
  getTanPoles,
  sampleFunction,
  type Viewport,
} from '@/math';

const DEFAULT_VIEWPORT: Viewport = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

describe('sampleFunction', () => {
  it('inserts exact endpoint (h, k) for sqrt even when h is off-grid', () => {
    const h = 0.37;
    const k = 2.15;
    const sampled = sampleFunction('sqrt', { a: 1, b: 1, h, k }, DEFAULT_VIEWPORT);

    expect(sampled.segments.length).toBeGreaterThan(0);
    const firstPoint = sampled.segments[0][0];
    expect(firstPoint.x).toBeCloseTo(h, 6);
    expect(firstPoint.y).toBeCloseTo(k, 6);
    expect(sampled.closedPoints).toEqual([{ x: h, y: k }]);
    expect(sampled.asymptotes).toEqual([]);
  });

  it('inserts exact vertex (h, k) for abs when h is off-grid', () => {
    const h = 1.3;
    const k = -2.4;
    const sampled = sampleFunction('abs', { a: 2, b: 1, h, k }, DEFAULT_VIEWPORT);

    const allPoints = sampled.segments.flat();
    const vertex = allPoints.find((p) => Math.abs(p.x - h) < 1e-6);
    expect(vertex).toBeDefined();
    expect(vertex?.y).toBeCloseTo(k, 6);
  });

  it('splits inv into separate branches without crossing x = h and emits asymptotes', () => {
    const h = 2;
    const k = -1;
    const sampled = sampleFunction('inv', { a: 1, b: 1, h, k }, DEFAULT_VIEWPORT);

    expect(sampled.segments.length).toBeGreaterThanOrEqual(2);
    for (const segment of sampled.segments) {
      const allLeft = segment.every((p) => p.x < h);
      const allRight = segment.every((p) => p.x > h);
      expect(allLeft || allRight).toBe(true);
    }
    expect(sampled.asymptotes).toEqual([
      { axis: 'x', value: h, param: 'h', labelLatex: 'x = 2' },
      { axis: 'y', value: k, param: 'k', labelLatex: 'y = -1' },
    ]);
  });

  it('removes asymptotes and emits open point for inv and log2 when a = 0', () => {
    const invZero = sampleFunction('inv', { a: 0, b: 1, h: 3, k: 2 }, DEFAULT_VIEWPORT);
    expect(invZero.asymptotes).toEqual([]);
    expect(invZero.openPoints).toEqual([{ x: 3, y: 2 }]);
    expect(invZero.segments.length).toBe(2);

    const logZero = sampleFunction('log2', { a: 0, b: 1, h: -1, k: 4 }, DEFAULT_VIEWPORT);
    expect(logZero.asymptotes).toEqual([]);
    expect(logZero.openPoints).toEqual([{ x: -1, y: 4 }]);
    expect(logZero.segments.length).toBe(1);
  });

  it('emits vertical asymptote for log2 when a != 0 and horizontal asymptote for exp only when a != 0 and b != 0', () => {
    const logSampled = sampleFunction('log2', { a: 1, b: 1, h: 1, k: 0 }, DEFAULT_VIEWPORT);
    expect(logSampled.asymptotes).toEqual([
      { axis: 'x', value: 1, param: 'h', labelLatex: 'x = 1' },
    ]);

    expect(getAsymptotes('exp', { a: 2, b: 1, h: 0, k: -3 })).toEqual([
      { axis: 'y', value: -3, param: 'k', labelLatex: 'y = -3' },
    ]);
    expect(getAsymptotes('exp', { a: 0, b: 1, h: 0, k: -3 })).toEqual([]);
    expect(getAsymptotes('exp', { a: 2, b: 0, h: 0, k: -3 })).toEqual([]);
    expect(getAsymptotes('expE', { a: 2, b: 1, h: 0, k: -3 })).toEqual([
      { axis: 'y', value: -3, param: 'k', labelLatex: 'y = -3' },
    ]);
    expect(getAsymptotes('ln', { a: 1, b: 1, h: 2, k: 0 })).toEqual([
      { axis: 'x', value: 2, param: 'h', labelLatex: 'x = 2' },
    ]);
    expect(getAsymptotes('inv2', { a: 1, b: 1, h: -1, k: 2 })).toEqual([
      { axis: 'x', value: -1, param: 'h', labelLatex: 'x = -1' },
      { axis: 'y', value: 2, param: 'k', labelLatex: 'y = 2' },
    ]);
  });

  it('splits tan into branches across periodic poles without crossing any asymptote', () => {
    const vp: Viewport = { xMin: -6, xMax: 6, yMin: -10, yMax: 10 };
    const sampled = sampleFunction('tan', DEFAULT_PARAMS, vp, 360, true);
    const poles = getTanPoles(DEFAULT_PARAMS, vp.xMin, vp.xMax);

    expect(poles.length).toBeGreaterThanOrEqual(4);
    expect(sampled.asymptotes.map((a) => a.labelLatex)).toContain('x = π/2');
    expect(sampled.asymptotes.map((a) => a.labelLatex)).toContain('x = -π/2');

    // Every segment must lie strictly inside one open interval between consecutive poles
    for (const segment of sampled.segments) {
      for (const pole of poles) {
        const hasLeft = segment.some((p) => p.x < pole);
        const hasRight = segment.some((p) => p.x > pole);
        expect(hasLeft && hasRight).toBe(false);
      }
    }
  });

  it('adds dense samples near the vertical tangent of cbrt(x) at x = h', () => {
    const sampled = sampleFunction('cbrt', { a: 1, b: 1, h: 2, k: -1 }, DEFAULT_VIEWPORT);
    const xs = sampled.segments.flat().map((p) => p.x);
    expect(xs.some((x) => Math.abs(x - 2) < 1e-6)).toBe(true);
    expect(xs.some((x) => Math.abs(x - (2 + 1e-4)) < 1e-5)).toBe(true);
    expect(xs.some((x) => Math.abs(x - (2 - 1e-4)) < 1e-5)).toBe(true);
  });

  it('includes all transformed vertices and both closed endpoints for poly', () => {
    const params = { a: 2, b: 1, h: 1, k: -1 };
    const sampled = sampleFunction('poly', params, DEFAULT_VIEWPORT);
    const allPts = sampled.segments.flat();

    for (const v of POLY_VERTICES) {
      const tx = v.x / params.b + params.h;
      const ty = params.a * v.y + params.k;
      const match = allPts.find((p) => Math.abs(p.x - tx) < 1e-6);
      expect(match).toBeDefined();
      expect(match?.y).toBeCloseTo(ty, 6);
    }

    expect(sampled.closedPoints).toEqual([
      { x: -3, y: -3 },
      { x: 5, y: -5 },
    ]);
  });

  it('splits inv2 at x = h and emits open holes for tan when a = 0', () => {
    const inv2Sampled = sampleFunction('inv2', { a: 1, b: 1, h: 1, k: 0 }, DEFAULT_VIEWPORT);
    expect(inv2Sampled.segments.length).toBeGreaterThanOrEqual(2);
    for (const segment of inv2Sampled.segments) {
      expect(segment.every((p) => p.x < 1) || segment.every((p) => p.x > 1)).toBe(true);
    }

    const tanZero = sampleFunction('tan', { a: 0, b: 1, h: 0, k: 2 }, { xMin: -5, xMax: 5, yMin: -5, yMax: 5 });
    expect(tanZero.asymptotes).toEqual([]);
    expect(tanZero.openPoints.length).toBeGreaterThanOrEqual(2);
    expect(tanZero.openPoints.every((p) => p.y === 2)).toBe(true);
  });

  it('never connects tan(4x) branches across poles even when pole count exceeds MAX_TAN_POLES', () => {
    const params = { a: 1, b: 4, h: 0, k: 0 };
    const wideVp: Viewport = { xMin: -20, xMax: 20, yMin: -10, yMax: 10 };
    const sampled = sampleFunction('tan', params, wideVp, 400, true);

    expect(sampled.segments.length).toBeGreaterThan(0);
    for (const segment of sampled.segments) {
      const branches = segment.map((p) =>
        Math.floor((params.b * (p.x - params.h) + Math.PI / 2) / Math.PI),
      );
      expect(new Set(branches).size).toBe(1);
    }
  });
});
