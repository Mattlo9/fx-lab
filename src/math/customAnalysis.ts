import {
  evaluateCustomAst,
  evaluateCustomAstRaw,
  type ParsedCustomFunction,
} from './customParser';
import { cleanZero, formatNumber, isZero } from './numbers';
import type {
  AnchorPoint,
  Asymptote,
  DomainRangeResult,
  Point2D,
  SampledCurve,
  TransformParams,
  Viewport,
  WitnessPointRow,
} from './types';

const ANCHOR_MAX_ABS_Y = 50;
const SIDE_PROBE_EPS = 1e-6;
const MAX_DETECTED_ASYMPTOTES = 12;
const MAX_JUMP_MARKERS = 60;

export function evaluateCustomTransformed(
  spec: ParsedCustomFunction,
  params: TransformParams,
  x: number,
): number | null {
  if (!Number.isFinite(x)) return null;
  const u = params.b * (x - params.h);
  const baseVal = evaluateCustomAst(spec, u);
  if (baseVal === null) return null;
  if (isZero(params.a)) return cleanZero(params.k);
  const y = params.a * baseVal + params.k;
  return Number.isFinite(y) ? cleanZero(y) : null;
}

export function getCustomAnchorOffsetY(
  spec: ParsedCustomFunction,
  params: TransformParams,
): number {
  if (isZero(params.a)) return 0;
  const f0 = evaluateCustomAst(spec, 0);
  if (f0 !== null && Number.isFinite(f0) && Math.abs(f0) <= ANCHOR_MAX_ABS_Y) {
    return cleanZero(params.a * f0);
  }
  return 0;
}

export function getCustomAnchorPoint(
  spec: ParsedCustomFunction,
  params: TransformParams,
): AnchorPoint {
  const f0 = evaluateCustomAst(spec, 0);
  const hasUsableF0 = f0 !== null && Number.isFinite(f0) && Math.abs(f0) <= ANCHOR_MAX_ABS_Y;

  if (!hasUsableF0 || isZero(params.b)) {
    if (hasUsableF0) {
      const y = isZero(params.a) ? params.k : params.a * f0 + params.k;
      return {
        x: cleanZero(params.h),
        y: cleanZero(y),
        label: 'Referencia',
        kind: 'solid',
        draggable: true,
      };
    }
    return {
      x: cleanZero(params.h),
      y: cleanZero(params.k),
      label: 'Centro',
      kind: 'center',
      draggable: true,
    };
  }

  const y = isZero(params.a) ? params.k : params.a * f0 + params.k;
  return {
    x: cleanZero(params.h),
    y: cleanZero(y),
    label: 'Punto ancla',
    kind: 'solid',
    draggable: true,
  };
}

export function extractPiecewiseBoundaries(spec: ParsedCustomFunction): number[] {
  if (spec.kind !== 'piecewise') return [];
  const raw: number[] = [];
  for (const item of spec.cases) {
    const cond = item.condition;
    if (cond.kind === 'compare') {
      raw.push(cond.value);
    } else if (cond.kind === 'range') {
      raw.push(cond.low, cond.high);
    }
  }
  raw.sort((p, q) => p - q);
  const deduped: number[] = [];
  for (const val of raw) {
    if (deduped.length === 0 || Math.abs(val - deduped[deduped.length - 1]) > 1e-8) {
      deduped.push(cleanZero(val));
    }
  }
  return deduped;
}

function interpolateClipBoundary(
  pInside: Point2D,
  pOutside: Point2D,
  yLimit: number,
): Point2D | null {
  const dy = pOutside.y - pInside.y;
  if (Math.abs(dy) < 1e-12) return null;
  const t = (yLimit - pInside.y) / dy;
  if (t < 0 || t > 1) return null;
  return { x: pInside.x + t * (pOutside.x - pInside.x), y: yLimit };
}

function pushUniquePoint(list: Point2D[], pt: Point2D, tol = 1e-3): void {
  if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
  if (list.some((existing) => Math.abs(existing.x - pt.x) < tol && Math.abs(existing.y - pt.y) < tol)) {
    return;
  }
  list.push({ x: cleanZero(pt.x), y: cleanZero(pt.y) });
}

function pushUniqueAsymptote(list: Asymptote[], value: number, tol = 0.15): void {
  if (!Number.isFinite(value)) return;
  if (list.length >= MAX_DETECTED_ASYMPTOTES) return;
  const cleaned = cleanZero(Math.abs(value - Math.round(value)) < 2e-3 ? Math.round(value) : value);
  if (list.some((a) => Math.abs(a.value - cleaned) < tol)) return;
  list.push({
    axis: 'x',
    value: cleaned,
    param: 'h',
    labelLatex: `x = ${formatNumber(cleaned)}`,
  });
}

function snapNiceBoundary(x: number): number {
  const nearestInt = Math.round(x);
  if (Math.abs(x - nearestInt) < 1e-3) return nearestInt;
  const nearestHalf = Math.round(x * 2) / 2;
  if (Math.abs(x - nearestHalf) < 5e-4) return nearestHalf;
  return cleanZero(x);
}

export function sampleCustomFunction(
  spec: ParsedCustomFunction,
  params: TransformParams,
  viewport: Viewport,
  sampleCount = 420,
): SampledCurve {
  const spanX = viewport.xMax - viewport.xMin;
  const spanY = viewport.yMax - viewport.yMin;
  const marginX = 0.25 * spanX;
  const xStart = viewport.xMin - marginX;
  const xEnd = viewport.xMax + marginX;

  const yClipMargin = 0.5 * spanY;
  const yClipMin = viewport.yMin - yClipMargin;
  const yClipMax = viewport.yMax + yClipMargin;

  const anchor = getCustomAnchorPoint(spec, params);
  const asymptotes: Asymptote[] = [];
  const openPoints: Point2D[] = [];
  const closedPoints: Point2D[] = [];

  const evalX = (x: number) => evaluateCustomTransformed(spec, params, x);

  // Constant horizontal line or empty domain when b = 0
  if (isZero(params.b)) {
    const y0 = evalX(params.h);
    if (y0 === null || !Number.isFinite(y0)) {
      return { segments: [], asymptotes, openPoints, closedPoints, anchor };
    }
    const seg: Point2D[] =
      y0 >= yClipMin && y0 <= yClipMax
        ? [
            { x: xStart, y: y0 },
            { x: xEnd, y: y0 },
          ]
        : [];
    return {
      segments: seg.length === 2 ? [seg] : [],
      asymptotes,
      openPoints,
      closedPoints,
      anchor,
    };
  }

  // Transform piecewise boundary u_b -> x_b = u_b / b + h
  const boundaryUs = extractPiecewiseBoundaries(spec);
  const boundaryXs = boundaryUs
    .map((u) => cleanZero(u / params.b + params.h))
    .filter((x) => x >= xStart && x <= xEnd)
    .sort((p, q) => p - q);

  const xs: number[] = [];
  const step = (xEnd - xStart) / sampleCount;
  for (let i = 0; i <= sampleCount; i++) {
    xs.push(xStart + i * step);
  }
  if (params.h >= xStart && params.h <= xEnd) {
    xs.push(params.h);
  }
  for (const xb of boundaryXs) {
    if (xb - 1e-3 >= xStart) xs.push(xb - 1e-3);
    if (xb - SIDE_PROBE_EPS >= xStart) xs.push(xb - SIDE_PROBE_EPS);
    if (xb + SIDE_PROBE_EPS <= xEnd) xs.push(xb + SIDE_PROBE_EPS);
    if (xb + 1e-3 <= xEnd) xs.push(xb + 1e-3);
  }
  xs.sort((p, q) => p - q);

  const dedupedXs: number[] = [];
  for (const x of xs) {
    if (dedupedXs.length === 0 || Math.abs(x - dedupedXs[dedupedXs.length - 1]) > 1e-10) {
      dedupedXs.push(x);
    }
  }

  const jumpTol = Math.max(1e-3, spanY * 1e-3);
  const stepCheckThreshold = Math.max(0.15, spanY * 0.01);
  const asymYThreshold = Math.max(spanY * 1.4, 24);
  const closedEdgeMaxY = Math.max(50, spanY * 2);

  const segments: Point2D[][] = [];
  let current: Point2D[] = [];
  let prevPoint: Point2D | null = null;
  let prevInClip = false;
  let prevWasNull = false;
  let prevNullX: number | null = null;
  let nextBoundaryIdx = 0;

  const flushSegment = () => {
    if (current.length >= 2) {
      segments.push(current);
    }
    current = [];
  };

  const emitBoundaryPoints = (xb: number) => {
    const yL = evalX(xb - SIDE_PROBE_EPS);
    const y0 = evalX(xb);
    const yR = evalX(xb + SIDE_PROBE_EPS);

    const leftJump =
      yL !== null && (y0 === null || Math.abs(yL - y0) > jumpTol);
    const rightJump =
      yR !== null && (y0 === null || Math.abs(yR - y0) > jumpTol);
    const lrJump = yL !== null && yR !== null && Math.abs(yL - yR) > jumpTol;

    if (leftJump || rightJump || lrJump) {
      if (y0 !== null && y0 >= yClipMin && y0 <= yClipMax) {
        pushUniquePoint(closedPoints, { x: xb, y: y0 });
      }
      if (yL !== null && leftJump && yL >= yClipMin && yL <= yClipMax) {
        pushUniquePoint(openPoints, { x: xb, y: yL });
      }
      if (yR !== null && rightJump && yR >= yClipMin && yR <= yClipMax) {
        pushUniquePoint(openPoints, { x: xb, y: yR });
      }
    } else if (y0 !== null && ((yL === null) !== (yR === null))) {
      // Closed endpoint of a single-sided piecewise domain
      if (y0 >= yClipMin && y0 <= yClipMax) {
        pushUniquePoint(closedPoints, { x: xb, y: y0 });
      }
    }
  };

  const refineNullEdge = (xNull: number, xFinite: number): { x: number; y: number } | null => {
    let lo = xNull;
    let hi = xFinite;
    let bestX = xFinite;
    let bestY = evalX(xFinite);
    if (bestY === null) return null;

    for (let iter = 0; iter < 24; iter++) {
      const mid = (lo + hi) / 2;
      const ym = evalX(mid);
      if (ym === null || !Number.isFinite(ym)) {
        lo = mid;
      } else {
        hi = mid;
        bestX = mid;
        bestY = ym;
      }
    }

    const snappedX = snapNiceBoundary(bestX);
    const ySnap = evalX(snappedX);
    const finalX = ySnap !== null && Number.isFinite(ySnap) ? snappedX : bestX;
    const finalY = ySnap !== null && Number.isFinite(ySnap) ? ySnap : bestY;

    if (Math.abs(finalY) > closedEdgeMaxY) {
      if (finalX >= viewport.xMin && finalX <= viewport.xMax) {
        pushUniqueAsymptote(asymptotes, finalX);
      }
      return null;
    }

    return { x: finalX, y: finalY };
  };

  const analyzeSteepInterval = (
    p1: Point2D,
    p2: Point2D,
  ):
    | { kind: 'continuous' }
    | { kind: 'asymptote'; x: number }
    | { kind: 'jump'; x: number; yL: number; yR: number; y0: number | null } => {
    let loX = p1.x;
    let hiX = p2.x;
    let loY = p1.y;
    let hiY = p2.y;
    const initDiff = Math.abs(p2.y - p1.y);

    // Sign-changing steep interval: bisect straight onto the pole or jump
    if (loY * hiY < 0) {
      for (let iter = 0; iter < 24; iter++) {
        const midX = (loX + hiX) / 2;
        const midY = evalX(midX);
        if (midY === null || !Number.isFinite(midY)) {
          return { kind: 'asymptote', x: snapNiceBoundary(midX) };
        }
        if (midY * loY > 0) {
          loX = midX;
          loY = midY;
        } else {
          hiX = midX;
          hiY = midY;
        }
        if (Math.abs(hiX - loX) < 1e-6) break;
      }

      const residual = Math.abs(hiY - loY);
      const width = Math.max(Math.abs(hiX - loX), 1e-9);
      const mid = snapNiceBoundary((loX + hiX) / 2);

      if (Math.max(Math.abs(loY), Math.abs(hiY)) > asymYThreshold || residual > spanY * 1.1) {
        return { kind: 'asymptote', x: mid };
      }
      if (residual > Math.max(0.15, initDiff * 0.55) && residual / width > 200) {
        const yL = evalX(mid - SIDE_PROBE_EPS) ?? loY;
        const yR = evalX(mid + SIDE_PROBE_EPS) ?? hiY;
        const y0 = evalX(mid);
        return { kind: 'jump', x: mid, yL, yR, y0 };
      }
      return { kind: 'continuous' };
    }

    let sawInteriorPeak = false;
    const endMaxAbs = Math.max(Math.abs(p1.y), Math.abs(p2.y));

    for (let iter = 0; iter < 18; iter++) {
      const midX = (loX + hiX) / 2;
      const midY = evalX(midX);
      if (midY === null || !Number.isFinite(midY)) {
        return { kind: 'asymptote', x: snapNiceBoundary(midX) };
      }

      // Check for even-order pole peaking between same-sign finite endpoints
      if (Math.abs(midY) > asymYThreshold && Math.abs(midY) > endMaxAbs * 1.25) {
        sawInteriorPeak = true;
      }

      const dLeft = Math.abs(midY - loY);
      const dRight = Math.abs(hiY - midY);
      if (dLeft >= dRight) {
        hiX = midX;
        hiY = midY;
      } else {
        loX = midX;
        loY = midY;
      }

      if (Math.abs(hiX - loX) < 1e-4) break;
    }

    const residual = Math.abs(hiY - loY);
    const width = Math.max(Math.abs(hiX - loX), 1e-9);
    const mid = snapNiceBoundary((loX + hiX) / 2);

    if (sawInteriorPeak) {
      return { kind: 'asymptote', x: mid };
    }

    if (residual > Math.max(0.15, initDiff * 0.55) && residual / width > 200) {
      const yL = evalX(mid - SIDE_PROBE_EPS) ?? loY;
      const yR = evalX(mid + SIDE_PROBE_EPS) ?? hiY;
      const y0 = evalX(mid);
      return { kind: 'jump', x: mid, yL, yR, y0 };
    }

    return { kind: 'continuous' };
  };

  for (const x of dedupedXs) {
    // Handle exact crossing of any piecewise boundary xb
    let hitExactBoundary = false;
    while (
      nextBoundaryIdx < boundaryXs.length &&
      x >= boundaryXs[nextBoundaryIdx] - 1e-12
    ) {
      const xb = boundaryXs[nextBoundaryIdx];
      nextBoundaryIdx += 1;
      const yL = evalX(xb - SIDE_PROBE_EPS);
      if (prevPoint !== null && prevPoint.x < xb && yL !== null && prevInClip) {
        if (yL >= yClipMin && yL <= yClipMax) {
          current.push({ x: xb, y: yL });
        }
      }
      flushSegment();
      emitBoundaryPoints(xb);
      prevPoint = null;
      prevInClip = false;
      prevWasNull = false;
      prevNullX = null;

      if (Math.abs(x - xb) < 1e-12) {
        hitExactBoundary = true;
      } else {
        const yR = evalX(xb + SIDE_PROBE_EPS);
        if (yR !== null && yR >= yClipMin && yR <= yClipMax) {
          current.push({ x: xb, y: yR });
          prevPoint = { x: xb, y: yR };
          prevInClip = true;
        }
      }
    }
    if (hitExactBoundary) {
      continue;
    }

    const y = evalX(x);
    if (y === null || !Number.isFinite(y)) {
      if (prevPoint !== null && prevInClip) {
        const edge = refineNullEdge(x, prevPoint.x);
        if (edge && edge.y >= yClipMin && edge.y <= yClipMax) {
          current.push(edge);
          if (closedPoints.length < MAX_JUMP_MARKERS && Math.abs(edge.x - x) < step * 1.5) {
            // Confirm it's truly finite at the snapped boundary (exclude open edges like ln(x))
            const snappedEdge = snapNiceBoundary(edge.x);
            const isOpenSnappedEdge =
              Math.abs(snappedEdge - edge.x) < 1e-3 && evalX(snappedEdge) === null;
            const check = evalX(edge.x);
            if (!isOpenSnappedEdge && check !== null && Math.abs(check) <= closedEdgeMaxY) {
              pushUniquePoint(closedPoints, edge);
            }
          }
        }
      }
      flushSegment();
      prevPoint = null;
      prevInClip = false;
      prevWasNull = true;
      prevNullX = x;
      continue;
    }

    const pt: Point2D = { x, y };
    const inClip = y >= yClipMin && y <= yClipMax;

    // Entering finite domain after a null region (e.g., left end of sqrt(9 - x^2))
    if (prevWasNull && prevNullX !== null) {
      prevWasNull = false;
      const edge = refineNullEdge(prevNullX, x);
      prevNullX = null;
      if (edge && edge.y >= yClipMin && edge.y <= yClipMax) {
        current.push(edge);
        if (closedPoints.length < MAX_JUMP_MARKERS) {
          const snappedEdge = snapNiceBoundary(edge.x);
          const isOpenSnappedEdge =
            Math.abs(snappedEdge - edge.x) < 1e-3 && evalX(snappedEdge) === null;
          const check = evalX(edge.x);
          if (!isOpenSnappedEdge && check !== null && Math.abs(check) <= closedEdgeMaxY) {
            pushUniquePoint(closedPoints, edge);
          }
        }
      }
      if (inClip) {
        current.push(pt);
      }
      prevPoint = pt;
      prevInClip = inClip;
      continue;
    }

    // Check steep jumps / vertical asymptotes inside continuous regions
    if (prevPoint !== null) {
      const dx = Math.max(pt.x - prevPoint.x, 1e-9);
      const dy = Math.abs(pt.y - prevPoint.y);
      const slope = dy / dx;
      const isSteep =
        dy > stepCheckThreshold && slope > Math.max(2.5, (spanY / spanX) * 2);

      if (
        isSteep &&
        (inClip ||
          prevInClip ||
          prevPoint.y * pt.y < 0 ||
          Math.max(Math.abs(prevPoint.y), Math.abs(pt.y)) > 50)
      ) {
        const result = analyzeSteepInterval(prevPoint, pt);
        if (result.kind === 'asymptote') {
          flushSegment();
          if (result.x >= viewport.xMin && result.x <= viewport.xMax) {
            pushUniqueAsymptote(asymptotes, result.x);
          }
          if (inClip) {
            current.push(pt);
          }
          prevPoint = pt;
          prevInClip = inClip;
          continue;
        }
        if (result.kind === 'jump') {
          if (prevInClip && result.yL >= yClipMin && result.yL <= yClipMax) {
            current.push({ x: result.x, y: result.yL });
          }
          flushSegment();
          if (
            result.x >= viewport.xMin &&
            result.x <= viewport.xMax &&
            openPoints.length + closedPoints.length < MAX_JUMP_MARKERS * 2
          ) {
            if (result.y0 !== null && result.y0 >= yClipMin && result.y0 <= yClipMax) {
              pushUniquePoint(closedPoints, { x: result.x, y: result.y0 });
            }
            if (
              result.yL >= yClipMin &&
              result.yL <= yClipMax &&
              (result.y0 === null || Math.abs(result.yL - result.y0) > jumpTol)
            ) {
              pushUniquePoint(openPoints, { x: result.x, y: result.yL });
            }
            if (
              result.yR >= yClipMin &&
              result.yR <= yClipMax &&
              (result.y0 === null || Math.abs(result.yR - result.y0) > jumpTol)
            ) {
              pushUniquePoint(openPoints, { x: result.x, y: result.yR });
            }
          }
          if (result.yR >= yClipMin && result.yR <= yClipMax) {
            current.push({ x: result.x, y: result.yR });
          }
          if (inClip) {
            current.push(pt);
          }
          prevPoint = pt;
          prevInClip = inClip;
          continue;
        }
      }
    }

    if (inClip) {
      if (!prevInClip && prevPoint !== null) {
        const yLimit = prevPoint.y > yClipMax ? yClipMax : yClipMin;
        const entry = interpolateClipBoundary(pt, prevPoint, yLimit);
        if (entry) current.push(entry);
      }
      current.push(pt);
    } else {
      if (prevInClip && prevPoint !== null) {
        const yLimit = y > yClipMax ? yClipMax : yClipMin;
        const exit = interpolateClipBoundary(prevPoint, pt, yLimit);
        if (exit) current.push(exit);
      }
      flushSegment();
    }

    prevPoint = pt;
    prevInClip = inClip;
  }

  flushSegment();
  asymptotes.sort((p, q) => p.value - q.value);

  return { segments, asymptotes, openPoints, closedPoints, anchor };
}

interface RawInterval {
  low: number;
  lowClosed: boolean;
  high: number;
  highClosed: boolean;
}

function refineDomainEdgeInU(
  spec: ParsedCustomFunction,
  uNull: number,
  uValid: number,
): { u: number; closed: boolean } {
  let lo = uNull;
  let hi = uValid;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    const ym = evaluateCustomAstRaw(spec, mid);
    if (ym === null) lo = mid;
    else hi = mid;
  }
  const snapped = snapNiceBoundary(hi);
  const valSnap = evaluateCustomAstRaw(spec, snapped);
  const valHi = evaluateCustomAstRaw(spec, hi);
  if (Math.abs(snapped - hi) < 1e-3 && valSnap === null) {
    return { u: snapped, closed: false };
  }
  if (valHi !== null && Math.abs(valHi) > 1e4) {
    return { u: Math.abs(snapped - hi) < 1e-3 ? snapped : cleanZero(hi), closed: false };
  }
  if (valSnap !== null && Math.abs(snapped - hi) < 1e-3) {
    return { u: snapped, closed: true };
  }
  return { u: cleanZero(hi), closed: valHi !== null };
}

function formatBoundValue(value: number): string {
  const cleaned = cleanZero(value);
  if (Math.abs(cleaned - Math.round(cleaned)) < 1e-3) {
    return String(Math.round(cleaned));
  }
  return formatNumber(cleaned, 2);
}

function probeBoundaryDivergence(
  spec: ParsedCustomFunction,
  a: number,
  k: number,
  uEdge: number,
  dir: 1 | -1,
): { unboundedDown: boolean; unboundedUp: boolean } {
  let unboundedDown = false;
  let unboundedUp = false;
  const deltas = [1e-3, 1e-5, 1e-7, 1e-9, 1e-11];
  const samples: number[] = [];

  for (const d of deltas) {
    const raw = evaluateCustomAstRaw(spec, uEdge + dir * d);
    if (raw === null || !Number.isFinite(raw)) continue;
    const ty = a * raw + k;
    if (!Number.isFinite(ty)) continue;
    if (ty < -1e3) unboundedDown = true;
    if (ty > 1e3) unboundedUp = true;
    samples.push(ty);
  }

  // Detect slow logarithmic divergence such as ln(x) as x -> 0+
  if (samples.length >= 4 && (!unboundedDown || !unboundedUp)) {
    const first = samples[0];
    const mid = samples[2];
    const last = samples[samples.length - 1];
    const step1 = mid - first;
    const step2 = last - mid;
    if (step1 < -3 && step2 < -3 && Math.abs(last - first) > 12 && Math.abs(step2) >= Math.abs(step1) * 0.45) {
      unboundedDown = true;
    } else if (step1 > 3 && step2 > 3 && Math.abs(last - first) > 12 && Math.abs(step2) >= Math.abs(step1) * 0.45) {
      unboundedUp = true;
    }
  }

  return { unboundedDown, unboundedUp };
}

export function estimateCustomDomainRange(
  spec: ParsedCustomFunction,
  params: TransformParams,
): DomainRangeResult {
  const { a, b, h, k } = params;

  if (isZero(b)) {
    const f0 = evaluateCustomAst(spec, 0);
    if (f0 === null) {
      return {
        domainLatex: '\\emptyset',
        rangeLatex: '\\emptyset',
        isEmpty: true,
        isConstant: false,
      };
    }
    const val = cleanZero(isZero(a) ? k : a * f0 + k);
    return {
      domainLatex: '(-\\infty, \\infty)',
      rangeLatex: `\\{${formatNumber(val)}\\}`,
      isEmpty: false,
      isConstant: true,
    };
  }

  const U_LIMIT = 20;
  const STEPS = 2000;
  const du = (2 * U_LIMIT) / STEPS;
  const boundaryUs = extractPiecewiseBoundaries(spec);

  const us: number[] = [];
  for (let i = 0; i <= STEPS; i++) {
    us.push(-U_LIMIT + i * du);
  }
  for (const ub of boundaryUs) {
    if (ub >= -U_LIMIT && ub <= U_LIMIT) {
      us.push(ub - 1e-5, ub, ub + 1e-5);
    }
  }
  us.sort((p, q) => p - q);

  const dedupedUs: number[] = [];
  for (const u of us) {
    if (dedupedUs.length === 0 || Math.abs(u - dedupedUs[dedupedUs.length - 1]) > 1e-9) {
      dedupedUs.push(u);
    }
  }

  const uVals: number[] = [];
  const baseRawVals: Array<number | null> = [];
  const yRawVals: Array<number | null> = [];
  for (const u of dedupedUs) {
    const baseY = evaluateCustomAstRaw(spec, u);
    uVals.push(u);
    baseRawVals.push(baseY);
    if (baseY === null) {
      yRawVals.push(null);
    } else {
      const ty = isZero(a) ? k : a * baseY + k;
      yRawVals.push(Number.isFinite(ty) ? ty : null);
    }
  }

  // Track detected poles and open finite edges for accurate range divergence probing
  const poleProbeTasks: Array<{ u: number; dir: 1 | -1 }> = [];
  const rawIntervals: RawInterval[] = [];
  let inRun = false;
  let runStartU = -U_LIMIT;
  let runStartClosed = false;

  const pushPoleSplit = (poleU: number) => {
    const last = rawIntervals[rawIntervals.length - 1];
    if (last && !last.highClosed && Math.abs(last.high - poleU) < 1e-4) {
      return;
    }
    if (Math.abs(runStartU - poleU) < 1e-4 && !runStartClosed) {
      return;
    }
    rawIntervals.push({
      low: runStartU,
      lowClosed: runStartClosed,
      high: poleU,
      highClosed: false,
    });
    poleProbeTasks.push({ u: poleU, dir: -1 }, { u: poleU, dir: 1 });
    runStartU = poleU;
    runStartClosed = false;
  };

  const closeRun = (endIdx: number) => {
    const prevU = uVals[endIdx];
    const nextNullU = uVals[endIdx + 1];
    if (nextNullU === undefined) {
      rawIntervals.push({
        low: runStartU,
        lowClosed: runStartClosed,
        high: Infinity,
        highClosed: false,
      });
    } else {
      const refined = refineDomainEdgeInU(spec, nextNullU, prevU);
      rawIntervals.push({
        low: runStartU,
        lowClosed: runStartClosed,
        high: refined.u,
        highClosed: refined.closed,
      });
      if (!refined.closed) {
        poleProbeTasks.push({ u: refined.u, dir: -1 });
      }
    }
    inRun = false;
  };

  for (let i = 0; i < uVals.length; i++) {
    const y = yRawVals[i];
    if (y !== null) {
      if (!inRun) {
        if (i === 0) {
          runStartU = -Infinity;
          runStartClosed = false;
        } else {
          const refined = refineDomainEdgeInU(spec, uVals[i - 1], uVals[i]);
          runStartU = refined.u;
          runStartClosed = refined.closed;
          if (!refined.closed) {
            poleProbeTasks.push({ u: refined.u, dir: 1 });
          }
        }
        inRun = true;
      } else if (i > 0) {
        const prevBaseY = baseRawVals[i - 1];
        const currBaseY = baseRawVals[i];
        if (prevBaseY !== null && currBaseY !== null) {
          const endMaxAbs = Math.max(Math.abs(prevBaseY), Math.abs(currBaseY));
          let poleFound: number | null = null;

          if (Math.abs(currBaseY - prevBaseY) > 15 && prevBaseY * currBaseY < 0) {
            // Sign-change bisection catches rational poles and irrational poles (e.g., tan at pi/2)
            let lo = uVals[i - 1];
            let hi = uVals[i];
            let loVal = prevBaseY;
            for (let it = 0; it < 24; it++) {
              const m = (lo + hi) / 2;
              const ym = evaluateCustomAstRaw(spec, m);
              if (ym === null || !Number.isFinite(ym) || Math.abs(ym) > 1e5) {
                poleFound = m;
                break;
              }
              if (ym * loVal > 0) {
                lo = m;
                loVal = ym;
              } else {
                hi = m;
              }
            }
            if (poleFound === null) {
              const midEnd = (lo + hi) / 2;
              const midVal = evaluateCustomAstRaw(spec, midEnd);
              if (midVal === null || Math.abs(midVal) > 1e4) {
                poleFound = midEnd;
              }
            }
          } else if (endMaxAbs > 50) {
            // Same-sign peak search catches off-grid even-order poles (e.g., 1/(x - 2.01)^2)
            let lo = uVals[i - 1];
            let hi = uVals[i];
            const midInit = (lo + hi) / 2;
            const midInitVal = evaluateCustomAstRaw(spec, midInit);
            if (
              midInitVal === null ||
              !Number.isFinite(midInitVal) ||
              Math.abs(midInitVal) > endMaxAbs * 1.15
            ) {
              for (let it = 0; it < 24; it++) {
                const m1 = lo + (hi - lo) / 3;
                const m2 = hi - (hi - lo) / 3;
                const v1 = evaluateCustomAstRaw(spec, m1);
                const v2 = evaluateCustomAstRaw(spec, m2);
                if (v1 === null || !Number.isFinite(v1) || Math.abs(v1) > 1e5) {
                  poleFound = m1;
                  break;
                }
                if (v2 === null || !Number.isFinite(v2) || Math.abs(v2) > 1e5) {
                  poleFound = m2;
                  break;
                }
                if (Math.abs(v1) >= Math.abs(v2)) {
                  hi = m2;
                } else {
                  lo = m1;
                }
              }
              if (poleFound === null) {
                const cand = (lo + hi) / 2;
                const vc = evaluateCustomAstRaw(spec, cand);
                if (vc === null || Math.abs(vc) > Math.max(1e4, endMaxAbs * 2)) {
                  poleFound = cand;
                }
              }
            }
          }

          if (poleFound !== null) {
            pushPoleSplit(snapNiceBoundary(poleFound));
          }
        }
      }
    } else if (inRun) {
      closeRun(i - 1);
    }
  }
  if (inRun) {
    closeRun(uVals.length - 1);
  }

  // Filter degenerate intervals unless truly isolated single valid points
  const finiteYCount = yRawVals.filter((y): y is number => y !== null).length;
  if (finiteYCount === 0 || rawIntervals.length === 0) {
    return {
      domainLatex: '\\emptyset',
      rangeLatex: '\\emptyset',
      isEmpty: true,
      isConstant: false,
    };
  }

  // Transform domain intervals u -> x = u / b + h (flipping when b < 0)
  const xIntervals: RawInterval[] = rawIntervals.map((iv) => {
    const mapEdge = (u: number) =>
      u === -Infinity
        ? b > 0
          ? -Infinity
          : Infinity
        : u === Infinity
          ? b > 0
            ? Infinity
            : -Infinity
          : cleanZero(u / b + h);
    const x1 = mapEdge(iv.low);
    const x2 = mapEdge(iv.high);
    if (b > 0) {
      return { low: x1, lowClosed: iv.lowClosed, high: x2, highClosed: iv.highClosed };
    }
    return { low: x2, lowClosed: iv.highClosed, high: x1, highClosed: iv.lowClosed };
  });
  xIntervals.sort((p, q) => p.low - q.low);

  // Merge adjacent intervals if both touch with closed endpoint
  const mergedX: RawInterval[] = [];
  for (const iv of xIntervals) {
    const last = mergedX[mergedX.length - 1];
    if (
      last &&
      Number.isFinite(last.high) &&
      Number.isFinite(iv.low) &&
      Math.abs(last.high - iv.low) < 1e-4 &&
      (last.highClosed || iv.lowClosed)
    ) {
      last.high = iv.high;
      last.highClosed = iv.highClosed;
    } else {
      mergedX.push({ ...iv });
    }
  }

  let domainLatex: string;
  if (
    mergedX.length === 1 &&
    mergedX[0].low === -Infinity &&
    mergedX[0].high === Infinity
  ) {
    domainLatex = '(-\\infty, \\infty)';
  } else {
    const pieces = mergedX.slice(0, 4).map((iv) => {
      if (Number.isFinite(iv.low) && Number.isFinite(iv.high) && Math.abs(iv.high - iv.low) < 1e-4) {
        return `\\{${formatBoundValue(iv.low)}\\}`;
      }
      const lBr = iv.low === -Infinity ? '(' : iv.lowClosed ? '[' : '(';
      const rBr = iv.high === Infinity ? ')' : iv.highClosed ? ']' : ')';
      const lVal = iv.low === -Infinity ? '-\\infty' : formatBoundValue(iv.low);
      const rVal = iv.high === Infinity ? '\\infty' : formatBoundValue(iv.high);
      return `${lBr}${lVal}, ${rVal}${rBr}`;
    });
    const suffix = mergedX.length > 4 ? ' \\cup \\dots' : '';
    domainLatex = `\\approx ${pieces.join(' \\cup ')}${suffix}`;
  }

  // Range calculation using raw un-rounded values so tiny asymptotes (e.g. e^-400) stay distinct from exact 0
  let minY = Infinity;
  let maxY = -Infinity;
  for (const y of yRawVals) {
    if (y === null || !Number.isFinite(y)) continue;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  if (isZero(a) || maxY - minY < 1e-6) {
    const cVal = cleanZero((minY + maxY) / 2);
    return {
      domainLatex,
      rangeLatex: `\\{${formatNumber(cVal)}\\}`,
      isEmpty: false,
      isConstant: true,
    };
  }

  // Probe far tails to distinguish unbounded growth from horizontal asymptotes
  let minFar = minY;
  let maxFar = maxY;
  const farUs = [-500, -100, -40, 40, 100, 500];
  let grewDownFar = false;
  let grewUpFar = false;
  let approachedMinAtTail = false;
  let approachedMaxAtTail = false;

  const yLeftMid = evaluateCustomAstRaw(spec, -10);
  const yRightMid = evaluateCustomAstRaw(spec, 10);
  const yLeftEdge = yRawVals[0];
  const yRightEdge = yRawVals[yRawVals.length - 1];

  const mappedLeftMid = yLeftMid !== null ? a * yLeftMid + k : null;
  const mappedRightMid = yRightMid !== null ? a * yRightMid + k : null;

  if (
    yLeftEdge !== null &&
    mappedLeftMid !== null &&
    yLeftEdge < mappedLeftMid &&
    Math.abs(yLeftEdge - minY) <= Math.max(1e-6, Math.abs(minY) * 1e-3)
  ) {
    approachedMinAtTail = true;
  }
  if (
    yRightEdge !== null &&
    mappedRightMid !== null &&
    yRightEdge < mappedRightMid &&
    Math.abs(yRightEdge - minY) <= Math.max(1e-6, Math.abs(minY) * 1e-3)
  ) {
    approachedMinAtTail = true;
  }
  if (
    yLeftEdge !== null &&
    mappedLeftMid !== null &&
    yLeftEdge > mappedLeftMid &&
    Math.abs(yLeftEdge - maxY) <= Math.max(1e-6, Math.abs(maxY) * 1e-3)
  ) {
    approachedMaxAtTail = true;
  }
  if (
    yRightEdge !== null &&
    mappedRightMid !== null &&
    yRightEdge > mappedRightMid &&
    Math.abs(yRightEdge - maxY) <= Math.max(1e-6, Math.abs(maxY) * 1e-3)
  ) {
    approachedMaxAtTail = true;
  }

  for (const u of farUs) {
    const baseY = evaluateCustomAstRaw(spec, u);
    if (baseY === null) continue;
    const ty = a * baseY + k;
    if (!Number.isFinite(ty)) continue;
    if (ty < minFar) {
      minFar = ty;
      approachedMinAtTail = true;
    }
    if (ty > maxFar) {
      maxFar = ty;
      approachedMaxAtTail = true;
    }
    if (ty < minY - Math.max(1, Math.abs(minY) * 0.25)) grewDownFar = true;
    if (ty > maxY + Math.max(1, Math.abs(maxY) * 0.25)) grewUpFar = true;
  }

  let unboundedDown = grewDownFar || minFar < -1e3;
  let unboundedUp = grewUpFar || maxFar > 1e3;

  // Probe near detected poles and open finite edges (catches 1/x, (x+1)/(x-2), tan(x), ln(x), 0.2/(x-2)^2)
  for (const task of poleProbeTasks) {
    if (unboundedDown && unboundedUp) break;
    const div = probeBoundaryDivergence(spec, a, k, task.u, task.dir);
    if (div.unboundedDown) unboundedDown = true;
    if (div.unboundedUp) unboundedUp = true;
  }

  if (unboundedDown && unboundedUp) {
    return {
      domainLatex,
      rangeLatex: '(-\\infty, \\infty)',
      isEmpty: false,
      isConstant: false,
    };
  }

  const effectiveMin = minFar < minY ? minFar : minY;
  const effectiveMax = maxFar > maxY ? maxFar : maxY;
  const hitMinExact = yRawVals.some((y) => y !== null && Math.abs(y - effectiveMin) < 1e-12);
  const hitMaxExact = yRawVals.some((y) => y !== null && Math.abs(y - effectiveMax) < 1e-12);

  const loOpen = unboundedDown || approachedMinAtTail || !hitMinExact;
  const hiOpen = unboundedUp || approachedMaxAtTail || !hitMaxExact;

  const minLabel = unboundedDown ? '-\\infty' : formatBoundValue(effectiveMin);
  const maxLabel = unboundedUp ? '\\infty' : formatBoundValue(effectiveMax);

  const rangeLatex = `\\approx ${loOpen ? '(' : '['}${minLabel}, ${maxLabel}${hiOpen ? ')' : ']'}`;

  return {
    domainLatex,
    rangeLatex,
    isEmpty: false,
    isConstant: false,
  };
}

export function getCustomWitnessPoints(
  spec: ParsedCustomFunction,
  params: TransformParams,
): WitnessPointRow[] {
  const { a, b, h, k } = params;
  const preferredIntegers = [-2, -1, 0, 1, 2, -3, 3, 4, -4];

  const candidates: Array<{ x: number; y: number; exactInt: boolean }> = [];
  for (const u of preferredIntegers) {
    const y = evaluateCustomAst(spec, u);
    if (y !== null && Number.isFinite(y) && Math.abs(y) <= 100) {
      candidates.push({
        x: u,
        y,
        exactInt: Math.abs(y - Math.round(y)) < 1e-6,
      });
    }
  }

  // Pick up to 3 clean points prioritizing 0 and exact integer outputs
  const chosen: Array<{ x: number; y: number }> = [];
  const tryAdd = (item: { x: number; y: number }) => {
    if (chosen.length >= 3) return;
    if (chosen.some((p) => Math.abs(p.x - item.x) < 1e-6)) return;
    chosen.push({ x: item.x, y: item.y });
  };

  const zeroPt = candidates.find((c) => c.x === 0);
  if (zeroPt && zeroPt.exactInt) tryAdd(zeroPt);

  for (const c of candidates) {
    if (c.exactInt) tryAdd(c);
  }
  if (zeroPt) tryAdd(zeroPt);
  for (const c of candidates) {
    tryAdd(c);
  }

  // Fallback sweep if fewer than 3 integers are in the domain
  if (chosen.length < 3) {
    for (let i = -40; i <= 40 && chosen.length < 3; i++) {
      const u = cleanZero(i * 0.25);
      if (chosen.some((p) => Math.abs(p.x - u) < 0.2)) continue;
      const y = evaluateCustomAst(spec, u);
      if (y !== null && Number.isFinite(y) && Math.abs(y) <= 100) {
        chosen.push({ x: u, y });
      }
    }
  }

  chosen.sort((p, q) => p.x - q.x);

  return chosen.map((base) => {
    const baseXLabel = formatNumber(base.x);
    const baseYLabel = formatNumber(base.y);

    if (isZero(b)) {
      if (!isZero(base.x)) {
        return {
          base,
          transformed: null,
          baseXLabel,
          baseYLabel,
          transformedXLabel: '—',
          transformedYLabel: '—',
        };
      }
      const tx = cleanZero(h);
      const ty = cleanZero(a * base.y + k);
      return {
        base,
        transformed: { x: tx, y: ty },
        baseXLabel,
        baseYLabel,
        transformedXLabel: formatNumber(tx),
        transformedYLabel: formatNumber(ty),
      };
    }

    const tx = cleanZero(base.x / b + h);
    const ty = cleanZero(a * base.y + k);
    return {
      base,
      transformed: { x: tx, y: ty },
      baseXLabel,
      baseYLabel,
      transformedXLabel: formatNumber(tx),
      transformedYLabel: formatNumber(ty),
    };
  });
}
