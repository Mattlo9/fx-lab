import { describe, expect, it } from 'vitest';
import {
  ALL_FN_IDS,
  DEFAULT_PARAMS,
  MVP_FN_IDS,
  evaluateBase,
  evaluateTransformed,
  formatPiLatex,
  formatPiPlain,
  getAnchorPoint,
  getFunctionMeta,
  getWitnessPoints,
  parseNumericOrPi,
  snapToPiQuarter,
  snapToStep,
} from '@/math';

describe('functions metadata and evaluation', () => {
  it('registers 5 MVP functions and 7 total functions', () => {
    expect(MVP_FN_IDS).toEqual(['quad', 'abs', 'sqrt', 'exp', 'sin']);
    expect(ALL_FN_IDS).toEqual(['quad', 'abs', 'sqrt', 'exp', 'sin', 'inv', 'log2']);
    expect(getFunctionMeta('inv').tier).toBe('v15');
    expect(getFunctionMeta('log2').tier).toBe('v15');
  });

  it('evaluates base functions accurately including out-of-domain nulls', () => {
    expect(evaluateBase('quad', -3)).toBe(9);
    expect(evaluateBase('abs', -4)).toBe(4);
    expect(evaluateBase('sqrt', 9)).toBe(3);
    expect(evaluateBase('sqrt', 0)).toBe(0);
    expect(evaluateBase('sqrt', -0.1)).toBeNull();
    expect(evaluateBase('exp', 3)).toBe(8);
    expect(evaluateBase('sin', Math.PI / 2)).toBeCloseTo(1, 6);
    expect(evaluateBase('inv', 2)).toBe(0.5);
    expect(evaluateBase('inv', 0)).toBeNull();
    expect(evaluateBase('log2', 8)).toBe(3);
    expect(evaluateBase('log2', 0)).toBeNull();
    expect(evaluateBase('log2', -2)).toBeNull();
  });

  it('handles transformed evaluations with a = 0 preserving domain restrictions', () => {
    expect(evaluateTransformed('sqrt', { a: 0, b: 1, h: 2, k: 3 }, 1)).toBeNull();
    expect(evaluateTransformed('sqrt', { a: 0, b: 1, h: 2, k: 3 }, 2)).toBe(3);
    expect(evaluateTransformed('sqrt', { a: 0, b: -1, h: 2, k: 3 }, 1)).toBe(3);
    expect(evaluateTransformed('sqrt', { a: 0, b: -1, h: 2, k: 3 }, 3)).toBeNull();

    expect(evaluateTransformed('log2', { a: 0, b: 1, h: 1, k: -2 }, 1)).toBeNull();
    expect(evaluateTransformed('log2', { a: 0, b: 1, h: 1, k: -2 }, 2)).toBe(-2);
    expect(evaluateTransformed('log2', { a: 0, b: -1, h: 1, k: -2 }, 0)).toBe(-2);
    expect(evaluateTransformed('log2', { a: 0, b: -1, h: 1, k: -2 }, 2)).toBeNull();

    expect(evaluateTransformed('inv', { a: 0, b: 1, h: 4, k: 1 }, 4)).toBeNull();
    expect(evaluateTransformed('inv', { a: 0, b: 1, h: 4, k: 1 }, 5)).toBe(1);
  });

  it('handles b = 0 consistently across functions', () => {
    expect(evaluateTransformed('quad', { a: 2, b: 0, h: 3, k: 1 }, 5)).toBe(1);
    expect(evaluateTransformed('exp', { a: 2, b: 0, h: 3, k: 1 }, 5)).toBe(3);
    expect(evaluateTransformed('inv', { a: 2, b: 0, h: 3, k: 1 }, 5)).toBeNull();
    expect(evaluateTransformed('log2', { a: 2, b: 0, h: 3, k: 1 }, 5)).toBeNull();
  });

  it('avoids negative zero outputs', () => {
    const val = evaluateTransformed('quad', { a: -1, b: 1, h: 0, k: 0 }, 0);
    expect(Object.is(val, -0)).toBe(false);
    expect(val).toBe(0);
  });
});

describe('anchor points', () => {
  it('computes exact anchor points for all 7 functions', () => {
    expect(getAnchorPoint('quad', { a: 2, b: 1, h: 3, k: -1 })).toMatchObject({ x: 3, y: -1, kind: 'solid' });
    expect(getAnchorPoint('abs', { a: -1, b: 1, h: -2, k: 4 })).toMatchObject({ x: -2, y: 4, kind: 'solid' });
    expect(getAnchorPoint('sqrt', { a: 1, b: -1, h: 2, k: 3 })).toMatchObject({ x: 2, y: 3, kind: 'solid' });
    expect(getAnchorPoint('exp', { a: 3, b: 1, h: 1, k: 2 })).toMatchObject({ x: 1, y: 5, kind: 'solid' });
    expect(getAnchorPoint('exp', { a: 0, b: 1, h: 1, k: 2 })).toMatchObject({ x: 1, y: 2, kind: 'solid' });
    expect(getAnchorPoint('sin', { a: 2, b: 2, h: 1, k: -3 })).toMatchObject({ x: 1, y: -3, kind: 'solid' });
    expect(getAnchorPoint('inv', { a: 1, b: 1, h: 2, k: 3 })).toMatchObject({ x: 2, y: 3, kind: 'center' });
    expect(getAnchorPoint('inv', { a: 0, b: 1, h: 2, k: 3 })).toMatchObject({ x: 2, y: 3, kind: 'open' });
    expect(getAnchorPoint('log2', { a: 1, b: 1, h: 2, k: 3 })).toMatchObject({ x: 3, y: 3, kind: 'solid' });
    expect(getAnchorPoint('log2', { a: 1, b: 2, h: 2, k: 3 })).toMatchObject({ x: 2.5, y: 3, kind: 'solid' });
    expect(getAnchorPoint('log2', { a: 0, b: 1, h: 2, k: 3 })).toMatchObject({ x: 2, y: 3, kind: 'open' });
  });

  it('returns null anchor when inv or log2 have b = 0', () => {
    expect(getAnchorPoint('inv', { ...DEFAULT_PARAMS, b: 0 })).toBeNull();
    expect(getAnchorPoint('log2', { ...DEFAULT_PARAMS, b: 0 })).toBeNull();
  });
});

describe('witness points and number helpers', () => {
  it('returns 3 transformed witness points matching (x0/b + h, a*y0 + k)', () => {
    const rows = getWitnessPoints('quad', { a: -2, b: 2, h: 1, k: 3 });
    expect(rows).toHaveLength(3);
    expect(rows[0].transformed).toEqual({ x: 0.5, y: 1 });
    expect(rows[1].transformed).toEqual({ x: 1, y: 3 });
    expect(rows[2].transformed).toEqual({ x: 1.5, y: 1 });
  });

  it('formats pi multiples accurately in LaTeX and plain text', () => {
    expect(formatPiLatex(0)).toBe('0');
    expect(formatPiLatex(Math.PI / 4)).toBe('\\frac{\\pi}{4}');
    expect(formatPiLatex(Math.PI / 2)).toBe('\\frac{\\pi}{2}');
    expect(formatPiLatex((3 * Math.PI) / 4)).toBe('\\frac{3\\pi}{4}');
    expect(formatPiLatex(-Math.PI)).toBe('-\\pi');
    expect(formatPiLatex(2 * Math.PI)).toBe('2\\pi');
    expect(formatPiLatex(1.23)).toBe('1.23');

    expect(formatPiPlain(Math.PI / 2)).toBe('π/2');
    expect(formatPiPlain(-Math.PI)).toBe('-π');
    expect(formatPiPlain(snapToPiQuarter(1.6, -8, 8))).toBe('π/2');
    expect(snapToStep(1.37, 0.25, -4, 4)).toBe(1.25);
  });

  it('formats sine witness points with pi labels in piMode', () => {
    const rows = getWitnessPoints('sin', { a: 1, b: 1, h: Math.PI / 2, k: 0 }, true);
    expect(rows[0].baseXLabel).toBe('0');
    expect(rows[1].baseXLabel).toBe('π/2');
    expect(rows[2].baseXLabel).toBe('π');
    expect(rows[0].transformedXLabel).toBe('π/2');
    expect(rows[1].transformedXLabel).toBe('π');
    expect(rows[2].transformedXLabel).toBe('3π/2');
  });

  it('parses numeric and pi-multiple expressions safely', () => {
    expect(parseNumericOrPi('pi/2')).toBeCloseTo(Math.PI / 2, 6);
    expect(parseNumericOrPi('-π')).toBeCloseTo(-Math.PI, 6);
    expect(parseNumericOrPi('3pi/4')).toBeCloseTo((3 * Math.PI) / 4, 6);
    expect(parseNumericOrPi('-3*pi/2')).toBeCloseTo((-3 * Math.PI) / 2, 6);
    expect(parseNumericOrPi('1,5')).toBe(1.5);
    expect(parseNumericOrPi('abc')).toBeNull();
    expect(parseNumericOrPi('pi/0')).toBeNull();
    expect(parseNumericOrPi('')).toBeNull();
  });
});
