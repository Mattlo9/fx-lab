import { customSpecToLatex, evaluateCustomAst, type ParsedCustomFunction } from './customParser';
import { PARAM_COLORS_LIGHT } from './functions';
import { cleanZero, formatNumber, formatPiLatex, isClose, isZero } from './numbers';
import type { BaseFnId, ParamColors, TransformParams } from './types';

export interface FormatEquationOptions {
  colorCoded?: boolean;
  colors?: ParamColors;
  piMode?: boolean;
  includePrefix?: boolean;
  customSpec?: ParsedCustomFunction | null;
}

function wrapColor(text: string, color: string, enabled: boolean): string {
  return enabled ? `\\textcolor{${color}}{${text}}` : text;
}

function needsAutoParens(inner: string): boolean {
  return inner.includes('(') || inner.includes('\\frac');
}

export function formatEquationLatex(
  fn: BaseFnId,
  params: TransformParams,
  options: FormatEquationOptions = {},
): string {
  const {
    colorCoded = false,
    colors = PARAM_COLORS_LIGHT,
    piMode = false,
    includePrefix = true,
    customSpec = null,
  } = options;
  const { a, b, h, k } = params;
  const prefix = includePrefix ? 'g(x) = ' : '';

  if (fn === 'custom' && !customSpec) {
    return `${prefix}\\text{Expresión inválida}`;
  }

  if (isZero(b) && (fn === 'inv' || fn === 'log2')) {
    return `${prefix}\\text{No definida}`;
  }

  if (fn === 'custom' && customSpec && isZero(b)) {
    const f0 = evaluateCustomAst(customSpec, 0);
    if (f0 === null) {
      return `${prefix}\\text{No definida}`;
    }
    const constVal = isZero(a) ? cleanZero(k) : cleanZero(a * f0 + k);
    return `${prefix}${formatNumber(constVal)}`;
  }

  const kClean = cleanZero(k);
  const kStr = formatNumber(kClean);
  const kTok = wrapColor(kStr, colors.k, colorCoded);

  const hClean = cleanZero(h);
  const hSignedStr = piMode && fn === 'sin' ? formatPiLatex(hClean) : formatNumber(hClean);
  const hSignedTok = wrapColor(hSignedStr, colors.h, colorCoded);

  // Case a = 0: constant function preserving explicit domain restriction
  if (isZero(a)) {
    let restriction = '';
    if (fn === 'sqrt' && !isZero(b)) {
      restriction = b > 0 ? ` \\quad (x \\ge ${hSignedTok})` : ` \\quad (x \\le ${hSignedTok})`;
    } else if (fn === 'log2' && !isZero(b)) {
      restriction = b > 0 ? ` \\quad (x > ${hSignedTok})` : ` \\quad (x < ${hSignedTok})`;
    } else if (fn === 'inv' && !isZero(b)) {
      restriction = ` \\quad (x \\neq ${hSignedTok})`;
    }
    return `${prefix}${kTok}${restriction}`;
  }

  // Case b = 0 with a != 0: constant function f(0) * a + k
  if (isZero(b)) {
    if (fn === 'exp') {
      return `${prefix}${formatNumber(cleanZero(a + k))}`;
    }
    return `${prefix}${kTok}`;
  }

  // Build inner argument: b(x - h)
  const hAbs = Math.abs(hClean);
  const hAbsStr = piMode && fn === 'sin' ? formatPiLatex(hAbs) : formatNumber(hAbs);
  const hAbsTok = wrapColor(hAbsStr, colors.h, colorCoded);

  const bClean = cleanZero(b);
  const bStr = formatNumber(bClean);
  const bTok = wrapColor(bStr, colors.b, colorCoded);
  const bNegTok = wrapColor('-', colors.b, colorCoded);

  let inner: string;
  if (isZero(hClean)) {
    if (isClose(bClean, 1)) {
      inner = 'x';
    } else if (isClose(bClean, -1)) {
      inner = `${bNegTok}x`;
    } else {
      inner = `${bTok}x`;
    }
  } else {
    const shift = hClean > 0 ? `x - ${hAbsTok}` : `x + ${hAbsTok}`;
    if (isClose(bClean, 1)) {
      inner = shift;
    } else if (isClose(bClean, -1)) {
      inner = `${bNegTok}(${shift})`;
    } else {
      inner = `${bTok}(${shift})`;
    }
  }

  // Build factor a tokens
  const aClean = cleanZero(a);
  const aAbs = Math.abs(aClean);
  const aPrefix = isClose(aClean, 1)
    ? ''
    : isClose(aClean, -1)
      ? wrapColor('-', colors.a, colorCoded)
      : wrapColor(formatNumber(aClean), colors.a, colorCoded);

  let body: string;
  switch (fn) {
    case 'quad': {
      const baseExpr = inner === 'x' ? 'x^2' : `(${inner})^2`;
      body = `${aPrefix}${baseExpr}`;
      break;
    }
    case 'abs': {
      body = `${aPrefix}\\left|${inner}\\right|`;
      break;
    }
    case 'sqrt': {
      body = `${aPrefix}\\sqrt{${inner}}`;
      break;
    }
    case 'exp': {
      const expExpr = inner === 'x' ? '2^x' : `2^{${inner}}`;
      if (isClose(aClean, 1)) {
        body = expExpr;
      } else if (isClose(aClean, -1)) {
        // Never wrap -2 in parentheses: -2^{x - h}
        body = `${wrapColor('-', colors.a, colorCoded)}${expExpr}`;
      } else {
        // Always include explicit multiplication dot: 3 \cdot 2^{x - 1}
        body = `${wrapColor(formatNumber(aClean), colors.a, colorCoded)} \\cdot ${expExpr}`;
      }
      break;
    }
    case 'sin': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\sin\\left(${inner}\\right)`
        : `${aPrefix}\\sin(${inner})`;
      break;
    }
    case 'inv': {
      const aAbsTok = wrapColor(formatNumber(aAbs), colors.a, colorCoded);
      if (aClean > 0) {
        body = `\\frac{${aAbsTok}}{${inner}}`;
      } else {
        body = `${wrapColor('-', colors.a, colorCoded)}\\frac{${aAbsTok}}{${inner}}`;
      }
      break;
    }
    case 'log2': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\log_2\\left(${inner}\\right)`
        : `${aPrefix}\\log_2(${inner})`;
      break;
    }
    case 'custom': {
      if (
        customSpec &&
        isClose(aClean, 1) &&
        isClose(bClean, 1) &&
        isZero(hClean) &&
        isZero(kClean)
      ) {
        return `${prefix}${customSpecToLatex(customSpec)}`;
      }
      body = `${aPrefix}f(${inner})`;
      break;
    }
  }

  // Append vertical shift k
  let kPart = '';
  if (!isZero(kClean)) {
    const kAbsTok = wrapColor(formatNumber(Math.abs(kClean)), colors.k, colorCoded);
    kPart = kClean > 0 ? ` + ${kAbsTok}` : ` - ${kAbsTok}`;
  }

  return `${prefix}${body}${kPart}`;
}
