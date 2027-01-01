import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  estimateCustomDomainRange,
  getCustomAnchorOffsetY,
  getCustomAnchorPoint,
  getCustomWitnessPoints,
  parseCustomFunction,
  sampleCustomFunction,
  type Viewport,
} from '@/math';
import { anchorPositionToHK } from '@/components/graph/graphMath';

const VIEWPORT: Viewport = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

function parseOk(raw: string) {
  const res = parseCustomFunction(raw);
  if (!res.ok) throw new Error(res.error);
  return res.spec;
}

describe('customAnalysis', () => {
  it('samples semicircle with exact closed endpoints at (-3, 0) and (3, 0)', () => {
    const spec = parseOk('sqrt(9 - x^2)');
    const sampled = sampleCustomFunction(spec, DEFAULT_PARAMS, VIEWPORT);

    expect(sampled.segments).toHaveLength(1);
    expect(sampled.asymptotes).toHaveLength(0);
    expect(sampled.closedPoints.some((p) => Math.abs(p.x + 3) < 1e-2 && Math.abs(p.y) < 1e-2)).toBe(true);
    expect(sampled.closedPoints.some((p) => Math.abs(p.x - 3) < 1e-2 && Math.abs(p.y) < 1e-2)).toBe(true);
    expect(sampled.anchor).toMatchObject({ x: 0, y: 3, kind: 'solid' });
  });

  it('splits rational function branches and detects vertical asymptote at x = 2', () => {
    const spec = parseOk('(x + 1)/(x - 2)');
    const sampled = sampleCustomFunction(spec, DEFAULT_PARAMS, VIEWPORT);

    expect(sampled.segments.length).toBeGreaterThanOrEqual(2);
    expect(sampled.asymptotes.some((a) => a.axis === 'x' && Math.abs(a.value - 2) < 0.05)).toBe(true);

    // Shifting h by +1 moves vertical asymptote to x = 3
    const shifted = sampleCustomFunction(spec, { a: 1, b: 1, h: 1, k: 0 }, VIEWPORT);
    expect(shifted.asymptotes.some((a) => a.axis === 'x' && Math.abs(a.value - 3) < 0.05)).toBe(true);
  });

  it('splits piecewise jump discontinuities and emits accurate open and closed points', () => {
    const spec = parseOk('{ x^2, x < 0; x + 1, x >= 0 }');
    const sampled = sampleCustomFunction(spec, DEFAULT_PARAMS, VIEWPORT);

    expect(sampled.segments.length).toBeGreaterThanOrEqual(2);
    expect(sampled.closedPoints.some((p) => Math.abs(p.x) < 1e-3 && Math.abs(p.y - 1) < 1e-3)).toBe(true);
    expect(sampled.openPoints.some((p) => Math.abs(p.x) < 1e-3 && Math.abs(p.y) < 1e-3)).toBe(true);

    // Shifted right by h = 2 moves discontinuity to x = 2
    const shifted = sampleCustomFunction(spec, { a: 1, b: 1, h: 2, k: 1 }, VIEWPORT);
    expect(shifted.closedPoints.some((p) => Math.abs(p.x - 2) < 1e-3 && Math.abs(p.y - 2) < 1e-3)).toBe(true);
    expect(shifted.openPoints.some((p) => Math.abs(p.x - 2) < 1e-3 && Math.abs(p.y - 1) < 1e-3)).toBe(true);
  });

  it('breaks segments cleanly for floor(x) without drawing vertical connectors', () => {
    const spec = parseOk('floor(x)');
    const sampled = sampleCustomFunction(spec, DEFAULT_PARAMS, VIEWPORT);

    expect(sampled.segments.length).toBeGreaterThanOrEqual(10);
    expect(sampled.closedPoints.some((p) => Math.abs(p.x - 1) < 1e-2 && Math.abs(p.y - 1) < 1e-2)).toBe(true);
    expect(sampled.openPoints.some((p) => Math.abs(p.x - 1) < 1e-2 && Math.abs(p.y) < 1e-2)).toBe(true);
  });

  it('places draggable anchor on curve when f(0) is defined and at center (h, k) otherwise', () => {
    const semi = parseOk('sqrt(9 - x^2)');
    const params = { a: 2, b: 1, h: 1, k: -1 };
    expect(getCustomAnchorOffsetY(semi, params)).toBe(6);
    expect(getCustomAnchorPoint(semi, params)).toMatchObject({ x: 1, y: 5, kind: 'solid' });

    const mapped = anchorPositionToHK('custom', params, 3, 8, 0.5, -8, 8, -8, 8, false, semi);
    expect(mapped).toEqual({ h: 3, k: 2 });

    const undefinedAtZero = parseOk('1/x');
    expect(getCustomAnchorPoint(undefinedAtZero, { a: 1, b: 1, h: 2, k: 3 })).toMatchObject({
      x: 2,
      y: 3,
      kind: 'center',
    });
  });

  it('estimates honest domain and range including empty, constant, and bounded cases', () => {
    const semi = parseOk('sqrt(9 - x^2)');
    const semiDR = estimateCustomDomainRange(semi, DEFAULT_PARAMS);
    expect(semiDR.isEmpty).toBe(false);
    expect(semiDR.domainLatex).toContain('-3');
    expect(semiDR.domainLatex).toContain('3');
    expect(semiDR.domainLatex).toContain('\\approx');
    expect(semiDR.rangeLatex).toContain('0');
    expect(semiDR.rangeLatex).toContain('3');

    const empty = parseOk('sqrt(-1 - x^2)');
    const emptyDR = estimateCustomDomainRange(empty, DEFAULT_PARAMS);
    expect(emptyDR.isEmpty).toBe(true);
    expect(emptyDR.domainLatex).toBe('\\emptyset');

    const rat = parseOk('(x + 1)/(x - 2)');
    const ratDR = estimateCustomDomainRange(rat, DEFAULT_PARAMS);
    expect(ratDR.domainLatex).toContain('2');
    expect(ratDR.domainLatex).toContain('\\cup');

    // a = 0 -> constant range {k}
    const zeroA = estimateCustomDomainRange(semi, { a: 0, b: 1, h: 0, k: 4 });
    expect(zeroA.isConstant).toBe(true);
    expect(zeroA.rangeLatex).toBe('\\{4\\}');

    // b = 0 -> constant f(0) * a + k when defined, empty when f(0) undefined
    const zeroB = estimateCustomDomainRange(semi, { a: 2, b: 0, h: 0, k: 1 });
    expect(zeroB.isConstant).toBe(true);
    expect(zeroB.rangeLatex).toBe('\\{7\\}');

    const zeroBUndef = estimateCustomDomainRange(parseOk('1/x'), { a: 1, b: 0, h: 0, k: 0 });
    expect(zeroBUndef.isEmpty).toBe(true);
  });

  it('selects 3 clean witness points and transforms them accurately', () => {
    const cubic = parseOk('x^3 - 3x');
    const rows = getCustomWitnessPoints(cubic, { a: 2, b: 1, h: 1, k: -1 });
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.transformed).not.toBeNull();
      expect(row.transformed?.x).toBeCloseTo(row.base.x + 1, 6);
      expect(row.transformed?.y).toBeCloseTo(2 * row.base.y - 1, 6);
    }

    const narrow = parseOk('sqrt(0.2 - (x - 5)^2)');
    const fallbackRows = getCustomWitnessPoints(narrow, DEFAULT_PARAMS);
    expect(fallbackRows.length).toBeGreaterThanOrEqual(1);
    expect(fallbackRows.every((r) => r.transformed !== null)).toBe(true);
  });

  it('handles scaled step jumps (|a| <= 0.5) and pole/open-edge domain and range accurately', () => {
    const floorSample = sampleCustomFunction(
      parseOk('floor(x)'),
      { a: 0.5, b: 1, h: 0, k: 0 },
      VIEWPORT,
    );
    expect(floorSample.segments.length).toBeGreaterThanOrEqual(10);
    expect(floorSample.closedPoints.length).toBeGreaterThanOrEqual(10);
    expect(floorSample.openPoints.length).toBeGreaterThanOrEqual(10);

    const signSample = sampleCustomFunction(
      parseOk('sign(x)'),
      { a: 0.25, b: 1, h: 0, k: 0 },
      VIEWPORT,
    );
    expect(signSample.segments.length).toBeGreaterThanOrEqual(2);
    expect(signSample.closedPoints.some((p) => Math.abs(p.x) < 1e-3 && Math.abs(p.y) < 1e-3)).toBe(true);

    const ratDR = estimateCustomDomainRange(parseOk('(x + 1)/(x - 2)'), DEFAULT_PARAMS);
    expect(ratDR.domainLatex).toContain('2');
    expect(ratDR.rangeLatex).toBe('(-\\infty, \\infty)');

    const invDR = estimateCustomDomainRange(parseOk('1/x'), DEFAULT_PARAMS);
    expect(invDR.domainLatex).toContain('0');
    expect(invDR.rangeLatex).toBe('(-\\infty, \\infty)');

    const lnSpec = parseOk('ln(x)');
    const lnSample = sampleCustomFunction(lnSpec, DEFAULT_PARAMS, VIEWPORT, 400);
    expect(lnSample.closedPoints).toHaveLength(0);
    const lnDR = estimateCustomDomainRange(lnSpec, DEFAULT_PARAMS);
    expect(lnDR.domainLatex).toBe('\\approx (0, \\infty)');
    expect(lnDR.rangeLatex).toBe('(-\\infty, \\infty)');

    const tanDR = estimateCustomDomainRange(parseOk('tan(x)'), DEFAULT_PARAMS);
    expect(tanDR.domainLatex).toContain('\\cup');
    expect(tanDR.rangeLatex).toBe('(-\\infty, \\infty)');

    const evenPoleDR = estimateCustomDomainRange(parseOk('0.2/(x - 2)^2'), DEFAULT_PARAMS);
    expect(evenPoleDR.domainLatex).toContain('2');
    expect(evenPoleDR.rangeLatex).toBe('\\approx (0, \\infty)');
    const evenPoleSample = sampleCustomFunction(parseOk('0.2/(x - 2)^2'), DEFAULT_PARAMS, VIEWPORT, 400);
    expect(evenPoleSample.asymptotes.some((a) => Math.abs(a.value - 2) < 0.05)).toBe(true);

    const offGridEvenPoleDR = estimateCustomDomainRange(parseOk('1/(x - 2.01)^2'), DEFAULT_PARAMS);
    expect(offGridEvenPoleDR.domainLatex).toContain('2.01');
    expect(offGridEvenPoleDR.rangeLatex).toBe('\\approx (0, \\infty)');

    const gaussDR = estimateCustomDomainRange(parseOk('e^(-x^2)'), DEFAULT_PARAMS);
    expect(gaussDR.rangeLatex).toBe('\\approx (0, 1]');

    const xLnXDR = estimateCustomDomainRange(parseOk('x*ln(x)'), DEFAULT_PARAMS);
    expect(xLnXDR.rangeLatex).not.toBe('(-\\infty, \\infty)');
    expect(xLnXDR.rangeLatex).toContain('-0.37');
  });
});
