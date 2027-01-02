import { evaluateCustomAst, type ExprNode, type ParsedCustomFunction } from './customParser';
import { evaluateTransformed, getFunctionMeta, isTrigFn } from './functions';
import { cleanZero, formatNumber, formatPiPlain, isClose, isZero } from './numbers';
import type { BaseFnId, EquationForm, TransformParams } from './types';

export type DetectableFnId = Exclude<BaseFnId, 'poly' | 'custom'>;

export interface DetectedFamilyTransform {
  fn: DetectableFnId;
  params: TransformParams;
  equationForm: EquationForm;
  needsAdvancedMode: boolean;
  summaryLabel: string;
}

interface LinearForm {
  m: number;
  q: number;
  looksExpanded: boolean;
}

interface AffineCandidate {
  a: number;
  k: number;
  core: ExprNode;
}

interface QuadraticCoeffs {
  A: number;
  B: number;
  C: number;
}

function evalConst(node: ExprNode): number | null {
  let result: number;
  switch (node.kind) {
    case 'num':
      result = node.value;
      break;
    case 'const':
      result = node.name === 'pi' ? Math.PI : Math.E;
      break;
    case 'var':
      return null;
    case 'unary': {
      const arg = evalConst(node.arg);
      if (arg === null) return null;
      result = node.op === '-' ? -arg : arg;
      break;
    }
    case 'abs': {
      const arg = evalConst(node.arg);
      if (arg === null) return null;
      result = Math.abs(arg);
      break;
    }
    case 'binary': {
      const l = evalConst(node.left);
      const r = evalConst(node.right);
      if (l === null || r === null) return null;
      if (node.op === '+') result = l + r;
      else if (node.op === '-') result = l - r;
      else if (node.op === '*') result = l * r;
      else if (node.op === '/') {
        if (Math.abs(r) < 1e-12) return null;
        result = l / r;
      } else {
        result = Math.pow(l, r);
      }
      break;
    }
    case 'call': {
      const arg = evalConst(node.arg);
      if (arg === null) return null;
      switch (node.fn) {
        case 'sin':
          result = Math.sin(arg);
          break;
        case 'cos':
          result = Math.cos(arg);
          break;
        case 'tan':
          if (Math.abs(Math.cos(arg)) < 1e-10) return null;
          result = Math.tan(arg);
          break;
        case 'sqrt':
          if (arg < 0) return null;
          result = Math.sqrt(arg);
          break;
        case 'cbrt':
          result = Math.cbrt(arg);
          break;
        case 'abs':
          result = Math.abs(arg);
          break;
        case 'ln':
          if (arg <= 0) return null;
          result = Math.log(arg);
          break;
        case 'log2':
          if (arg <= 0) return null;
          result = Math.log2(arg);
          break;
        case 'log10':
          if (arg <= 0) return null;
          result = Math.log10(arg);
          break;
        case 'exp':
          result = Math.exp(arg);
          break;
        default:
          return null;
      }
      break;
    }
  }
  return Number.isFinite(result) ? result : null;
}

function extractLinear(node: ExprNode): LinearForm | null {
  if (node.kind === 'var') {
    return { m: 1, q: 0, looksExpanded: false };
  }
  const c = evalConst(node);
  if (c !== null) {
    return { m: 0, q: c, looksExpanded: false };
  }
  if (node.kind === 'unary') {
    const inner = extractLinear(node.arg);
    if (!inner) return null;
    // -(x - 2) is factored; -x + 2 is expanded
    return {
      m: -inner.m,
      q: -inner.q,
      looksExpanded: inner.looksExpanded,
    };
  }
  if (node.kind === 'binary') {
    if (node.op === '+') {
      const l = extractLinear(node.left);
      const r = extractLinear(node.right);
      if (!l || !r) return null;
      const m = l.m + r.m;
      const q = l.q + r.q;
      const looksExpanded = !isClose(Math.abs(m), 1) && !isZero(m) && !isZero(q);
      return { m, q, looksExpanded };
    }
    if (node.op === '-') {
      const l = extractLinear(node.left);
      const r = extractLinear(node.right);
      if (!l || !r) return null;
      const m = l.m - r.m;
      const q = l.q - r.q;
      const looksExpanded = !isClose(Math.abs(m), 1) && !isZero(m) && !isZero(q);
      return { m, q, looksExpanded };
    }
    if (node.op === '*') {
      const lc = evalConst(node.left);
      if (lc !== null) {
        const r = extractLinear(node.right);
        if (!r) return null;
        // c * (x - h) is explicitly factored
        return { m: lc * r.m, q: lc * r.q, looksExpanded: false };
      }
      const rc = evalConst(node.right);
      if (rc !== null) {
        const l = extractLinear(node.left);
        if (!l) return null;
        return { m: l.m * rc, q: l.q * rc, looksExpanded: false };
      }
      return null;
    }
    if (node.op === '/') {
      const rc = evalConst(node.right);
      if (rc !== null && Math.abs(rc) > 1e-12) {
        const l = extractLinear(node.left);
        if (!l) return null;
        return { m: l.m / rc, q: l.q / rc, looksExpanded: l.looksExpanded };
      }
      return null;
    }
  }
  return null;
}

function extractQuadraticCoeffs(node: ExprNode): QuadraticCoeffs | null {
  const c = evalConst(node);
  if (c !== null) return { A: 0, B: 0, C: c };
  if (node.kind === 'var') return { A: 0, B: 1, C: 0 };

  if (node.kind === 'unary') {
    const inner = extractQuadraticCoeffs(node.arg);
    if (!inner) return null;
    const sign = node.op === '-' ? -1 : 1;
    return { A: sign * inner.A, B: sign * inner.B, C: sign * inner.C };
  }

  if (node.kind === 'binary') {
    if (node.op === '+' || node.op === '-') {
      const l = extractQuadraticCoeffs(node.left);
      const r = extractQuadraticCoeffs(node.right);
      if (!l || !r) return null;
      const s = node.op === '-' ? -1 : 1;
      return { A: l.A + s * r.A, B: l.B + s * r.B, C: l.C + s * r.C };
    }
    if (node.op === '*') {
      const l = extractQuadraticCoeffs(node.left);
      const r = extractQuadraticCoeffs(node.right);
      if (!l || !r) return null;
      // Only accept products of degree <= 2
      if (Math.abs(l.A * r.A) > 1e-12 || Math.abs(l.A * r.B) > 1e-12 || Math.abs(l.B * r.A) > 1e-12) {
        return null;
      }
      return {
        A: l.A * r.C + l.C * r.A + l.B * r.B,
        B: l.B * r.C + l.C * r.B,
        C: l.C * r.C,
      };
    }
    if (node.op === '/') {
      const rc = evalConst(node.right);
      if (rc === null || Math.abs(rc) < 1e-12) return null;
      const l = extractQuadraticCoeffs(node.left);
      if (!l) return null;
      return { A: l.A / rc, B: l.B / rc, C: l.C / rc };
    }
    if (node.op === '^') {
      const pow = evalConst(node.right);
      if (pow === null || !isClose(pow, 2)) return null;
      const base = extractLinear(node.left);
      if (!base) return null;
      return {
        A: base.m * base.m,
        B: 2 * base.m * base.q,
        C: base.q * base.q,
      };
    }
  }
  return null;
}

function extractOuterAffine(node: ExprNode): AffineCandidate[] {
  const results: AffineCandidate[] = [];

  const walk = (curr: ExprNode, a: number, k: number) => {
    results.push({ a, k, core: curr });

    if (curr.kind === 'unary') {
      walk(curr.arg, curr.op === '-' ? -a : a, k);
      return;
    }

    if (curr.kind === 'binary') {
      if (curr.op === '+') {
        const lc = evalConst(curr.left);
        const rc = evalConst(curr.right);
        if (rc !== null && lc === null) {
          walk(curr.left, a, k + a * rc);
        } else if (lc !== null && rc === null) {
          walk(curr.right, a, k + a * lc);
        }
        return;
      }
      if (curr.op === '-') {
        const lc = evalConst(curr.left);
        const rc = evalConst(curr.right);
        if (rc !== null && lc === null) {
          walk(curr.left, a, k - a * rc);
        } else if (lc !== null && rc === null) {
          walk(curr.right, -a, k + a * lc);
        }
        return;
      }
      if (curr.op === '*') {
        const lc = evalConst(curr.left);
        const rc = evalConst(curr.right);
        if (lc !== null && rc === null) {
          walk(curr.right, a * lc, k);
        } else if (rc !== null && lc === null) {
          walk(curr.left, a * rc, k);
        }
        return;
      }
      if (curr.op === '/') {
        const rc = evalConst(curr.right);
        if (rc !== null && Math.abs(rc) > 1e-12) {
          walk(curr.left, a / rc, k);
        }
      }
    }
  };

  walk(node, 1, 0);
  return results;
}

interface RawMatch {
  fn: DetectableFnId;
  a: number;
  b: number;
  h: number;
  k: number;
  looksExpanded: boolean;
}

function matchCore(candidate: AffineCandidate): RawMatch | null {
  const { a, k, core } = candidate;

  const fromLinear = (
    fn: DetectableFnId,
    arg: ExprNode,
    scaleA = 1,
  ): RawMatch | null => {
    const lin = extractLinear(arg);
    if (!lin || isZero(lin.m)) return null;
    const b = cleanZero(lin.m);
    const h = cleanZero(-lin.q / lin.m);
    return {
      fn,
      a: cleanZero(a * scaleA),
      b,
      h,
      k: cleanZero(k),
      looksExpanded: lin.looksExpanded,
    };
  };

  if (core.kind === 'abs') {
    return fromLinear('abs', core.arg);
  }

  if (core.kind === 'call') {
    switch (core.fn) {
      case 'abs':
        return fromLinear('abs', core.arg);
      case 'sqrt':
        return fromLinear('sqrt', core.arg);
      case 'cbrt':
        return fromLinear('cbrt', core.arg);
      case 'exp':
        return fromLinear('expE', core.arg);
      case 'ln':
        return fromLinear('ln', core.arg);
      case 'log2':
        return fromLinear('log2', core.arg);
      case 'sin':
        return fromLinear('sin', core.arg);
      case 'cos':
        return fromLinear('cos', core.arg);
      case 'tan':
        return fromLinear('tan', core.arg);
      default:
        return null;
    }
  }

  if (core.kind === 'binary') {
    if (core.op === '^') {
      const pow = evalConst(core.right);
      if (pow !== null) {
        if (isClose(pow, 2)) return fromLinear('quad', core.left);
        if (isClose(pow, 3)) return fromLinear('cube', core.left);
        if (isClose(pow, -1)) return fromLinear('inv', core.left);
        if (isClose(pow, -2)) return fromLinear('inv2', core.left);
      }

      if (core.left.kind === 'num' && isClose(core.left.value, 2)) {
        return fromLinear('exp', core.right);
      }
      if (core.left.kind === 'const' && core.left.name === 'e') {
        return fromLinear('expE', core.right);
      }
    }

    if (core.op === '/') {
      const numConst = evalConst(core.left);
      if (numConst !== null && !isZero(numConst)) {
        if (core.right.kind === 'binary' && core.right.op === '^') {
          const pow = evalConst(core.right.right);
          if (pow !== null && isClose(pow, 2)) {
            return fromLinear('inv2', core.right.left, numConst);
          }
        }
        return fromLinear('inv', core.right, numConst);
      }
    }
  }

  return null;
}

function verifyNumerically(
  spec: ParsedCustomFunction,
  fn: DetectableFnId,
  params: TransformParams,
): boolean {
  const sampleCount = 25;
  const xMin = -6;
  const xMax = 6;
  const step = (xMax - xMin) / (sampleCount - 1);

  let matchedSamples = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    const x = xMin + i * step;
    const yCustom = evaluateCustomAst(spec, x);
    const yBuiltIn = evaluateTransformed(fn, params, x);

    if (yCustom === null && yBuiltIn === null) continue;
    if (yCustom === null || yBuiltIn === null) {
      const finite = yCustom ?? yBuiltIn;
      // Ignore near-pole floating-point discrepancies (e.g., cos(pi/2) rounding)
      if (finite !== null && Math.abs(finite) > 1e6) continue;
      return false;
    }

    if (Math.abs(yCustom) > 1e6 && Math.abs(yBuiltIn) > 1e6) continue;
    const diff = Math.abs(yCustom - yBuiltIn);
    const tol = Math.max(1e-4, 1e-4 * Math.max(Math.abs(yCustom), Math.abs(yBuiltIn)));
    if (diff > tol) return false;
    matchedSamples += 1;
  }

  return matchedSamples >= 6;
}

function formatSummaryLabel(
  fn: DetectableFnId,
  params: TransformParams,
  piAxisEnabled: boolean,
): string {
  const meta = getFunctionMeta(fn);
  const hStr = isTrigFn(fn) && piAxisEnabled ? formatPiPlain(params.h) : formatNumber(params.h);
  const parts: string[] = [];
  if (!isClose(params.a, 1)) parts.push(`a = ${formatNumber(params.a)}`);
  if (!isClose(params.b, 1)) parts.push(`b = ${formatNumber(params.b)}`);
  if (!isZero(params.h)) parts.push(`h = ${hStr}`);
  if (!isZero(params.k)) parts.push(`k = ${formatNumber(params.k)}`);
  return parts.length > 0 ? `${meta.plainSymbol} (${parts.join(', ')})` : meta.plainSymbol;
}

function finalizeMatch(
  spec: ParsedCustomFunction,
  raw: RawMatch,
  piAxisEnabled: boolean,
): DetectedFamilyTransform | null {
  const a = cleanZero(raw.a);
  const b = cleanZero(raw.b);
  const h = cleanZero(raw.h);
  const k = cleanZero(raw.k);

  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(h) || !Number.isFinite(k)) {
    return null;
  }
  if (isZero(a) || isZero(b)) return null;

  const hLimit = isTrigFn(raw.fn) && piAxisEnabled ? 2 * Math.PI + 1e-6 : 8 + 1e-6;
  if (Math.abs(a) > 4 + 1e-6 || Math.abs(b) > 4 + 1e-6 || Math.abs(k) > 8 + 1e-6 || Math.abs(h) > hLimit) {
    return null;
  }

  const params: TransformParams = { a, b, h, k };
  if (!verifyNumerically(spec, raw.fn, params)) {
    return null;
  }

  const needsAdvancedMode = !isClose(b, 1);
  const equationForm: EquationForm =
    raw.looksExpanded && needsAdvancedMode && !isZero(h) ? 'expanded' : 'factored';

  return {
    fn: raw.fn,
    params,
    equationForm,
    needsAdvancedMode,
    summaryLabel: formatSummaryLabel(raw.fn, params, piAxisEnabled),
  };
}

export function detectBaseFamilyTransform(
  spec: ParsedCustomFunction,
  options: { piAxisEnabled?: boolean } = {},
): DetectedFamilyTransform | null {
  if (spec.kind !== 'expr') return null;
  const piAxisEnabled = options.piAxisEnabled ?? true;

  // 1. Direct structural affine match against the 14 formula families
  const candidates = extractOuterAffine(spec.ast);
  for (const candidate of candidates) {
    const raw = matchCore(candidate);
    if (!raw) continue;
    const finalized = finalizeMatch(spec, raw, piAxisEnabled);
    if (finalized) return finalized;
  }

  // 2. Fallback: expanded quadratic Ax^2 + Bx + C via completing the square
  const quad = extractQuadraticCoeffs(spec.ast);
  if (quad && !isZero(quad.A)) {
    const a = cleanZero(quad.A);
    const h = cleanZero(-quad.B / (2 * quad.A));
    const k = cleanZero(quad.C - (quad.B * quad.B) / (4 * quad.A));
    return finalizeMatch(
      spec,
      { fn: 'quad', a, b: 1, h, k, looksExpanded: false },
      piAxisEnabled,
    );
  }

  return null;
}
