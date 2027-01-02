import { describe, expect, it } from 'vitest';
import { detectBaseFamilyTransform, parseCustomFunction } from '@/math';

function detect(raw: string, piAxisEnabled = true) {
  const parsed = parseCustomFunction(raw);
  if (!parsed.ok) throw new Error(`Failed to parse ${raw}: ${parsed.error}`);
  return detectBaseFamilyTransform(parsed.spec, { piAxisEnabled });
}

describe('detectBaseFamilyTransform', () => {
  it('detects all 14 algebraic and transcendental families with exact params and form', () => {
    const sqrtExp = detect('-2*sqrt(4 - 2x) + 3');
    expect(sqrtExp).toMatchObject({
      fn: 'sqrt',
      params: { a: -2, b: -2, h: 2, k: 3 },
      equationForm: 'expanded',
      needsAdvancedMode: true,
    });

    const sinExp = detect('3*sin(2x - pi) - 1');
    expect(sinExp).toMatchObject({
      fn: 'sin',
      params: { a: 3, b: 2, k: -1 },
      equationForm: 'expanded',
      needsAdvancedMode: true,
    });
    expect(sinExp?.params.h).toBeCloseTo(Math.PI / 2, 6);

    const lnExp = detect('ln(6 - 3x)');
    expect(lnExp).toMatchObject({
      fn: 'ln',
      params: { a: 1, b: -3, h: 2, k: 0 },
      equationForm: 'expanded',
      needsAdvancedMode: true,
    });

    expect(detect('2*(x - 1)^2 + 3')).toMatchObject({
      fn: 'quad',
      params: { a: 2, b: 1, h: 1, k: 3 },
      equationForm: 'factored',
      needsAdvancedMode: false,
    });

    // Completing the square for expanded quadratic Ax^2 + Bx + C
    expect(detect('2x^2 - 8x + 5')).toMatchObject({
      fn: 'quad',
      params: { a: 2, b: 1, h: 2, k: -3 },
      equationForm: 'factored',
      needsAdvancedMode: false,
    });

    expect(detect('-(x + 2)^3 + 1')).toMatchObject({
      fn: 'cube',
      params: { a: -1, b: 1, h: -2, k: 1 },
    });

    expect(detect('0.5*|x - 3| - 2')).toMatchObject({
      fn: 'abs',
      params: { a: 0.5, b: 1, h: 3, k: -2 },
    });

    expect(detect('cbrt(x + 1) - 4')).toMatchObject({
      fn: 'cbrt',
      params: { a: 1, b: 1, h: -1, k: -4 },
    });

    expect(detect('2/(x - 1) + 4')).toMatchObject({
      fn: 'inv',
      params: { a: 2, b: 1, h: 1, k: 4 },
    });

    expect(detect('-1/(x - 2)^2 + 3')).toMatchObject({
      fn: 'inv2',
      params: { a: -1, b: 1, h: 2, k: 3 },
    });

    expect(detect('2^(x - 1) + 3')).toMatchObject({
      fn: 'exp',
      params: { a: 1, b: 1, h: 1, k: 3 },
    });

    expect(detect('e^(x - 1) - 2')).toMatchObject({
      fn: 'expE',
      params: { a: 1, b: 1, h: 1, k: -2 },
    });

    expect(detect('2*log2(x + 2) - 1')).toMatchObject({
      fn: 'log2',
      params: { a: 2, b: 1, h: -2, k: -1 },
    });

    expect(detect('-cos(x - pi/2) + 1')).toMatchObject({
      fn: 'cos',
      params: { a: -1, b: 1, k: 1 },
    });

    expect(detect('tan(2*(x - pi/4))')).toMatchObject({
      fn: 'tan',
      params: { a: 1, b: 2, k: 0 },
      equationForm: 'factored',
      needsAdvancedMode: true,
    });
  });

  it('rejects out-of-bounds parameters and non-family or piecewise expressions', () => {
    expect(detect('10*x^2')).toBeNull();
    expect(detect('sqrt(x - 20)')).toBeNull();
    expect(detect('sqrt(9 - x^2)')).toBeNull();
    expect(detect('x^3 - 3x')).toBeNull();
    expect(detect('(x + 1)/(x - 2)')).toBeNull();
    expect(detect('e^(-x^2)')).toBeNull();
    expect(detect('{ x^2, x < 0; x + 1, x >= 0 }')).toBeNull();
  });
});
