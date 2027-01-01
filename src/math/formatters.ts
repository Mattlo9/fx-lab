import { PARAM_COLORS_LIGHT } from './functions';
import { cleanZero, formatNumber, formatPiLatex, isClose, isZero } from './numbers';
import type { BaseFnId, EquationForm, ParamColors, TransformParams } from './types';

export interface FormatEquationOptions {
  colorCoded?: boolean;
  colors?: ParamColors;
  piMode?: boolean;
  includePrefix?: boolean;
  form?: EquationForm;
}

export interface FormatBridgeOptions {
  colorCoded?: boolean;
  colors?: ParamColors;
  piMode?: boolean;
  form?: EquationForm;
}

export function computeExpandedC(b: number, h: number): number {
  return cleanZero(-b * h);
}

export function computeHFromExpandedC(b: number, c: number): number | null {
  return isZero(b) ? null : cleanZero(-c / b);
}

function wrapColor(text: string, color: string, enabled: boolean): string {
  return enabled ? `\\textcolor{${color}}{${text}}` : text;
}

function needsAutoParens(inner: string): boolean {
  return inner.includes('(') || inner.includes('\\frac');
}

interface InnerFormatContext {
  colorCoded: boolean;
  colors: ParamColors;
  usePi: boolean;
}

function buildFactoredInner(bClean: number, hClean: number, ctx: InnerFormatContext): string {
  const { colorCoded, colors, usePi } = ctx;
  const hAbs = Math.abs(hClean);
  const hAbsStr = usePi ? formatPiLatex(hAbs) : formatNumber(hAbs);
  const hAbsTok = wrapColor(hAbsStr, colors.h, colorCoded);

  const bStr = formatNumber(bClean);
  const bTok = wrapColor(bStr, colors.b, colorCoded);
  const bNegTok = wrapColor('-', colors.b, colorCoded);

  if (isZero(hClean)) {
    if (isClose(bClean, 1)) return 'x';
    if (isClose(bClean, -1)) return `${bNegTok}x`;
    return `${bTok}x`;
  }

  const shift = hClean > 0 ? `x - ${hAbsTok}` : `x + ${hAbsTok}`;
  if (isClose(bClean, 1)) return shift;
  if (isClose(bClean, -1)) return `${bNegTok}(${shift})`;
  return `${bTok}(${shift})`;
}

function buildExpandedInner(bClean: number, hClean: number, ctx: InnerFormatContext): string {
  const { colorCoded, colors, usePi } = ctx;
  const bStr = formatNumber(bClean);
  const bTok = wrapColor(bStr, colors.b, colorCoded);
  const bNegTok = wrapColor('-', colors.b, colorCoded);

  let bTerm: string;
  if (isClose(bClean, 1)) {
    bTerm = 'x';
  } else if (isClose(bClean, -1)) {
    bTerm = `${bNegTok}x`;
  } else {
    bTerm = `${bTok}x`;
  }

  const cClean = computeExpandedC(bClean, hClean);
  if (isZero(cClean)) {
    return bTerm;
  }

  const cAbs = Math.abs(cClean);
  const cAbsStr = usePi ? formatPiLatex(cAbs) : formatNumber(cAbs);
  const cAbsTok = wrapColor(cAbsStr, colors.h, colorCoded);
  return cClean > 0 ? `${bTerm} + ${cAbsTok}` : `${bTerm} - ${cAbsTok}`;
}

export function formatAlgebraicBridgeLatex(
  params: TransformParams,
  options: FormatBridgeOptions = {},
): string | null {
  const {
    colorCoded = false,
    colors = PARAM_COLORS_LIGHT,
    piMode = false,
    form = 'factored',
  } = options;

  const bClean = cleanZero(params.b);
  const hClean = cleanZero(params.h);
  if (isZero(bClean) || isClose(bClean, 1) || isZero(hClean)) {
    return null;
  }

  const cClean = computeExpandedC(bClean, hClean);
  const ctx: InnerFormatContext = { colorCoded, colors, usePi: piMode };
  const factored = buildFactoredInner(bClean, hClean, ctx);
  const expanded = buildExpandedInner(bClean, hClean, ctx);

  const bTok = wrapColor(formatNumber(bClean), colors.b, colorCoded);
  const cSignedStr = piMode ? formatPiLatex(cClean) : formatNumber(cClean);
  const cSignedTok = wrapColor(cSignedStr, colors.h, colorCoded);
  const hSignedStr = piMode ? formatPiLatex(hClean) : formatNumber(hClean);
  const hSignedTok = wrapColor(hSignedStr, colors.h, colorCoded);

  if (form === 'expanded') {
    const fracCmd = cSignedStr.includes('\\frac') ? '\\frac' : '\\tfrac';
    return `${expanded} = ${factored} \\;\\;(h = -${fracCmd}{${cSignedTok}}{${bTok}} = ${hSignedTok})`;
  }

  return `${factored} = ${expanded} \\;\\;(c = ${cSignedTok})`;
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
    form = 'factored',
  } = options;
  const { a, b, h, k } = params;
  const prefix = includePrefix ? 'g(x) = ' : '';

  if (isZero(b) && (fn === 'inv' || fn === 'log2')) {
    return `${prefix}\\text{No definida}`;
  }

  const kClean = cleanZero(k);
  const kStr = formatNumber(kClean);
  const kTok = wrapColor(kStr, colors.k, colorCoded);

  const hClean = cleanZero(h);
  const usePi = piMode && fn === 'sin';
  const hSignedStr = usePi ? formatPiLatex(hClean) : formatNumber(hClean);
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

  // Build inner argument: b(x - h) or bx + c
  const bClean = cleanZero(b);
  const innerCtx: InnerFormatContext = { colorCoded, colors, usePi };
  const inner =
    form === 'expanded'
      ? buildExpandedInner(bClean, hClean, innerCtx)
      : buildFactoredInner(bClean, hClean, innerCtx);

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
  }

  // Append vertical shift k
  let kPart = '';
  if (!isZero(kClean)) {
    const kAbsTok = wrapColor(formatNumber(Math.abs(kClean)), colors.k, colorCoded);
    kPart = kClean > 0 ? ` + ${kAbsTok}` : ` - ${kAbsTok}`;
  }

  return `${prefix}${body}${kPart}`;
}
