import { evaluateCustomAst, type ParsedCustomFunction } from './customParser';
import { hasUnitValueAtZero, isTrigFn, isUndefinedAtZeroB } from './functions';
import { cleanZero, formatNumber, formatPiPlain, isClose, isZero } from './numbers';
import type { BaseFnId, TransformParams } from './types';

export interface DescribeOptions {
  piMode?: boolean;
  customSpec?: ParsedCustomFunction | null;
}

function formatShiftAmount(magnitude: number, usePi: boolean): string {
  if (usePi) {
    const piLabel = formatPiPlain(magnitude);
    if (piLabel.includes('π')) {
      return piLabel;
    }
  }
  return isClose(magnitude, 1) ? '1 unidad' : `${formatNumber(magnitude)} unidades`;
}

function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function describeTransformations(
  fn: BaseFnId,
  params: TransformParams,
  options: DescribeOptions = {},
): string {
  const { piMode = false, customSpec = null } = options;
  const { a, b, h, k } = params;
  const trig = isTrigFn(fn);

  if (fn === 'custom' && !customSpec) {
    return 'Corrige la expresión personalizada para graficar.';
  }

  if (isZero(b) && isUndefinedAtZeroB(fn)) {
    return 'Función no definida para b = 0.';
  }

  if (fn === 'custom' && customSpec && isZero(b)) {
    const f0 = evaluateCustomAst(customSpec, 0);
    if (f0 === null) {
      return 'Función no definida en x = 0 al anular b.';
    }
    const constVal = isZero(a) ? cleanZero(k) : cleanZero(a * f0 + k);
    return `Función constante en y = ${formatNumber(constVal)} al anular b.`;
  }

  if (isZero(a)) {
    const base = `Función constante en y = ${formatNumber(k)}`;
    let restriction = '';
    if (fn === 'sqrt' && !isZero(b)) {
      restriction = b > 0 ? ` para x ≥ ${formatNumber(h)}` : ` para x ≤ ${formatNumber(h)}`;
    } else if ((fn === 'log2' || fn === 'ln') && !isZero(b)) {
      restriction = b > 0 ? ` para x > ${formatNumber(h)}` : ` para x < ${formatNumber(h)}`;
    } else if ((fn === 'inv' || fn === 'inv2') && !isZero(b)) {
      restriction = ` con hueco en x = ${formatNumber(h)}`;
    } else if (fn === 'tan' && !isZero(b)) {
      restriction = ' con huecos periódicos';
    } else if (fn === 'poly' && !isZero(b)) {
      const halfSpan = 4 / Math.abs(b);
      restriction = ` sobre [${formatNumber(cleanZero(h - halfSpan))}, ${formatNumber(cleanZero(h + halfSpan))}]`;
    }
    return `${base}${restriction}.`;
  }

  if (isZero(b)) {
    const constVal = hasUnitValueAtZero(fn) ? cleanZero(a + k) : cleanZero(k);
    return `Función constante en y = ${formatNumber(constVal)} al anular b.`;
  }

  if (isClose(a, 1) && isClose(b, 1) && isZero(h) && isZero(k)) {
    return 'Función base sin transformaciones activas.';
  }

  const clauses: string[] = [];

  // 1. Horizontal scaling / reflection (b)
  const absB = Math.abs(b);
  if (b < 0) {
    clauses.push('reflejada respecto al eje Y');
  }
  if (!isClose(absB, 1)) {
    const periodSuffix = trig
      ? ` (periodo ${formatPiPlain(((fn === 'tan' ? 1 : 2) * Math.PI) / absB)})`
      : '';
    if (absB > 1) {
      clauses.push(`comprimida horizontalmente por factor ${formatNumber(absB)}${periodSuffix}`);
    } else {
      clauses.push(`estirada horizontalmente por factor ${formatNumber(1 / absB)}${periodSuffix}`);
    }
  }

  // 2. Vertical scaling / reflection (a)
  const absA = Math.abs(a);
  if (a < 0) {
    clauses.push('reflejada respecto al eje X');
  }
  if (!isClose(absA, 1)) {
    if (absA > 1) {
      clauses.push(`estirada verticalmente por factor ${formatNumber(absA)}`);
    } else {
      clauses.push(`comprimida verticalmente por factor ${formatNumber(absA)}`);
    }
  }

  // 3. Horizontal & vertical translations (h, k)
  const hasH = !isZero(h);
  const hasK = !isZero(k);
  if (hasH && hasK) {
    const hDesc = formatShiftAmount(Math.abs(h), piMode && trig);
    const kDesc = formatShiftAmount(Math.abs(k), false);
    const hDir = h > 0 ? 'derecha' : 'izquierda';
    const kDir = k > 0 ? 'arriba' : 'abajo';
    clauses.push(`desplazada ${hDesc} a la ${hDir} y ${kDesc} hacia ${kDir}`);
  } else if (hasH) {
    const hDesc = formatShiftAmount(Math.abs(h), piMode && trig);
    const hDir = h > 0 ? 'derecha' : 'izquierda';
    clauses.push(`desplazada ${hDesc} a la ${hDir}`);
  } else if (hasK) {
    const kDesc = formatShiftAmount(Math.abs(k), false);
    const kDir = k > 0 ? 'arriba' : 'abajo';
    clauses.push(`desplazada ${kDesc} hacia ${kDir}`);
  }

  let sentence: string;
  if (clauses.length === 1) {
    sentence = clauses[0];
  } else {
    const last = clauses[clauses.length - 1];
    const head = clauses.slice(0, -1).join(', ');
    if (last.startsWith('desplazada ') && last.includes(' y ')) {
      sentence = `${head}, ${last}`;
    } else {
      sentence = `${head} y ${last}`;
    }
  }

  return `${capitalize(sentence)}.`;
}
