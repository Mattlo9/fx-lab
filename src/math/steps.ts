import { getCustomAnchorPoint } from './customAnalysis';
import type { ParsedCustomFunction } from './customParser';
import { formatEquationLatex } from './formatters';
import { DEFAULT_PARAMS, getAnchorPoint } from './functions';
import { cleanZero, isClose, isZero } from './numbers';
import { sampleFunction } from './sampling';
import type { BaseFnId, Point2D, SampledCurve, TransformParams, Viewport } from './types';

export interface ConstructionStep {
  id: 'horizontal' | 'vertical-scale';
  label: string;
  latex: string;
  params: TransformParams;
  colorVar: string;
  sampled: SampledCurve;
}

export interface AnchorVector {
  from: Point2D;
  to: Point2D;
  dx: number;
  dy: number;
}

export interface ConstructionLayers {
  steps: ConstructionStep[];
  anchorVector: AnchorVector | null;
}

export function buildConstructionLayers(
  fn: BaseFnId,
  params: TransformParams,
  viewport: Viewport,
  sampleCount = 320,
  customSpec?: ParsedCustomFunction | null,
): ConstructionLayers {
  if (fn === 'custom' && !customSpec) {
    return { steps: [], anchorVector: null };
  }

  const baseAnchor =
    fn === 'custom' && customSpec
      ? getCustomAnchorPoint(customSpec, DEFAULT_PARAMS)
      : getAnchorPoint(fn, DEFAULT_PARAMS);
  const finalAnchor =
    fn === 'custom' && customSpec
      ? getCustomAnchorPoint(customSpec, params)
      : getAnchorPoint(fn, params);

  let anchorVector: AnchorVector | null = null;
  if (baseAnchor && finalAnchor) {
    const dx = cleanZero(finalAnchor.x - baseAnchor.x);
    const dy = cleanZero(finalAnchor.y - baseAnchor.y);
    if (Math.hypot(dx, dy) > 1e-4) {
      anchorVector = {
        from: { x: baseAnchor.x, y: baseAnchor.y },
        to: { x: finalAnchor.x, y: finalAnchor.y },
        dx,
        dy,
      };
    }
  }

  if (isZero(params.a) || isZero(params.b)) {
    return { steps: [], anchorVector };
  }

  const steps: ConstructionStep[] = [];
  const hasHorizontal = !isZero(params.h) || !isClose(params.b, 1);
  const hasVerticalScale = !isClose(params.a, 1);
  const hasVerticalShift = !isZero(params.k);

  // Step 1: f(b(x - h)) — horizontal reflection/scaling and shift
  if (hasHorizontal && (hasVerticalScale || hasVerticalShift)) {
    const step1Params: TransformParams = { a: 1, b: params.b, h: params.h, k: 0 };
    steps.push({
      id: 'horizontal',
      label: 'Paso 1',
      latex: formatEquationLatex(fn, step1Params, { includePrefix: false, customSpec }),
      params: step1Params,
      colorVar: 'var(--param-h)',
      sampled: sampleFunction(fn, step1Params, viewport, sampleCount, false, customSpec),
    });
  }

  // Step 2: a · f(b(x - h)) — vertical scaling / reflection before shifting by k
  if (hasVerticalScale && hasVerticalShift) {
    const step2Params: TransformParams = { a: params.a, b: params.b, h: params.h, k: 0 };
    steps.push({
      id: 'vertical-scale',
      label: 'Paso 2',
      latex: formatEquationLatex(fn, step2Params, { includePrefix: false, customSpec }),
      params: step2Params,
      colorVar: 'var(--param-a)',
      sampled: sampleFunction(fn, step2Params, viewport, sampleCount, false, customSpec),
    });
  }

  return { steps, anchorVector };
}
