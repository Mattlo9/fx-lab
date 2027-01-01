import {
  customSpecToLatex,
  customSpecToPlainUnicode,
  evaluateCustomAst,
  type ParsedCustomFunction,
} from './customParser';
import {
  formatTanExcludedExprLatex,
  formatTanExcludedExprUnicode,
} from './domainRange';
import {
  PARAM_COLORS_LIGHT,
  hasUnitValueAtZero,
  isTrigFn,
  isUndefinedAtZeroB,
} from './functions';
import { cleanZero, formatNumber, formatPiLatex, formatPiPlain, isClose, isZero } from './numbers';
import type { BaseFnId, EquationForm, ParamColors, TransformParams } from './types';

export interface FormatEquationOptions {
  colorCoded?: boolean;
  colors?: ParamColors;
  piMode?: boolean;
  includePrefix?: boolean;
  form?: EquationForm;
  customSpec?: ParsedCustomFunction | null;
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

function toUnicodeMinus(value: string): string {
  return value.replace(/-/g, '−');
}

function formatNumberUnicode(n: number): string {
  return toUnicodeMinus(formatNumber(n));
}

function formatPiUnicode(n: number): string {
  return toUnicodeMinus(formatPiPlain(n));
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

function buildFactoredInnerUnicode(bClean: number, hClean: number, usePi: boolean): string {
  const hAbs = Math.abs(hClean);
  const hAbsStr = usePi ? formatPiUnicode(hAbs) : formatNumberUnicode(hAbs);
  const bStr = formatNumberUnicode(bClean);

  if (isZero(hClean)) {
    if (isClose(bClean, 1)) return 'x';
    if (isClose(bClean, -1)) return '−x';
    return `${bStr}x`;
  }

  const shift = hClean > 0 ? `x − ${hAbsStr}` : `x + ${hAbsStr}`;
  if (isClose(bClean, 1)) return shift;
  if (isClose(bClean, -1)) return `−(${shift})`;
  return `${bStr}(${shift})`;
}

function buildExpandedInnerUnicode(bClean: number, hClean: number, usePi: boolean): string {
  const bStr = formatNumberUnicode(bClean);
  let bTerm: string;
  if (isClose(bClean, 1)) {
    bTerm = 'x';
  } else if (isClose(bClean, -1)) {
    bTerm = '−x';
  } else {
    bTerm = `${bStr}x`;
  }

  const cClean = computeExpandedC(bClean, hClean);
  if (isZero(cClean)) {
    return bTerm;
  }

  const cAbs = Math.abs(cClean);
  const cAbsStr = usePi ? formatPiUnicode(cAbs) : formatNumberUnicode(cAbs);
  return cClean > 0 ? `${bTerm} + ${cAbsStr}` : `${bTerm} − ${cAbsStr}`;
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
    customSpec = null,
  } = options;
  const { a, b, h, k } = params;
  const prefix = includePrefix ? 'g(x) = ' : '';
  const trig = isTrigFn(fn);

  if (fn === 'custom' && !customSpec) {
    return `${prefix}\\text{Expresión inválida}`;
  }

  if (isZero(b) && isUndefinedAtZeroB(fn)) {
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
  const usePi = piMode && trig;
  const hSignedStr = usePi ? formatPiLatex(hClean) : formatNumber(hClean);
  const hSignedTok = wrapColor(hSignedStr, colors.h, colorCoded);

  // Case a = 0: constant function preserving explicit domain restriction
  if (isZero(a)) {
    let restriction = '';
    if (fn === 'sqrt' && !isZero(b)) {
      restriction = b > 0 ? ` \\quad (x \\ge ${hSignedTok})` : ` \\quad (x \\le ${hSignedTok})`;
    } else if ((fn === 'log2' || fn === 'ln') && !isZero(b)) {
      restriction = b > 0 ? ` \\quad (x > ${hSignedTok})` : ` \\quad (x < ${hSignedTok})`;
    } else if ((fn === 'inv' || fn === 'inv2') && !isZero(b)) {
      restriction = ` \\quad (x \\neq ${hSignedTok})`;
    } else if (fn === 'tan' && !isZero(b)) {
      restriction = ` \\quad (x \\neq ${formatTanExcludedExprLatex(hClean, b, hSignedTok)})`;
    } else if (fn === 'poly' && !isZero(b)) {
      const halfSpan = 4 / Math.abs(b);
      const minX = formatNumber(cleanZero(hClean - halfSpan));
      const maxX = formatNumber(cleanZero(hClean + halfSpan));
      restriction = ` \\quad (${minX} \\le x \\le ${maxX})`;
    }
    return `${prefix}${kTok}${restriction}`;
  }

  // Case b = 0 with a != 0: constant function f(0) * a + k
  if (isZero(b)) {
    if (hasUnitValueAtZero(fn)) {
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
    case 'cube': {
      const baseExpr = inner === 'x' ? 'x^3' : `(${inner})^3`;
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
    case 'cbrt': {
      body = `${aPrefix}\\sqrt[3]{${inner}}`;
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
    case 'expE': {
      const expExpr = inner === 'x' ? 'e^x' : `e^{${inner}}`;
      if (isClose(aClean, 1)) {
        body = expExpr;
      } else if (isClose(aClean, -1)) {
        body = `${wrapColor('-', colors.a, colorCoded)}${expExpr}`;
      } else {
        body = `${wrapColor(formatNumber(aClean), colors.a, colorCoded)}${expExpr}`;
      }
      break;
    }
    case 'sin': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\sin\\left(${inner}\\right)`
        : `${aPrefix}\\sin(${inner})`;
      break;
    }
    case 'cos': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\cos\\left(${inner}\\right)`
        : `${aPrefix}\\cos(${inner})`;
      break;
    }
    case 'tan': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\tan\\left(${inner}\\right)`
        : `${aPrefix}\\tan(${inner})`;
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
    case 'inv2': {
      const aAbsTok = wrapColor(formatNumber(aAbs), colors.a, colorCoded);
      const denom = inner === 'x' ? 'x^2' : `(${inner})^2`;
      if (aClean > 0) {
        body = `\\frac{${aAbsTok}}{${denom}}`;
      } else {
        body = `${wrapColor('-', colors.a, colorCoded)}\\frac{${aAbsTok}}{${denom}}`;
      }
      break;
    }
    case 'log2': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\log_2\\left(${inner}\\right)`
        : `${aPrefix}\\log_2(${inner})`;
      break;
    }
    case 'ln': {
      body = needsAutoParens(inner)
        ? `${aPrefix}\\ln\\left(${inner}\\right)`
        : `${aPrefix}\\ln(${inner})`;
      break;
    }
    case 'poly': {
      body = needsAutoParens(inner)
        ? `${aPrefix}f\\left(${inner}\\right)`
        : `${aPrefix}f(${inner})`;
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

export function formatEquationPlainUnicode(
  fn: BaseFnId,
  params: TransformParams,
  options: Pick<FormatEquationOptions, 'piMode' | 'includePrefix' | 'form' | 'customSpec'> = {},
): string {
  const { piMode = false, includePrefix = true, form = 'factored', customSpec = null } = options;
  const { a, b, h, k } = params;
  const prefix = includePrefix ? 'g(x) = ' : '';
  const trig = isTrigFn(fn);

  if (fn === 'custom' && !customSpec) {
    return `${prefix}Expresión inválida`;
  }

  if (isZero(b) && isUndefinedAtZeroB(fn)) {
    return `${prefix}No definida`;
  }

  if (fn === 'custom' && customSpec && isZero(b)) {
    const f0 = evaluateCustomAst(customSpec, 0);
    if (f0 === null) {
      return `${prefix}No definida`;
    }
    const constVal = isZero(a) ? cleanZero(k) : cleanZero(a * f0 + k);
    return `${prefix}${formatNumberUnicode(constVal)}`;
  }

  const kClean = cleanZero(k);
  const kStr = formatNumberUnicode(kClean);

  const hClean = cleanZero(h);
  const usePi = piMode && trig;
  const hSignedStr = usePi ? formatPiUnicode(hClean) : formatNumberUnicode(hClean);

  if (isZero(a)) {
    let restriction = '';
    if (fn === 'sqrt' && !isZero(b)) {
      restriction = b > 0 ? ` (x ≥ ${hSignedStr})` : ` (x ≤ ${hSignedStr})`;
    } else if ((fn === 'log2' || fn === 'ln') && !isZero(b)) {
      restriction = b > 0 ? ` (x > ${hSignedStr})` : ` (x < ${hSignedStr})`;
    } else if ((fn === 'inv' || fn === 'inv2') && !isZero(b)) {
      restriction = ` (x ≠ ${hSignedStr})`;
    } else if (fn === 'tan' && !isZero(b)) {
      restriction = ` (x ≠ ${formatTanExcludedExprUnicode(hClean, b, hSignedStr)})`;
    } else if (fn === 'poly' && !isZero(b)) {
      const halfSpan = 4 / Math.abs(b);
      const minX = formatNumberUnicode(cleanZero(hClean - halfSpan));
      const maxX = formatNumberUnicode(cleanZero(hClean + halfSpan));
      restriction = ` (${minX} ≤ x ≤ ${maxX})`;
    }
    return `${prefix}${kStr}${restriction}`;
  }

  if (isZero(b)) {
    if (hasUnitValueAtZero(fn)) {
      return `${prefix}${formatNumberUnicode(cleanZero(a + k))}`;
    }
    return `${prefix}${kStr}`;
  }

  const bClean = cleanZero(b);
  const inner =
    form === 'expanded'
      ? buildExpandedInnerUnicode(bClean, hClean, usePi)
      : buildFactoredInnerUnicode(bClean, hClean, usePi);

  const aClean = cleanZero(a);
  const aAbs = Math.abs(aClean);
  const aPrefix = isClose(aClean, 1)
    ? ''
    : isClose(aClean, -1)
      ? '−'
      : formatNumberUnicode(aClean);

  let body: string;
  switch (fn) {
    case 'quad':
      body = inner === 'x' ? `${aPrefix}x²` : `${aPrefix}(${inner})²`;
      break;
    case 'cube':
      body = inner === 'x' ? `${aPrefix}x³` : `${aPrefix}(${inner})³`;
      break;
    case 'abs':
      body = `${aPrefix}|${inner}|`;
      break;
    case 'sqrt':
      body = inner === 'x' ? `${aPrefix}√x` : `${aPrefix}√(${inner})`;
      break;
    case 'cbrt':
      body = inner === 'x' ? `${aPrefix}∛x` : `${aPrefix}∛(${inner})`;
      break;
    case 'exp': {
      const expExpr = inner === 'x' ? '2ˣ' : `2^(${inner})`;
      if (isClose(aClean, 1)) {
        body = expExpr;
      } else if (isClose(aClean, -1)) {
        body = `−${expExpr}`;
      } else {
        body = `${formatNumberUnicode(aClean)}·${expExpr}`;
      }
      break;
    }
    case 'expE': {
      const expExpr = inner === 'x' ? 'eˣ' : `e^(${inner})`;
      if (isClose(aClean, 1)) {
        body = expExpr;
      } else if (isClose(aClean, -1)) {
        body = `−${expExpr}`;
      } else {
        body = `${formatNumberUnicode(aClean)}${expExpr}`;
      }
      break;
    }
    case 'sin':
      body = `${aPrefix}sin(${inner})`;
      break;
    case 'cos':
      body = `${aPrefix}cos(${inner})`;
      break;
    case 'tan':
      body = `${aPrefix}tan(${inner})`;
      break;
    case 'inv': {
      const denom = inner === 'x' ? 'x' : `(${inner})`;
      body = aClean > 0 ? `${formatNumberUnicode(aAbs)}/${denom}` : `−${formatNumberUnicode(aAbs)}/${denom}`;
      break;
    }
    case 'inv2': {
      const denom = inner === 'x' ? 'x²' : `(${inner})²`;
      body = aClean > 0 ? `${formatNumberUnicode(aAbs)}/${denom}` : `−${formatNumberUnicode(aAbs)}/${denom}`;
      break;
    }
    case 'log2':
      body = `${aPrefix}log₂(${inner})`;
      break;
    case 'ln':
      body = `${aPrefix}ln(${inner})`;
      break;
    case 'poly':
      body = `${aPrefix}f(${inner})`;
      break;
    case 'custom': {
      if (
        customSpec &&
        isClose(aClean, 1) &&
        isClose(bClean, 1) &&
        isZero(hClean) &&
        isZero(kClean)
      ) {
        return `${prefix}${customSpecToPlainUnicode(customSpec)}`;
      }
      body = `${aPrefix}f(${inner})`;
      break;
    }
  }

  let kPart = '';
  if (!isZero(kClean)) {
    const kAbsStr = formatNumberUnicode(Math.abs(kClean));
    kPart = kClean > 0 ? ` + ${kAbsStr}` : ` − ${kAbsStr}`;
  }

  return `${prefix}${body}${kPart}`;
}
