import { describe, expect, it } from 'vitest';
import {
  conditionToMathLiveLatex,
  evaluateCustomAst,
  exprToMathLiveLatex,
  latexToCustomCondition,
  latexToCustomExpr,
  parseCustomFunction,
} from '@/math';

describe('latexToCustom', () => {
  it('converts fractions, nested fractions, and radicals with balanced braces', () => {
    expect(latexToCustomExpr('\\frac{x+1}{x-2}')).toBe('(x+1)/(x-2)');
    expect(latexToCustomExpr('\\frac{1}{\\frac{1}{x}+2}')).toBe('1/((1/x)+2)');
    expect(latexToCustomExpr('\\sqrt{9-x^{2}}')).toBe('sqrt(9-x^2)');
    expect(latexToCustomExpr('\\sqrt[3]{x-1}')).toBe('cbrt(x-1)');
    expect(latexToCustomExpr('\\sqrt[4]{x+2}')).toBe('(x+2)^(1/(4))');

    const parsedFrac = parseCustomFunction(latexToCustomExpr('\\frac{x+1}{x-2}'));
    expect(parsedFrac.ok).toBe(true);
    if (parsedFrac.ok) {
      expect(evaluateCustomAst(parsedFrac.spec, 5)).toBeCloseTo(2, 6);
    }

    const parsedNested = parseCustomFunction(latexToCustomExpr('\\frac{1}{\\frac{1}{x}+2}'));
    expect(parsedNested.ok).toBe(true);
    if (parsedNested.ok) {
      expect(evaluateCustomAst(parsedNested.spec, 0.5)).toBeCloseTo(0.25, 6);
    }
  });

  it('converts absolute values, floor, ceil, logs, trig powers, inverses, and pi spacing', () => {
    expect(latexToCustomExpr('\\left|x-1\\right|-\\left|x+2\\right|')).toBe('abs(x-1)-abs(x+2)');
    expect(latexToCustomExpr('\\left|\\left|x\\right|-2\\right|')).toBe('abs(abs(x)-2)');
    expect(latexToCustomExpr('\\lfloor x \\rfloor')).toBe('floor(x)');
    expect(latexToCustomExpr('\\lceil x+1 \\rceil')).toBe('ceil(x+1)');
    expect(latexToCustomExpr('\\log_2(x+1)')).toBe('log2(x+1)');
    expect(latexToCustomExpr('\\log_{10}(x)')).toBe('log(x)');
    expect(latexToCustomExpr('\\sin^{-1}(x)')).toBe('arcsin(x)');
    expect(latexToCustomExpr('\\cos^{-1}(x)')).toBe('arccos(x)');
    expect(latexToCustomExpr('\\tan^{-1}(x)')).toBe('arctan(x)');
    expect(latexToCustomExpr('\\sin^{2}(x)')).toBe('(sin(x))^2');
    expect(latexToCustomExpr('\\sin x')).toBe('sin(x)');
    expect(latexToCustomExpr('\\pi x')).toBe('pi x');
    expect(latexToCustomExpr('e^{-x^{2}}')).toBe('e^(-x^2)');

    const parsedPiX = parseCustomFunction(latexToCustomExpr('\\pi x'));
    expect(parsedPiX.ok).toBe(true);
    if (parsedPiX.ok) {
      expect(evaluateCustomAst(parsedPiX.spec, 2)).toBeCloseTo(2 * Math.PI, 6);
    }
  });

  it('converts piecewise conditions including fractions, pi, inequalities, and else', () => {
    expect(latexToCustomCondition('-\\frac{\\pi}{2} \\le x \\le \\frac{\\pi}{2}')).toBe(
      '-pi/2 <= x <= pi/2',
    );
    expect(latexToCustomCondition('x \\ge 0')).toBe('x >= 0');
    expect(latexToCustomCondition('x \\neq 2')).toBe('x != 2');
    expect(latexToCustomCondition('\\text{en otro caso}')).toBe('else');
    expect(latexToCustomCondition('else')).toBe('else');
  });

  it('round-trips canonical expressions and conditions cleanly', () => {
    const samples = [
      'sqrt(9 - x^2)',
      'x^3 - 3x',
      '(x + 1)/(x - 2)',
      'e^(-x^2)',
      '|x - 1| - |x + 2|',
      'floor(x)',
      'cbrt(x - 1)',
      'log2(x + 3)',
    ];

    for (const raw of samples) {
      const latex = exprToMathLiveLatex(raw);
      const back = latexToCustomExpr(latex);
      const origParsed = parseCustomFunction(raw);
      const backParsed = parseCustomFunction(back);
      expect(origParsed.ok).toBe(true);
      expect(backParsed.ok).toBe(true);
      if (origParsed.ok && backParsed.ok) {
        for (const x of [-2.5, -1, 0, 1, 2.5]) {
          const y1 = evaluateCustomAst(origParsed.spec, x);
          const y2 = evaluateCustomAst(backParsed.spec, x);
          if (y1 === null) {
            expect(y2).toBeNull();
          } else {
            expect(y2).toBeCloseTo(y1, 5);
          }
        }
      }
    }

    expect(conditionToMathLiveLatex('-pi/2 <= x <= pi/2')).toContain('\\le');
    expect(conditionToMathLiveLatex('-pi/2 <= x <= pi/2')).toContain('\\pi');
    expect(conditionToMathLiveLatex('else')).toBe('\\text{en otro caso}');
    expect(conditionToMathLiveLatex('x >= 0')).toContain('\\ge');
    expect(conditionToMathLiveLatex('x != 1')).toContain('\\neq');
  });
});
