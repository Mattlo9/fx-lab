import { sampleCustomFunction } from './customAnalysis';
import type { ParsedCustomFunction } from './customParser';
import { evaluateTransformed, getAnchorPoint } from './functions';
import { cleanZero, formatNumber, isZero } from './numbers';
import type { Asymptote, BaseFnId, Point2D, SampledCurve, TransformParams, Viewport } from './types';

const ASYMPTOTE_OFFSETS = [1e-4, 4e-4, 1.5e-3, 5e-3, 1.5e-2, 4e-2, 0.1, 0.25];

function buildSampleXValues(
  fn: BaseFnId,
  params: TransformParams,
  xStart: number,
  xEnd: number,
  sampleCount: number,
): number[] {
  const xs: number[] = [];
  const step = (xEnd - xStart) / sampleCount;

  for (let i = 0; i <= sampleCount; i++) {
    xs.push(xStart + i * step);
  }

  // Always include h explicitly so vertices (|x|) and endpoints (√x) stay exact
  if (params.h >= xStart && params.h <= xEnd) {
    xs.push(params.h);
  }

  // Add dense points near vertical asymptotes for crisp branches
  if (!isZero(params.b) && (fn === 'inv' || fn === 'log2')) {
    for (const offset of ASYMPTOTE_OFFSETS) {
      const left = params.h - offset;
      const right = params.h + offset;
      if (left >= xStart && left <= xEnd) {
        if (fn === 'inv' || params.b < 0) xs.push(left);
      }
      if (right >= xStart && right <= xEnd) {
        if (fn === 'inv' || params.b > 0) xs.push(right);
      }
    }
  }

  xs.sort((p, q) => p - q);

  // Deduplicate near-identical x values while preserving exact h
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

export function getAsymptotes(fn: BaseFnId, params: TransformParams): Asymptote[] {
  const { a, b, h, k } = params;
  if (isZero(a) || isZero(b)) return [];

  const hLabel = `x = ${formatNumber(h)}`;
  const kLabel = `y = ${formatNumber(k)}`;

  switch (fn) {
    case 'exp':
      return [{ axis: 'y', value: cleanZero(k), param: 'k', labelLatex: kLabel }];
    case 'inv':
      return [
        { axis: 'x', value: cleanZero(h), param: 'h', labelLatex: hLabel },
        { axis: 'y', value: cleanZero(k), param: 'k', labelLatex: kLabel },
      ];
    case 'log2':
      return [{ axis: 'x', value: cleanZero(h), param: 'h', labelLatex: hLabel }];
    default:
      return [];
  }
}

export function sampleFunction(
  fn: BaseFnId,
  params: TransformParams,
  viewport: Viewport,
  sampleCount = 360,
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

  const asymptotes = getAsymptotes(fn, params);
  const anchor = getAnchorPoint(fn, params);
  const openPoints: Point2D[] = [];
  const closedPoints: Point2D[] = [];

  if (!isZero(params.b)) {
    if (fn === 'sqrt') {
      closedPoints.push({ x: cleanZero(params.h), y: cleanZero(params.k) });
    } else if (isZero(params.a) && (fn === 'inv' || fn === 'log2')) {
      openPoints.push({ x: cleanZero(params.h), y: cleanZero(params.k) });
    }
  }

  // Undefined rational or log when b = 0
  if (isZero(params.b) && (fn === 'inv' || fn === 'log2')) {
    return { segments: [], asymptotes, openPoints, closedPoints, anchor };
  }

  const xs = buildSampleXValues(fn, params, xStart, xEnd, sampleCount);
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
    if (fn === 'inv' && !isZero(params.b) && prevPoint !== null) {
      const crossedH =
        (prevPoint.x < params.h && x >= params.h) ||
        (prevPoint.x <= params.h && x > params.h);
      if (crossedH) {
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
