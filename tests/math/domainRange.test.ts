import { describe, expect, it } from 'vitest';
import { PARAM_COLORS_LIGHT, computeDomainRange, type BaseFnId, type TransformParams } from '@/math';

interface MatrixCase {
  label: string;
  fn: BaseFnId;
  params: TransformParams;
  domain: string;
  range: string;
  isEmpty?: boolean;
  isConstant?: boolean;
}

const DOMAIN_RANGE_MATRIX: MatrixCase[] = [
  // quad
  { label: 'quad a>0', fn: 'quad', params: { a: 2, b: 1, h: 3, k: -1 }, domain: '(-\\infty, \\infty)', range: '[-1, \\infty)' },
  { label: 'quad a<0 b<0', fn: 'quad', params: { a: -2, b: -1, h: 3, k: 4 }, domain: '(-\\infty, \\infty)', range: '(-\\infty, 4]' },
  { label: 'quad a=0', fn: 'quad', params: { a: 0, b: 1, h: 3, k: 5 }, domain: '(-\\infty, \\infty)', range: '\\{5\\}', isConstant: true },
  { label: 'quad b=0', fn: 'quad', params: { a: 3, b: 0, h: 3, k: 5 }, domain: '(-\\infty, \\infty)', range: '\\{5\\}', isConstant: true },
  // abs
  { label: 'abs a>0', fn: 'abs', params: { a: 1.5, b: 1, h: -2, k: 0 }, domain: '(-\\infty, \\infty)', range: '[0, \\infty)' },
  { label: 'abs a<0', fn: 'abs', params: { a: -1, b: 2, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '(-\\infty, 3]' },
  { label: 'abs a=0', fn: 'abs', params: { a: 0, b: 1, h: 1, k: -4 }, domain: '(-\\infty, \\infty)', range: '\\{-4\\}', isConstant: true },
  { label: 'abs b=0', fn: 'abs', params: { a: -2, b: 0, h: 1, k: -4 }, domain: '(-\\infty, \\infty)', range: '\\{-4\\}', isConstant: true },
  // sqrt
  { label: 'sqrt a>0 b>0', fn: 'sqrt', params: { a: 2, b: 1, h: 3, k: -2 }, domain: '[3, \\infty)', range: '[-2, \\infty)' },
  { label: 'sqrt a<0 b>0', fn: 'sqrt', params: { a: -2, b: 1, h: -1, k: 3 }, domain: '[-1, \\infty)', range: '(-\\infty, 3]' },
  { label: 'sqrt a>0 b<0', fn: 'sqrt', params: { a: 1, b: -1, h: 2, k: 4 }, domain: '(-\\infty, 2]', range: '[4, \\infty)' },
  { label: 'sqrt a<0 b<0', fn: 'sqrt', params: { a: -1, b: -1, h: 2, k: 4 }, domain: '(-\\infty, 2]', range: '(-\\infty, 4]' },
  { label: 'sqrt a=0 b>0', fn: 'sqrt', params: { a: 0, b: 1, h: 2, k: 4 }, domain: '[2, \\infty)', range: '\\{4\\}', isConstant: true },
  { label: 'sqrt a=0 b<0', fn: 'sqrt', params: { a: 0, b: -1, h: 2, k: 4 }, domain: '(-\\infty, 2]', range: '\\{4\\}', isConstant: true },
  { label: 'sqrt b=0', fn: 'sqrt', params: { a: 2, b: 0, h: 2, k: 4 }, domain: '(-\\infty, \\infty)', range: '\\{4\\}', isConstant: true },
  // exp
  { label: 'exp a>0', fn: 'exp', params: { a: 2, b: 1, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '(3, \\infty)' },
  { label: 'exp a<0', fn: 'exp', params: { a: -1, b: 1, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '(-\\infty, 3)' },
  { label: 'exp a=0', fn: 'exp', params: { a: 0, b: 1, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
  { label: 'exp b=0', fn: 'exp', params: { a: 2, b: 0, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{5\\}', isConstant: true },
  // sin
  { label: 'sin a>0', fn: 'sin', params: { a: 3, b: 2, h: 0, k: -1 }, domain: '(-\\infty, \\infty)', range: '[-4, 2]' },
  { label: 'sin a<0', fn: 'sin', params: { a: -2, b: 1, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '[1, 5]' },
  { label: 'sin a=0', fn: 'sin', params: { a: 0, b: 1, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
  { label: 'sin b=0', fn: 'sin', params: { a: 2, b: 0, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
  // inv
  { label: 'inv a>0 b>0', fn: 'inv', params: { a: 1, b: 1, h: 2, k: -3 }, domain: '(-\\infty, 2) \\cup (2, \\infty)', range: '(-\\infty, -3) \\cup (-3, \\infty)' },
  { label: 'inv a<0 b<0', fn: 'inv', params: { a: -2, b: -1, h: -1, k: 4 }, domain: '(-\\infty, -1) \\cup (-1, \\infty)', range: '(-\\infty, 4) \\cup (4, \\infty)' },
  { label: 'inv a=0', fn: 'inv', params: { a: 0, b: 1, h: 2, k: -3 }, domain: '(-\\infty, 2) \\cup (2, \\infty)', range: '\\{-3\\}', isConstant: true },
  { label: 'inv b=0', fn: 'inv', params: { a: 1, b: 0, h: 2, k: -3 }, domain: '\\emptyset', range: '\\emptyset', isEmpty: true },
  // log2
  { label: 'log2 a>0 b>0', fn: 'log2', params: { a: 2, b: 1, h: -1, k: 3 }, domain: '(-1, \\infty)', range: '(-\\infty, \\infty)' },
  { label: 'log2 a<0 b<0', fn: 'log2', params: { a: -2, b: -1, h: 4, k: 3 }, domain: '(-\\infty, 4)', range: '(-\\infty, \\infty)' },
  { label: 'log2 a=0 b>0', fn: 'log2', params: { a: 0, b: 1, h: 4, k: 3 }, domain: '(4, \\infty)', range: '\\{3\\}', isConstant: true },
  { label: 'log2 a=0 b<0', fn: 'log2', params: { a: 0, b: -1, h: 4, k: 3 }, domain: '(-\\infty, 4)', range: '\\{3\\}', isConstant: true },
  { label: 'log2 b=0', fn: 'log2', params: { a: 2, b: 0, h: 4, k: 3 }, domain: '\\emptyset', range: '\\emptyset', isEmpty: true },
  // cube & cbrt
  { label: 'cube normal', fn: 'cube', params: { a: -2, b: 1, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '(-\\infty, \\infty)' },
  { label: 'cube a=0', fn: 'cube', params: { a: 0, b: 1, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
  { label: 'cbrt normal', fn: 'cbrt', params: { a: 2, b: -1, h: -2, k: 1 }, domain: '(-\\infty, \\infty)', range: '(-\\infty, \\infty)' },
  { label: 'cbrt b=0', fn: 'cbrt', params: { a: 2, b: 0, h: -2, k: 1 }, domain: '(-\\infty, \\infty)', range: '\\{1\\}', isConstant: true },
  // expE
  { label: 'expE a>0', fn: 'expE', params: { a: 2, b: 1, h: 1, k: -2 }, domain: '(-\\infty, \\infty)', range: '(-2, \\infty)' },
  { label: 'expE a<0', fn: 'expE', params: { a: -1, b: 1, h: 1, k: 4 }, domain: '(-\\infty, \\infty)', range: '(-\\infty, 4)' },
  { label: 'expE b=0', fn: 'expE', params: { a: 2, b: 0, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{5\\}', isConstant: true },
  // ln
  { label: 'ln a>0 b>0', fn: 'ln', params: { a: 1, b: 1, h: 2, k: -1 }, domain: '(2, \\infty)', range: '(-\\infty, \\infty)' },
  { label: 'ln a<0 b<0', fn: 'ln', params: { a: -1, b: -2, h: 3, k: 1 }, domain: '(-\\infty, 3)', range: '(-\\infty, \\infty)' },
  { label: 'ln b=0', fn: 'ln', params: { a: 1, b: 0, h: 3, k: 1 }, domain: '\\emptyset', range: '\\emptyset', isEmpty: true },
  // cos
  { label: 'cos normal', fn: 'cos', params: { a: -2, b: 1, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '[1, 5]' },
  { label: 'cos a=0', fn: 'cos', params: { a: 0, b: 1, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
  { label: 'cos b=0 (cos(0)=1)', fn: 'cos', params: { a: 2, b: 0, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{5\\}', isConstant: true },
  // tan
  { label: 'tan identity', fn: 'tan', params: { a: 1, b: 1, h: 0, k: 0 }, domain: '\\mathbb{R} \\setminus \\left\\{\\frac{\\pi}{2} + n\\pi\\right\\}', range: '(-\\infty, \\infty)' },
  { label: 'tan b=2', fn: 'tan', params: { a: 1, b: 2, h: 0, k: 0 }, domain: '\\mathbb{R} \\setminus \\left\\{\\frac{\\pi}{4} + \\frac{n\\pi}{2}\\right\\}', range: '(-\\infty, \\infty)' },
  { label: 'tan shifted h=1 b=1', fn: 'tan', params: { a: 2, b: 1, h: 1, k: -1 }, domain: '\\mathbb{R} \\setminus \\left\\{1 + \\frac{\\pi}{2} + n\\pi\\right\\}', range: '(-\\infty, \\infty)' },
  { label: 'tan a=0', fn: 'tan', params: { a: 0, b: 1, h: 0, k: 3 }, domain: '\\mathbb{R} \\setminus \\left\\{\\frac{\\pi}{2} + n\\pi\\right\\}', range: '\\{3\\}', isConstant: true },
  { label: 'tan tiny b=0.001', fn: 'tan', params: { a: 1, b: 0.001, h: 0, k: 0 }, domain: '\\mathbb{R} \\setminus \\left\\{\\frac{\\pi}{0.002} + \\frac{n\\pi}{0.001}\\right\\}', range: '(-\\infty, \\infty)' },
  { label: 'tan b=0', fn: 'tan', params: { a: 2, b: 0, h: 0, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
  // inv2
  { label: 'inv2 a>0', fn: 'inv2', params: { a: 1, b: 1, h: 2, k: -3 }, domain: '(-\\infty, 2) \\cup (2, \\infty)', range: '(-3, \\infty)' },
  { label: 'inv2 a<0', fn: 'inv2', params: { a: -2, b: 1, h: -1, k: 4 }, domain: '(-\\infty, -1) \\cup (-1, \\infty)', range: '(-\\infty, 4)' },
  { label: 'inv2 a=0', fn: 'inv2', params: { a: 0, b: 1, h: 2, k: -3 }, domain: '(-\\infty, 2) \\cup (2, \\infty)', range: '\\{-3\\}', isConstant: true },
  { label: 'inv2 b=0', fn: 'inv2', params: { a: 1, b: 0, h: 2, k: -3 }, domain: '\\emptyset', range: '\\emptyset', isEmpty: true },
  // poly
  { label: 'poly identity', fn: 'poly', params: { a: 1, b: 1, h: 0, k: 0 }, domain: '[-4, 4]', range: '[-2, 2]' },
  { label: 'poly transformed', fn: 'poly', params: { a: -2, b: 2, h: 1, k: 3 }, domain: '[-1, 3]', range: '[-1, 7]' },
  { label: 'poly a=0', fn: 'poly', params: { a: 0, b: 2, h: 1, k: 3 }, domain: '[-1, 3]', range: '\\{3\\}', isConstant: true },
  { label: 'poly b=0', fn: 'poly', params: { a: 2, b: 0, h: 1, k: 3 }, domain: '(-\\infty, \\infty)', range: '\\{3\\}', isConstant: true },
];

describe('computeDomainRange', () => {
  it.each(DOMAIN_RANGE_MATRIX)('handles $label', ({ fn, params, domain, range, isEmpty = false, isConstant = false }) => {
    expect(computeDomainRange(fn, params)).toEqual({
      domainLatex: domain,
      rangeLatex: range,
      isEmpty,
      isConstant,
    });
  });

  it('injects parameter colors when colorCoded is enabled', () => {
    const res = computeDomainRange(
      'sqrt',
      { a: 1, b: 1, h: 2, k: 3 },
      { colorCoded: true, colors: PARAM_COLORS_LIGHT },
    );
    expect(res.domainLatex).toBe(`[\\textcolor{${PARAM_COLORS_LIGHT.h}}{2}, \\infty)`);
    expect(res.rangeLatex).toBe(`[\\textcolor{${PARAM_COLORS_LIGHT.k}}{3}, \\infty)`);
  });

  it('formats sin domain with piMode when h is a pi multiple', () => {
    const res = computeDomainRange('sin', { a: 1, b: 1, h: Math.PI / 2, k: 0 }, { piMode: true });
    expect(res.domainLatex).toBe('(-\\infty, \\infty)');
    expect(res.rangeLatex).toBe('[-1, 1]');
  });
});
