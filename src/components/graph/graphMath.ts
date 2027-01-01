import {
  cleanZero,
  formatNumber,
  getCustomAnchorOffsetY,
  isZero,
  snapToPiQuarter,
  snapToStep,
  type BaseFnId,
  type ParsedCustomFunction,
  type Point2D,
  type TransformParams,
  type Viewport,
} from '@/math';

export interface PlotTransform {
  width: number;
  height: number;
  pixelsPerUnit: number;
  visibleViewport: Viewport;
  mathToPxX: (x: number) => number;
  mathToPxY: (y: number) => number;
  pxToMathX: (px: number) => number;
  pxToMathY: (py: number) => number;
}

/**
 * Computes a 1:1 isotropic coordinate mapping (equivalent to scaleanchor="x")
 * so circles, 45-degree slopes, and parabolas never distort across aspect ratios.
 */
export function createPlotTransform(
  viewport: Viewport,
  width: number,
  height: number,
): PlotTransform {
  const safeW = Math.max(width, 1);
  const safeH = Math.max(height, 1);

  const spanX = Math.max(viewport.xMax - viewport.xMin, 1e-6);
  const spanY = Math.max(viewport.yMax - viewport.yMin, 1e-6);
  const pixelsPerUnit = Math.min(safeW / spanX, safeH / spanY);

  const cx = (viewport.xMin + viewport.xMax) / 2;
  const cy = (viewport.yMin + viewport.yMax) / 2;
  const visHalfW = safeW / (2 * pixelsPerUnit);
  const visHalfH = safeH / (2 * pixelsPerUnit);

  const visibleViewport: Viewport = {
    xMin: cx - visHalfW,
    xMax: cx + visHalfW,
    yMin: cy - visHalfH,
    yMax: cy + visHalfH,
  };

  return {
    width: safeW,
    height: safeH,
    pixelsPerUnit,
    visibleViewport,
    mathToPxX: (x: number) => (x - visibleViewport.xMin) * pixelsPerUnit,
    mathToPxY: (y: number) => (visibleViewport.yMax - y) * pixelsPerUnit,
    pxToMathX: (px: number) => visibleViewport.xMin + px / pixelsPerUnit,
    pxToMathY: (py: number) => visibleViewport.yMax - py / pixelsPerUnit,
  };
}

export interface GridStepSpec {
  minorStep: number;
  majorStep: number;
}

/**
 * Picks clean human-readable major/minor grid spacings from current pixel density.
 */
export function computeGridSteps(pixelsPerUnit: number): GridStepSpec {
  const targetUnits = 64 / Math.max(pixelsPerUnit, 1e-3);
  const candidates = [0.25, 0.5, 1, 2, 5, 10, 20, 50];
  let majorStep = candidates[candidates.length - 1];

  for (const step of candidates) {
    if (step >= targetUnits) {
      majorStep = step;
      break;
    }
  }

  let minorStep: number;
  if (majorStep === 2) {
    minorStep = 1;
  } else if (majorStep === 5) {
    minorStep = 1;
  } else if (majorStep === 10) {
    minorStep = 2;
  } else if (majorStep === 20) {
    minorStep = 5;
  } else {
    minorStep = majorStep / 2;
  }

  return { minorStep, majorStep };
}

/**
 * Picks clean π-multiple major/minor X-axis grid spacings from current pixel density.
 */
export function computePiGridSteps(pixelsPerUnit: number): GridStepSpec {
  const safePpu = Math.max(pixelsPerUnit, 1e-3);
  const candidates = [Math.PI / 4, Math.PI / 2, Math.PI, 2 * Math.PI, 4 * Math.PI];
  let majorStep = candidates[candidates.length - 1];

  for (const step of candidates) {
    if (step * safePpu >= 52) {
      majorStep = step;
      break;
    }
  }

  return { minorStep: majorStep / 2, majorStep };
}

export function generateTicks(min: number, max: number, step: number): number[] {
  if (step <= 0 || !Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    return [];
  }
  const startIndex = Math.ceil(min / step - 1e-9);
  const endIndex = Math.floor(max / step + 1e-9);
  const ticks: number[] = [];
  const count = endIndex - startIndex + 1;
  if (count > 400) return ticks;

  for (let i = startIndex; i <= endIndex; i++) {
    ticks.push(cleanZero(i * step));
  }
  return ticks;
}

export function segmentsToSvgPath(
  segments: Point2D[][],
  transform: PlotTransform,
): string {
  const parts: string[] = [];

  for (const segment of segments) {
    if (segment.length < 2) continue;
    for (let i = 0; i < segment.length; i++) {
      const pt = segment[i];
      const px = transform.mathToPxX(pt.x).toFixed(2);
      const py = transform.mathToPxY(pt.y).toFixed(2);
      parts.push(i === 0 ? `M${px} ${py}` : `L${px} ${py}`);
    }
  }

  return parts.join(' ');
}

/**
 * Maps a dragged anchor position (targetX, targetY) back to updated (h, k) parameters,
 * respecting function-specific anchor definitions (exp at (h, a+k), log2 at (h + 1/b, k)).
 */
export function anchorPositionToHK(
  fn: BaseFnId,
  params: TransformParams,
  targetX: number,
  targetY: number,
  step = 0.5,
  minH = -8,
  maxH = 8,
  minK = -8,
  maxK = 8,
  snapXToPi = false,
  customSpec?: ParsedCustomFunction | null,
): { h: number; k: number } {
  let rawH = targetX;
  let rawK = targetY;

  if ((fn === 'exp' || fn === 'expE' || fn === 'cos') && !isZero(params.a)) {
    rawK = targetY - params.a;
  } else if ((fn === 'log2' || fn === 'ln') && !isZero(params.a) && !isZero(params.b)) {
    rawH = targetX - 1 / params.b;
  } else if (fn === 'custom' && customSpec) {
    rawK = targetY - getCustomAnchorOffsetY(customSpec, params);
  }

  return {
    h: snapXToPi ? snapToPiQuarter(rawH, minH, maxH) : snapToStep(rawH, step, minH, maxH),
    k: snapToStep(rawK, step, minK, maxK),
  };
}

export function formatCoordPair(x: number, y: number): string {
  return `(${formatNumber(x)}, ${formatNumber(y)})`;
}
