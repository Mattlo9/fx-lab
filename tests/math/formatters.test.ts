import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  PARAM_COLORS_LIGHT,
  computeExpandedC,
  computeHFromExpandedC,
  formatAlgebraicBridgeLatex,
  formatEquationLatex,
} from '@/math';

describe('formatEquationLatex', () => {
  it('renders clean identity equations without redundant 1 or + 0', () => {
    expect(formatEquationLatex('quad', DEFAULT_PARAMS)).toBe('g(x) = x^2');
    expect(formatEquationLatex('abs', DEFAULT_PARAMS)).toBe('g(x) = \\left|x\\right|');
    expect(formatEquationLatex('sqrt', DEFAULT_PARAMS)).toBe('g(x) = \\sqrt{x}');
    expect(formatEquationLatex('exp', DEFAULT_PARAMS)).toBe('g(x) = 2^x');
    expect(formatEquationLatex('sin', DEFAULT_PARAMS)).toBe('g(x) = \\sin(x)');
    expect(formatEquationLatex('inv', DEFAULT_PARAMS)).toBe('g(x) = \\frac{1}{x}');
    expect(formatEquationLatex('log2', DEFAULT_PARAMS)).toBe('g(x) = \\log_2(x)');
  });

  it('simplifies negative h into (x + |h|) instead of double negatives', () => {
    expect(formatEquationLatex('quad', { a: 1, b: 1, h: -2, k: 0 })).toBe('g(x) = (x + 2)^2');
    expect(formatEquationLatex('abs', { a: -1, b: 1, h: -3, k: -4 })).toBe(
      'g(x) = -\\left|x + 3\\right| - 4',
    );
    expect(formatEquationLatex('sqrt', { a: 2, b: 1, h: 1.5, k: 3 })).toBe(
      'g(x) = 2\\sqrt{x - 1.5} + 3',
    );
  });

  it('handles critical exponential 2^x formatting pitfalls', () => {
    expect(formatEquationLatex('exp', { a: 3, b: 1, h: 1, k: 0 })).toBe('g(x) = 3 \\cdot 2^{x - 1}');
    expect(formatEquationLatex('exp', { a: 3, b: 1, h: 1, k: 0 })).not.toContain('32^');

    expect(formatEquationLatex('exp', { a: -1, b: 1, h: 2, k: 4 })).toBe('g(x) = -2^{x - 2} + 4');
    expect(formatEquationLatex('exp', { a: -1, b: 1, h: 2, k: 4 })).not.toContain('(-2)');

    expect(formatEquationLatex('exp', { a: -2.5, b: 1, h: -1, k: -3 })).toBe(
      'g(x) = -2.5 \\cdot 2^{x + 1} - 3',
    );
  });

  it('formats a = 0 with explicit domain restrictions when restricted', () => {
    expect(formatEquationLatex('quad', { a: 0, b: 1, h: 2, k: 5 })).toBe('g(x) = 5');
    expect(formatEquationLatex('exp', { a: 0, b: 1, h: 2, k: 0 })).toBe('g(x) = 0');
    expect(formatEquationLatex('sqrt', { a: 0, b: 1, h: 2, k: 3 })).toBe(
      'g(x) = 3 \\quad (x \\ge 2)',
    );
    expect(formatEquationLatex('sqrt', { a: 0, b: -1, h: 2, k: 3 })).toBe(
      'g(x) = 3 \\quad (x \\le 2)',
    );
    expect(formatEquationLatex('log2', { a: 0, b: 1, h: -1, k: 4 })).toBe(
      'g(x) = 4 \\quad (x > -1)',
    );
    expect(formatEquationLatex('log2', { a: 0, b: -1, h: -1, k: 4 })).toBe(
      'g(x) = 4 \\quad (x < -1)',
    );
    expect(formatEquationLatex('inv', { a: 0, b: 1, h: 3, k: -2 })).toBe(
      'g(x) = -2 \\quad (x \\neq 3)',
    );
  });

  it('formats rational inv with clean leading minus sign', () => {
    expect(formatEquationLatex('inv', { a: -1, b: 1, h: 2, k: 1 })).toBe(
      'g(x) = -\\frac{1}{x - 2} + 1',
    );
    expect(formatEquationLatex('inv', { a: 2, b: 1, h: -3, k: 0 })).toBe(
      'g(x) = \\frac{2}{x + 3}',
    );
  });

  it('formats horizontal parameter b cleanly including b = -1 and b = 0', () => {
    expect(formatEquationLatex('sqrt', { a: 1, b: -1, h: 2, k: 0 })).toBe(
      'g(x) = \\sqrt{-(x - 2)}',
    );
    expect(formatEquationLatex('sqrt', { a: 1, b: -1, h: 0, k: 0 })).toBe('g(x) = \\sqrt{-x}');
    expect(formatEquationLatex('sin', { a: 2, b: 2, h: 1, k: -1 })).toBe(
      'g(x) = 2\\sin\\left(2(x - 1)\\right) - 1',
    );
    expect(formatEquationLatex('quad', { a: 3, b: 0, h: 1, k: 2 })).toBe('g(x) = 2');
    expect(formatEquationLatex('exp', { a: 3, b: 0, h: 1, k: 2 })).toBe('g(x) = 5');
    expect(formatEquationLatex('inv', { a: 1, b: 0, h: 1, k: 2 })).toBe(
      'g(x) = \\text{No definida}',
    );
    expect(formatEquationLatex('log2', { a: 1, b: 0, h: 1, k: 2 })).toBe(
      'g(x) = \\text{No definida}',
    );
  });

  it('supports synchronized color-coded LaTeX and piMode for sin', () => {
    const colored = formatEquationLatex(
      'quad',
      { a: -2, b: 0.5, h: 3, k: 4 },
      { colorCoded: true, colors: PARAM_COLORS_LIGHT },
    );
    expect(colored).toContain(`\\textcolor{${PARAM_COLORS_LIGHT.a}}{-2}`);
    expect(colored).toContain(`\\textcolor{${PARAM_COLORS_LIGHT.b}}{0.5}`);
    expect(colored).toContain(`\\textcolor{${PARAM_COLORS_LIGHT.h}}{3}`);
    expect(colored).toContain(`\\textcolor{${PARAM_COLORS_LIGHT.k}}{4}`);

    expect(
      formatEquationLatex(
        'sin',
        { a: 1, b: 1, h: Math.PI / 2, k: 0 },
        { piMode: true },
      ),
    ).toBe('g(x) = \\sin\\left(x - \\frac{\\pi}{2}\\right)');

    expect(
      formatEquationLatex(
        'sin',
        { a: 1, b: 1, h: -Math.PI, k: 1 },
        { piMode: true, includePrefix: false },
      ),
    ).toBe('\\sin(x + \\pi) + 1');
  });
});

describe('expanded vs factored form helpers', () => {
  it('converts accurately between h and expanded c = -b * h', () => {
    expect(computeExpandedC(2, 3)).toBe(-6);
    expect(computeExpandedC(-2, 2)).toBe(4);
    expect(computeExpandedC(2, 0)).toBe(0);
    expect(computeExpandedC(0, 5)).toBe(0);

    expect(computeHFromExpandedC(2, -6)).toBe(3);
    expect(computeHFromExpandedC(-2, 4)).toBe(2);
    expect(computeHFromExpandedC(-1, 4)).toBe(4);
    expect(computeHFromExpandedC(2, 0)).toBe(0);
    expect(computeHFromExpandedC(0, 4)).toBeNull();
  });

  it('formats all 7 base functions cleanly in expanded bx + c form', () => {
    const params = { a: 1, b: 2, h: 3, k: 0 };
    expect(formatEquationLatex('quad', params, { form: 'expanded' })).toBe('g(x) = (2x - 6)^2');
    expect(formatEquationLatex('abs', params, { form: 'expanded' })).toBe(
      'g(x) = \\left|2x - 6\\right|',
    );
    expect(formatEquationLatex('sqrt', params, { form: 'expanded' })).toBe(
      'g(x) = \\sqrt{2x - 6}',
    );
    expect(formatEquationLatex('exp', params, { form: 'expanded' })).toBe('g(x) = 2^{2x - 6}');
    expect(formatEquationLatex('sin', params, { form: 'expanded' })).toBe('g(x) = \\sin(2x - 6)');
    expect(formatEquationLatex('inv', params, { form: 'expanded' })).toBe(
      'g(x) = \\frac{1}{2x - 6}',
    );
    expect(formatEquationLatex('log2', params, { form: 'expanded' })).toBe(
      'g(x) = \\log_2(2x - 6)',
    );
  });

  it('handles b = 1, b = -1, negative b with positive c, and c = 0 consistently', () => {
    expect(formatEquationLatex('quad', { a: 1, b: 1, h: 3, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = (x - 3)^2',
    );
    expect(formatEquationLatex('quad', { a: 1, b: 1, h: -3, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = (x + 3)^2',
    );
    expect(formatEquationLatex('sqrt', { a: 1, b: -1, h: 4, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = \\sqrt{-x + 4}',
    );
    expect(formatEquationLatex('sqrt', { a: 1, b: -2, h: 2, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = \\sqrt{-2x + 4}',
    );
    expect(formatEquationLatex('log2', { a: 1, b: -3, h: 2, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = \\log_2(-3x + 6)',
    );
    expect(formatEquationLatex('quad', { a: 1, b: 2, h: 0, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = (2x)^2',
    );
    expect(formatEquationLatex('sqrt', { a: 1, b: -1, h: 0, k: 0 }, { form: 'expanded' })).toBe(
      'g(x) = \\sqrt{-x}',
    );
  });

  it('supports color coding and piMode in expanded form', () => {
    const colored = formatEquationLatex(
      'sqrt',
      { a: 1, b: -2, h: 2, k: 0 },
      { form: 'expanded', colorCoded: true, colors: PARAM_COLORS_LIGHT },
    );
    expect(colored).toContain(`\\textcolor{${PARAM_COLORS_LIGHT.b}}{-2}x`);
    expect(colored).toContain(`+ \\textcolor{${PARAM_COLORS_LIGHT.h}}{4}`);

    expect(
      formatEquationLatex(
        'sin',
        { a: 1, b: 2, h: Math.PI / 2, k: 0 },
        { form: 'expanded', piMode: true },
      ),
    ).toBe('g(x) = \\sin(2x - \\pi)');

    expect(
      formatEquationLatex(
        'sin',
        { a: 1, b: 2, h: -Math.PI / 4, k: 0 },
        { form: 'expanded', piMode: true },
      ),
    ).toBe('g(x) = \\sin\\left(2x + \\frac{\\pi}{2}\\right)');
  });

  it('formats algebraic bridge only when b != 0, b != 1, and h != 0', () => {
    expect(formatAlgebraicBridgeLatex({ a: 1, b: 1, h: 3, k: 0 })).toBeNull();
    expect(formatAlgebraicBridgeLatex({ a: 1, b: 2, h: 0, k: 0 })).toBeNull();
    expect(formatAlgebraicBridgeLatex({ a: 1, b: 0, h: 3, k: 0 })).toBeNull();

    expect(
      formatAlgebraicBridgeLatex({ a: 1, b: 2, h: 3, k: 0 }, { form: 'expanded' }),
    ).toBe('2x - 6 = 2(x - 3) \\;\\;(h = -\\tfrac{-6}{2} = 3)');

    expect(
      formatAlgebraicBridgeLatex({ a: 1, b: 2, h: 3, k: 0 }, { form: 'factored' }),
    ).toBe('2(x - 3) = 2x - 6 \\;\\;(c = -6)');

    expect(
      formatAlgebraicBridgeLatex(
        { a: 1, b: -1, h: 2, k: 0 },
        { form: 'expanded', colorCoded: true, colors: PARAM_COLORS_LIGHT },
      ),
    ).toBe(
      `\\textcolor{${PARAM_COLORS_LIGHT.b}}{-}x + \\textcolor{${PARAM_COLORS_LIGHT.h}}{2} = \\textcolor{${PARAM_COLORS_LIGHT.b}}{-}(x - \\textcolor{${PARAM_COLORS_LIGHT.h}}{2}) \\;\\;(h = -\\tfrac{\\textcolor{${PARAM_COLORS_LIGHT.h}}{2}}{\\textcolor{${PARAM_COLORS_LIGHT.b}}{-1}} = \\textcolor{${PARAM_COLORS_LIGHT.h}}{2})`,
    );

    expect(
      formatAlgebraicBridgeLatex(
        { a: 1, b: 2, h: Math.PI / 2, k: 0 },
        { form: 'expanded', piMode: true },
      ),
    ).toBe('2x - \\pi = 2(x - \\frac{\\pi}{2}) \\;\\;(h = -\\tfrac{-\\pi}{2} = \\frac{\\pi}{2})');
  });
});
