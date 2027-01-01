import { PARAM_COLORS_LIGHT } from './functions';
import { cleanZero, formatNumber, formatPiLatex, isZero } from './numbers';
import type { BaseFnId, DomainRangeResult, ParamColors, TransformParams } from './types';

export interface DomainRangeOptions {
  colorCoded?: boolean;
  colors?: ParamColors;
  piMode?: boolean;
}

function wrapColor(text: string, color: string, enabled: boolean): string {
  return enabled ? `\\textcolor{${color}}{${text}}` : text;
}

export function computeDomainRange(
  fn: BaseFnId,
  params: TransformParams,
  options: DomainRangeOptions = {},
): DomainRangeResult {
  const { colorCoded = false, colors = PARAM_COLORS_LIGHT, piMode = false } = options;
  const { a, b, h, k } = params;

  const hStr = piMode && fn === 'sin' ? formatPiLatex(h) : formatNumber(h);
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

    case 'exp': {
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

    case 'log2': {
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

    case 'custom':
      return {
        domainLatex: '\\text{—}',
        rangeLatex: '\\text{—}',
        isEmpty: false,
        isConstant: false,
      };
  }
}
