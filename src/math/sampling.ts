import { sampleCustomFunction } from './customAnalysis';
import type { ParsedCustomFunction } from './customParser';
import {
  POLY_VERTICES,
  evaluateTransformed,
  getAnchorPoint,
  isUndefinedAtZeroB,
} from './functions';
import { cleanZero, formatNumber, formatPiPlain, isZero } from './numbers';
import type { Asymptote, BaseFnId, Point2D, SampledCurve, TransformParams, Viewport } from './types';

const DEFAULT_ASYMPTOTE_VIEWPORT: Viewport = {
  xMin: -10,
  xMax: 10,
  yMin: -10,
  yMax: 10,
};

const ASYMPTOTE_OFFSETS = [1e-4, 4e-4, 1.5e-3, 5e-3, 1.5e-2, 4e-2, 0.1, 0.25];
const CBRT_OFFSETS = [1e-5, 1e-4, 5e-4, 2e-3, 8e-3, 0.025, 0.075, 0.2];
const MAX_TAN_POLES = 60;

export function getTanPoles(
  params: TransformParams,
  xLow: number,
  xHigh: number,
): number[] {
  if (isZero(params.b) || xHigh < xLow) return [];

  const period = Math.PI / Math.abs(params.b);
  const firstPole = params.h + Math.PI / (2 * params.b);
  const nMin = Math.ceil((xLow - firstPole) / period - 1e-12);
  const nMax = Math.floor((xHigh - firstPole) / period + 1e-12);

  if (nMax < nMin) return [];
  const count = nMax - nMin + 1;
  if (count > MAX_TAN_POLES) return [];

  const poles: number[] = [];
  for (let n = nMin; n <= nMax; n++) {
    poles.push(cleanZero(firstPole + n * period));
  }
  poles.sort((p, q) => p - q);
  return poles;
}

function buildSampleXValues(
  fn: BaseFnId,
  params: TransformParams,
  xStart: number,
  xEnd: number,
  sampleCount: number,
  tanPoles: readonly number[],
): number[] {
  const xs: number[] = [];
  const step = (xEnd - xStart) / sampleCount;

  for (let i = 0; i <= sampleCount; i++) {
    xs.push(xStart + i * step);
  }

  // Always include h explicitly so vertices (|x|), inflection points (x^3, cbrt), and endpoints (√x) stay exact
  if (params.h >= xStart && params.h <= xEnd) {
    xs.push(params.h);
  }

  // Extra symmetric density near vertical tangent of cbrt(x) at x = h
  if (fn === 'cbrt' && !isZero(params.b)) {
    for (const offset of CBRT_OFFSETS) {
      const scaledOffset = offset / Math.abs(params.b);
      const left = params.h - scaledOffset;
      const right = params.h + scaledOffset;
      if (left >= xStart && left <= xEnd) xs.push(left);
      if (right >= xStart && right <= xEnd) xs.push(right);
    }
  }

  // Include all transformed vertices explicitly for polygonal f(x)
  if (fn === 'poly' && !isZero(params.b)) {
    for (const vertex of POLY_VERTICES) {
      const tx = cleanZero(vertex.x / params.b + params.h);
      if (tx >= xStart && tx <= xEnd) {
        xs.push(tx);
      }
    }
  }

  // Add dense points near vertical asymptotes for crisp branches
  if (!isZero(params.b) && (fn === 'inv' || fn === 'inv2' || fn === 'log2' || fn === 'ln')) {
    const isTwoSided = fn === 'inv' || fn === 'inv2';
    for (const offset of ASYMPTOTE_OFFSETS) {
      const left = params.h - offset;
      const right = params.h + offset;
      if (left >= xStart && left <= xEnd) {
        if (isTwoSided || params.b < 0) xs.push(left);
      }
      if (right >= xStart && right <= xEnd) {
        if (isTwoSided || params.b > 0) xs.push(right);
      }
    }
  }

  // Add dense points on both sides of every periodic pole of tan(x)
  if (fn === 'tan' && !isZero(params.b)) {
    for (const pole of tanPoles) {
      for (const offset of ASYMPTOTE_OFFSETS) {
        const scaled = offset / Math.max(Math.abs(params.b), 0.25);
        const left = pole - scaled;
        const right = pole + scaled;
        if (left >= xStart && left <= xEnd) xs.push(left);
        if (right >= xStart && right <= xEnd) xs.push(right);
      }
    }
  }

  xs.sort((p, q) => p - q);

  // Deduplicate near-identical x values while preserving exact key points
  const deduped: number[] = [];
  for (const x of xs) {
    if (deduped.length === 0 || Math.abs(x - deduped[deduped.length - 1]) > 1e-10) {
      deduped.push(x);
    }
  }
  return deduped;
}

function interpolateBoundary(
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

export function getAsymptotes(
  fn: BaseFnId,
  params: TransformParams,
  viewport: Viewport = DEFAULT_ASYMPTOTE_VIEWPORT,
  piMode = false,
): Asymptote[] {
  const { a, b, h, k } = params;
  if (isZero(a) || isZero(b)) return [];

  const hLabel = `x = ${formatNumber(h)}`;
  const kLabel = `y = ${formatNumber(k)}`;

  switch (fn) {
    case 'exp':
    case 'expE':
      return [{ axis: 'y', value: cleanZero(k), param: 'k', labelLatex: kLabel }];
    case 'inv':
    case 'inv2':
      return [
        { axis: 'x', value: cleanZero(h), param: 'h', labelLatex: hLabel },
        { axis: 'y', value: cleanZero(k), param: 'k', labelLatex: kLabel },
      ];
    case 'log2':
    case 'ln':
      return [{ axis: 'x', value: cleanZero(h), param: 'h', labelLatex: hLabel }];
    case 'tan': {
      const poles = getTanPoles(params, viewport.xMin, viewport.xMax);
      return poles.map((pole) => ({
        axis: 'x' as const,
        value: pole,
        param: 'h' as const,
        labelLatex: `x = ${piMode ? formatPiPlain(pole) : formatNumber(pole)}`,
      }));
    }
    default:
      return [];
  }
}

export function sampleFunction(
  fn: BaseFnId,
  params: TransformParams,
  viewport: Viewport,
  sampleCount = 360,
  piMode = false,
  customSpec?: ParsedCustomFunction | null,
): SampledCurve {
  if (fn === 'custom') {
    if (!customSpec) {
      return { segments: [], asymptotes: [], openPoints: [], closedPoints: [], anchor: null };
    }
    return sampleCustomFunction(customSpec, params, viewport, sampleCount);
  }
  const spanX = viewport.xMax - viewport.xMin;
  const spanY = viewport.yMax - viewport.yMin;
  const marginX = 0.25 * spanX;
  const xStart = viewport.xMin - marginX;
  const xEnd = viewport.xMax + marginX;

  const yClipMargin = 0.5 * spanY;
  const yClipMin = viewport.yMin - yClipMargin;
  const yClipMax = viewport.yMax + yClipMargin;

  const asymptotes = getAsymptotes(fn, params, viewport, piMode);
  const anchor = getAnchorPoint(fn, params);
  const openPoints: Point2D[] = [];
  const closedPoints: Point2D[] = [];

  if (!isZero(params.b)) {
    if (fn === 'sqrt') {
      closedPoints.push({ x: cleanZero(params.h), y: cleanZero(params.k) });
    } else if (fn === 'poly') {
      const first = POLY_VERTICES[0];
      const last = POLY_VERTICES[POLY_VERTICES.length - 1];
      const yFirst = isZero(params.a) ? cleanZero(params.k) : cleanZero(params.a * first.y + params.k);
      const yLast = isZero(params.a) ? cleanZero(params.k) : cleanZero(params.a * last.y + params.k);
      closedPoints.push(
        { x: cleanZero(first.x / params.b + params.h), y: yFirst },
        { x: cleanZero(last.x / params.b + params.h), y: yLast },
      );
    } else if (isZero(params.a) && isUndefinedAtZeroB(fn)) {
      openPoints.push({ x: cleanZero(params.h), y: cleanZero(params.k) });
    } else if (isZero(params.a) && fn === 'tan') {
      const visiblePoles = getTanPoles(params, viewport.xMin, viewport.xMax);
      for (const pole of visiblePoles) {
        openPoints.push({ x: pole, y: cleanZero(params.k) });
      }
    }
  }

  // Undefined rational or log when b = 0
  if (isZero(params.b) && isUndefinedAtZeroB(fn)) {
    return { segments: [], asymptotes, openPoints, closedPoints, anchor };
  }

  const tanPoles = fn === 'tan' && !isZero(params.b) ? getTanPoles(params, xStart, xEnd) : [];
  const xs = buildSampleXValues(fn, params, xStart, xEnd, sampleCount, tanPoles);
  const segments: Point2D[][] = [];
  let current: Point2D[] = [];
  let prevPoint: Point2D | null = null;
  let prevInClip = false;

  const flushSegment = () => {
    if (current.length >= 2) {
      segments.push(current);
    }
    current = [];
  };

  for (const x of xs) {
    // Explicit branch break at x = h for rational functions
    if ((fn === 'inv' || fn === 'inv2') && !isZero(params.b) && prevPoint !== null) {
      const crossedH =
        (prevPoint.x < params.h && x >= params.h) ||
        (prevPoint.x <= params.h && x > params.h);
      if (crossedH) {
        flushSegment();
        prevPoint = null;
        prevInClip = false;
      }
    }

    // Explicit branch break across any periodic pole for tan(x) via O(1) branch index
    // (decoupled from MAX_TAN_POLES so zoomed-out views never connect across asymptotes)
    if (fn === 'tan' && !isZero(params.b) && prevPoint !== null) {
      const prevBranch = Math.floor((params.b * (prevPoint.x - params.h) + Math.PI / 2) / Math.PI);
      const currBranch = Math.floor((params.b * (x - params.h) + Math.PI / 2) / Math.PI);
      if (prevBranch !== currBranch) {
        flushSegment();
        prevPoint = null;
        prevInClip = false;
      }
    }

    const y = evaluateTransformed(fn, params, x);
    if (y === null || !Number.isFinite(y)) {
      flushSegment();
      prevPoint = null;
      prevInClip = false;
      continue;
    }

    const pt: Point2D = { x, y };
    const inClip = y >= yClipMin && y <= yClipMax;

    if (inClip) {
      if (!prevInClip && prevPoint !== null) {
        const yLimit = prevPoint.y > yClipMax ? yClipMax : yClipMin;
        const entry = interpolateBoundary(pt, prevPoint, yLimit);
        if (entry) {
          current.push(entry);
        }
      }
      current.push(pt);
    } else {
      if (prevInClip && prevPoint !== null) {
        const yLimit = y > yClipMax ? yClipMax : yClipMin;
        const exit = interpolateBoundary(prevPoint, pt, yLimit);
        if (exit) {
          current.push(exit);
        }
      }
      flushSegment();
    }

    prevPoint = pt;
    prevInClip = inClip;
  }

  flushSegment();

  return { segments, asymptotes, openPoints, closedPoints, anchor };
}
