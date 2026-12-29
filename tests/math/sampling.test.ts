import { describe, expect, it } from 'vitest';
import { getAsymptotes, sampleFunction, type Viewport } from '@/math';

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
  });
});
