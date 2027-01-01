import { describe, expect, it } from 'vitest';
import {
  CUSTOM_PRESETS,
  customSpecToLatex,
  customSpecToPlainUnicode,
  evaluateCustomAst,
  parseCustomFunction,
  parsePiecewiseBranches,
  serializePiecewiseBranches,
} from '@/math';

function parseOk(raw: string) {
  const res = parseCustomFunction(raw);
  if (!res.ok) {
    throw new Error(`Expected "${raw}" to parse, got error: ${res.error}`);
  }
  return res.spec;
}

describe('customParser', () => {
  it('enforces standard mathematical precedence and right-associative powers', () => {
    expect(evaluateCustomAst(parseOk('-x^2'), 3)).toBe(-9);
    expect(evaluateCustomAst(parseOk('(-x)^2'), 3)).toBe(9);
    expect(evaluateCustomAst(parseOk('2^3^2'), 0)).toBe(512);
    expect(evaluateCustomAst(parseOk('2^-x'), 2)).toBeCloseTo(0.25, 6);
    expect(evaluateCustomAst(parseOk('1 + 2 * 3 - 4 / 2'), 0)).toBe(5);
  });

  it('supports natural implicit multiplication and grouping delimiters', () => {
    expect(evaluateCustomAst(parseOk('2x'), 4)).toBe(8);
    expect(evaluateCustomAst(parseOk('3(x - 1)'), 4)).toBe(9);
    expect(evaluateCustomAst(parseOk('(x + 1)(x - 2)'), 3)).toBe(4);
    expect(evaluateCustomAst(parseOk('2sin(x)'), Math.PI / 2)).toBe(2);
    expect(evaluateCustomAst(parseOk('x sqrt(x)'), 4)).toBe(8);
    expect(evaluateCustomAst(parseOk('xsqrt(x)'), 4)).toBe(8);
    expect(evaluateCustomAst(parseOk('2pi'), 0)).toBeCloseTo(2 * Math.PI, 6);
    expect(evaluateCustomAst(parseOk('pi x'), 2)).toBeCloseTo(2 * Math.PI, 6);
    expect(evaluateCustomAst(parseOk('|x|x'), -3)).toBe(-9);
    expect(evaluateCustomAst(parseOk('|x - 1| - |x + 2|'), 0)).toBe(-1);
    expect(evaluateCustomAst(parseOk('|x^2 - 4|'), 1)).toBe(3);
    expect(evaluateCustomAst(parseOk('||x| - 2|'), -5)).toBe(3);
    expect(evaluateCustomAst(parseOk('[x + 1] * 2'), 3)).toBe(8);
    expect(evaluateCustomAst(parseOk('|x||x + 1|'), -3)).toBe(6);
  });

  it('supports all standard precalculus functions case-insensitively', () => {
    expect(evaluateCustomAst(parseOk('SIN(x)'), Math.PI / 6)).toBeCloseTo(0.5, 6);
    expect(evaluateCustomAst(parseOk('cos(x)'), 0)).toBe(1);
    expect(evaluateCustomAst(parseOk('tan(x)'), Math.PI / 4)).toBeCloseTo(1, 6);
    expect(evaluateCustomAst(parseOk('tan(pi/2)'), 0)).toBeNull();
    expect(evaluateCustomAst(parseOk('csc(x)'), Math.PI / 6)).toBeCloseTo(2, 6);
    expect(evaluateCustomAst(parseOk('csc(0)'), 0)).toBeNull();
    expect(evaluateCustomAst(parseOk('sec(x)'), Math.PI / 3)).toBeCloseTo(2, 6);
    expect(evaluateCustomAst(parseOk('cot(x)'), Math.PI / 4)).toBeCloseTo(1, 6);
    expect(evaluateCustomAst(parseOk('arcsin(x)'), 1)).toBeCloseTo(Math.PI / 2, 6);
    expect(evaluateCustomAst(parseOk('arccos(x)'), 1)).toBe(0);
    expect(evaluateCustomAst(parseOk('arctan(x)'), 1)).toBeCloseTo(Math.PI / 4, 6);
    expect(evaluateCustomAst(parseOk('asin(2)'), 0)).toBeNull();
    expect(evaluateCustomAst(parseOk('sqrt(x)'), 9)).toBe(3);
    expect(evaluateCustomAst(parseOk('sqrt(-1)'), 0)).toBeNull();
    expect(evaluateCustomAst(parseOk('cbrt(x)'), -8)).toBe(-2);
    expect(evaluateCustomAst(parseOk('abs(x)'), -5)).toBe(5);
    expect(evaluateCustomAst(parseOk('ln(e^2)'), 0)).toBeCloseTo(2, 6);
    expect(evaluateCustomAst(parseOk('log(100)'), 0)).toBe(2);
    expect(evaluateCustomAst(parseOk('log10(1000)'), 0)).toBe(3);
    expect(evaluateCustomAst(parseOk('log2(8)'), 0)).toBe(3);
    expect(evaluateCustomAst(parseOk('ln(0)'), 0)).toBeNull();
    expect(evaluateCustomAst(parseOk('exp(1)'), 0)).toBeCloseTo(Math.E, 6);
    expect(evaluateCustomAst(parseOk('floor(x)'), 2.9)).toBe(2);
    expect(evaluateCustomAst(parseOk('floor(x)'), 2)).toBe(2);
    expect(evaluateCustomAst(parseOk('ceil(x)'), 2.1)).toBe(3);
    expect(evaluateCustomAst(parseOk('round(x)'), 2.6)).toBe(3);
    expect(evaluateCustomAst(parseOk('sign(x)'), -4)).toBe(-1);
    expect(evaluateCustomAst(parseOk('sgn(x)'), 0)).toBe(0);
    expect(evaluateCustomAst(parseOk('sgn(x)'), 7)).toBe(1);
  });

  it('tolerates Unicode math symbols and leading f(x) =', () => {
    const semi = parseOk('√(9 − x²)');
    expect(evaluateCustomAst(semi, 0)).toBe(3);
    expect(evaluateCustomAst(semi, 3)).toBe(0);
    expect(evaluateCustomAst(semi, 4)).toBeNull();

    const cubic = parseOk('f(x) = x³ − 3×x');
    expect(evaluateCustomAst(cubic, 2)).toBe(2);
    expect(evaluateCustomAst(parseOk('6 ÷ 2 · x'), 3)).toBe(9);
    expect(evaluateCustomAst(parseOk('sin(π/2)'), 0)).toBe(1);
    expect(evaluateCustomAst(parseOk('√9 − x²'), 2)).toBe(-1);
  });

  it('parses piecewise expressions with comma, colon, si, chained ranges, and else/otro', () => {
    const jump = parseOk('{ x^2, x < 0; x + 1, x >= 0 }');
    expect(evaluateCustomAst(jump, -2)).toBe(4);
    expect(evaluateCustomAst(jump, 0)).toBe(1);
    expect(evaluateCustomAst(jump, 3)).toBe(4);

    const siSyntax = parseOk('{ x^2 si x < 0; 2 - x si x >= 0 }');
    expect(evaluateCustomAst(siSyntax, -3)).toBe(9);
    expect(evaluateCustomAst(siSyntax, 2)).toBe(0);

    const colonSyntax = parseOk('{ -1 : x < -pi/2; sin(x) : -pi/2 <= x <= pi/2; 1 : otro }');
    expect(evaluateCustomAst(colonSyntax, -3)).toBe(-1);
    expect(evaluateCustomAst(colonSyntax, 0)).toBe(0);
    expect(evaluateCustomAst(colonSyntax, 5)).toBe(1);

    const withHole = parseOk('{ x^2, x < 1; x + 1, x > 1 }');
    expect(evaluateCustomAst(withHole, 0.99)).toBeCloseTo(0.9801, 4);
    expect(evaluateCustomAst(withHole, 1)).toBeNull();
    expect(evaluateCustomAst(withHole, 1.01)).toBeCloseTo(2.01, 4);

    const eqNeq = parseOk('{ 5, x = 2; x, x != 2 }');
    expect(evaluateCustomAst(eqNeq, 2)).toBe(5);
    expect(evaluateCustomAst(eqNeq, 3)).toBe(3);

    const revRange = parseOk('{ 10, 2 >= x > -1; 0, else }');
    expect(evaluateCustomAst(revRange, 0)).toBe(10);
    expect(evaluateCustomAst(revRange, -1)).toBe(0);
  });

  it('round-trips piecewise branches between visual editor and expression string', () => {
    const branches = [
      { exprText: '-x - 1', condText: 'x < -1' },
      { exprText: 'x^2', condText: '-1 <= x <= 1' },
      { exprText: '2 - x', condText: 'x > 1' },
    ];
    const serialized = serializePiecewiseBranches(branches);
    expect(serialized).toBe('{ -x - 1, x < -1; x^2, -1 <= x <= 1; 2 - x, x > 1 }');
    expect(parsePiecewiseBranches(serialized)).toEqual(branches);
    expect(parseCustomFunction(serialized).ok).toBe(true);
  });

  it('returns clear Spanish error messages for malformed inputs', () => {
    const errOf = (raw: string) => {
      const res = parseCustomFunction(raw);
      expect(res.ok).toBe(false);
      return res.ok ? '' : res.error;
    };

    expect(errOf('')).toMatch(/Escribe una expresión/i);
    expect(errOf('(x + 1')).toMatch(/Paréntesis sin cerrar/i);
    expect(errOf('x + 1)')).toMatch(/Paréntesis de cierre inesperado/i);
    expect(errOf('|x + 1')).toMatch(/valor absoluto/i);
    expect(errOf('t^2')).toMatch(/Variable desconocida "t"/i);
    expect(errOf('x +')).toMatch(/Falta una expresión después de "\+"/i);
    expect(errOf('sin()')).toMatch(/Falta el argumento/i);
    expect(errOf('{ x^2, x < 0')).toMatch(/Llave/i);
    expect(errOf('{ x^2, else; x, x >= 0 }')).toMatch(/último tramo/i);
    expect(errOf('{ x^2, 3 <= x <= 1 }')).toMatch(/Rango inválido/i);
    expect(errOf('{ x^2, x < x + 1 }')).toMatch(/no deben depender de x/i);
  });

  it('parses all 8 classic Precalculus presets and formats LaTeX + Unicode cleanly', () => {
    expect(CUSTOM_PRESETS).toHaveLength(8);
    for (const preset of CUSTOM_PRESETS) {
      const spec = parseOk(preset.expr);
      const latex = customSpecToLatex(spec);
      const unicode = customSpecToPlainUnicode(spec);
      expect(latex.length).toBeGreaterThan(0);
      expect(unicode.length).toBeGreaterThan(0);
    }

    expect(customSpecToLatex(parseOk('(x + 1)/(x - 2)'))).toBe('\\frac{x + 1}{x - 2}');
    expect(customSpecToLatex(parseOk('sqrt(9 - x^2)'))).toBe('\\sqrt{9 - x^2}');
    expect(customSpecToLatex(parseOk('cbrt(x)'))).toBe('\\sqrt[3]{x}');
    expect(customSpecToLatex(parseOk('|x - 1|'))).toBe('\\left|x - 1\\right|');
    expect(customSpecToLatex(parseOk('floor(x)'))).toBe('\\lfloor x \\rfloor');
    expect(customSpecToLatex(parseOk('{ x^2, x < 0; x + 1, x >= 0 }'))).toContain('\\begin{cases}');
    expect(customSpecToLatex(parseOk('pi x'))).toBe('\\pi x');
    expect(customSpecToLatex(parseOk('pix'))).toBe('\\pi x');
    expect(customSpecToLatex(parseOk('pi * e'))).toBe('\\pi e');
    expect(customSpecToLatex(parseOk('x - -1'))).toBe('x - (-1)');
    expect(customSpecToLatex(parseOk('x + -2'))).toBe('x + (-2)');
    expect(customSpecToPlainUnicode(parseOk('x - -1'))).toBe('x − (−1)');
    expect(customSpecToPlainUnicode(parseOk('sqrt(9 - x^2)'))).toBe('√(9 − x²)');
    expect(customSpecToPlainUnicode(parseOk('floor(x)'))).toBe('⌊x⌋');
  });
});
