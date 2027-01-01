import { PARAM_COLORS_LIGHT, POLY_VERTICES, isTrigFn } from './functions';
import { cleanZero, formatNumber, formatPiLatex, isClose, isZero } from './numbers';
import type { BaseFnId, DomainRangeResult, ParamColors, TransformParams } from './types';

export interface DomainRangeOptions {
  colorCoded?: boolean;
  colors?: ParamColors;
  piMode?: boolean;
}

function wrapColor(text: string, color: string, enabled: boolean): string {
  return enabled ? `\\textcolor{${color}}{${text}}` : text;
}

function gcdInt(x: number, y: number): number {
  let a = Math.abs(Math.round(x));
  let b = Math.abs(Math.round(y));
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function formatSafePositiveDenom(value: number): string {
  const fixed = formatNumber(value, 4);
  if (fixed !== '0') return fixed;
  return value.toExponential(1).replace('+', '');
}

function formatPiTermLatex(numerator: number, denominator: number, withN: boolean): string {
  const g = gcdInt(numerator, denominator);
  const num = Math.round(numerator) / g;
  const den = Math.round(denominator) / g;
  const sym = withN ? 'n\\pi' : '\\pi';

  if (den === 1) {
    return num === 1 ? sym : `${num}${sym}`;
  }
  const numPart = num === 1 ? sym : `${num}${sym}`;
  return `\\frac{${numPart}}{${den}}`;
}

function formatPiTermUnicode(numerator: number, denominator: number, withN: boolean): string {
  const g = gcdInt(numerator, denominator);
  const num = Math.round(numerator) / g;
  const den = Math.round(denominator) / g;
  const sym = withN ? 'nπ' : 'π';

  if (den === 1) {
    return num === 1 ? sym : `${num}${sym}`;
  }
  const numPart = num === 1 ? sym : `${num}${sym}`;
  return `${numPart}/${den}`;
}

export function formatTanExcludedExprLatex(h: number, b: number, hTok: string): string {
  const absB = Math.abs(b);
  let halfStr: string;
  let periodStr: string;

  const scaledB = Math.round(absB * 100);
  if (scaledB > 0 && isClose(absB, scaledB / 100, 1e-6)) {
    halfStr = formatPiTermLatex(100, 2 * scaledB, false);
    periodStr = formatPiTermLatex(100, scaledB, true);
  } else {
    halfStr = `\\frac{\\pi}{${formatSafePositiveDenom(2 * absB)}}`;
    periodStr = `\\frac{n\\pi}{${formatSafePositiveDenom(absB)}}`;
  }

  return isZero(h) ? `${halfStr} + ${periodStr}` : `${hTok} + ${halfStr} + ${periodStr}`;
}

export function formatTanExcludedExprUnicode(h: number, b: number, hStr: string): string {
  const absB = Math.abs(b);
  let halfStr: string;
  let periodStr: string;

  const scaledB = Math.round(absB * 100);
  if (scaledB > 0 && isClose(absB, scaledB / 100, 1e-6)) {
    halfStr = formatPiTermUnicode(100, 2 * scaledB, false);
    periodStr = formatPiTermUnicode(100, scaledB, true);
  } else {
    halfStr = `π/${formatSafePositiveDenom(2 * absB)}`;
    periodStr = `nπ/${formatSafePositiveDenom(absB)}`;
  }

  return isZero(h) ? `${halfStr} + ${periodStr}` : `${hStr} + ${halfStr} + ${periodStr}`;
}

function formatTanExcludedLatex(h: number, b: number, hTok: string): string {
  return `\\mathbb{R} \\setminus \\left\\{${formatTanExcludedExprLatex(h, b, hTok)}\\right\\}`;
}

export function computeDomainRange(
  fn: BaseFnId,
  params: TransformParams,
  options: DomainRangeOptions = {},
): DomainRangeResult {
  const { colorCoded = false, colors = PARAM_COLORS_LIGHT, piMode = false } = options;
  const { a, b, h, k } = params;

  const hStr = piMode && isTrigFn(fn) ? formatPiLatex(h) : formatNumber(h);
  const kStr = formatNumber(k);
  const hTok = wrapColor(hStr, colors.h, colorCoded);
  const kTok = wrapColor(kStr, colors.k, colorCoded);

  const allReals = '(-\\infty, \\infty)';

  switch (fn) {
    case 'quad':
    case 'abs': {
      if (isZero(a) || isZero(b)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const rangeLatex = a > 0 ? `[${kTok}, \\infty)` : `(-\\infty, ${kTok}]`;
      return {
        domainLatex: allReals,
        rangeLatex,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'cube':
    case 'cbrt': {
      if (isZero(a) || isZero(b)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      return {
        domainLatex: allReals,
        rangeLatex: allReals,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'sqrt': {
      if (isZero(b)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const domainLatex = b > 0 ? `[${hTok}, \\infty)` : `(-\\infty, ${hTok}]`;
      if (isZero(a)) {
        return {
          domainLatex,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const rangeLatex = a > 0 ? `[${kTok}, \\infty)` : `(-\\infty, ${kTok}]`;
      return {
        domainLatex,
        rangeLatex,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'exp':
    case 'expE': {
      if (isZero(a)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      if (isZero(b)) {
        const constVal = formatNumber(cleanZero(a + k));
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${constVal}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const rangeLatex = a > 0 ? `(${kTok}, \\infty)` : `(-\\infty, ${kTok})`;
      return {
        domainLatex: allReals,
        rangeLatex,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'sin': {
      if (isZero(a) || isZero(b)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const amp = Math.abs(a);
      const minY = formatNumber(cleanZero(k - amp));
      const maxY = formatNumber(cleanZero(k + amp));
      return {
        domainLatex: allReals,
        rangeLatex: `[${minY}, ${maxY}]`,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'cos': {
      if (isZero(a)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      if (isZero(b)) {
        const constVal = formatNumber(cleanZero(a + k));
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${constVal}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const amp = Math.abs(a);
      const minY = formatNumber(cleanZero(k - amp));
      const maxY = formatNumber(cleanZero(k + amp));
      return {
        domainLatex: allReals,
        rangeLatex: `[${minY}, ${maxY}]`,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'tan': {
      if (isZero(b)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const domainLatex = formatTanExcludedLatex(h, b, hTok);
      if (isZero(a)) {
        return {
          domainLatex,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      return {
        domainLatex,
        rangeLatex: allReals,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'inv': {
      if (isZero(b)) {
        return {
          domainLatex: '\\emptyset',
          rangeLatex: '\\emptyset',
          isEmpty: true,
          isConstant: false,
        };
      }
      const domainLatex = `(-\\infty, ${hTok}) \\cup (${hTok}, \\infty)`;
      if (isZero(a)) {
        return {
          domainLatex,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      return {
        domainLatex,
        rangeLatex: `(-\\infty, ${kTok}) \\cup (${kTok}, \\infty)`,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'inv2': {
      if (isZero(b)) {
        return {
          domainLatex: '\\emptyset',
          rangeLatex: '\\emptyset',
          isEmpty: true,
          isConstant: false,
        };
      }
      const domainLatex = `(-\\infty, ${hTok}) \\cup (${hTok}, \\infty)`;
      if (isZero(a)) {
        return {
          domainLatex,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const rangeLatex = a > 0 ? `(${kTok}, \\infty)` : `(-\\infty, ${kTok})`;
      return {
        domainLatex,
        rangeLatex,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'log2':
    case 'ln': {
      if (isZero(b)) {
        return {
          domainLatex: '\\emptyset',
          rangeLatex: '\\emptyset',
          isEmpty: true,
          isConstant: false,
        };
      }
      const domainLatex = b > 0 ? `(${hTok}, \\infty)` : `(-\\infty, ${hTok})`;
      if (isZero(a)) {
        return {
          domainLatex,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      return {
        domainLatex,
        rangeLatex: allReals,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'poly': {
      if (isZero(b)) {
        return {
          domainLatex: allReals,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }
      const halfSpan = 4 / Math.abs(b);
      const minX = formatNumber(cleanZero(h - halfSpan));
      const maxX = formatNumber(cleanZero(h + halfSpan));
      const domainLatex = `[${minX}, ${maxX}]`;

      if (isZero(a)) {
        return {
          domainLatex,
          rangeLatex: `\\{${kTok}\\}`,
          isEmpty: false,
          isConstant: true,
        };
      }

      const ys = POLY_VERTICES.map((v) => cleanZero(a * v.y + k));
      const minY = formatNumber(Math.min(...ys));
      const maxY = formatNumber(Math.max(...ys));
      return {
        domainLatex,
        rangeLatex: `[${minY}, ${maxY}]`,
        isEmpty: false,
        isConstant: false,
      };
    }

    case 'custom':
      return {
        domainLatex: '\\text{—}',
        rangeLatex: '\\text{—}',
        isEmpty: false,
        isConstant: false,
      };
  }
}
