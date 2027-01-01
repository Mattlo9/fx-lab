import { describe, expect, it } from 'vitest';
import {
  anchorPositionToHK,
  computeGridSteps,
  computePiGridSteps,
  createPlotTransform,
  formatCoordPair,
  generateTicks,
  segmentsToSvgPath,
} from '@/components/graph/graphMath';
import { DEFAULT_PARAMS, type Viewport } from '@/math';

const DEFAULT_VP: Viewport = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

describe('graphMath', () => {
  it('maintains 1:1 isotropic scaling in wide and tall containers', () => {
    const wide = createPlotTransform(DEFAULT_VP, 900, 600);
    expect(wide.pixelsPerUnit).toBeCloseTo(30, 6);
    expect(wide.visibleViewport.xMax - wide.visibleViewport.xMin).toBeCloseTo(30, 6);
    expect(wide.visibleViewport.yMax - wide.visibleViewport.yMin).toBeCloseTo(20, 6);
    expect(wide.pxToMathX(wide.mathToPxX(3.25))).toBeCloseTo(3.25, 6);
    expect(wide.pxToMathY(wide.mathToPxY(-4.75))).toBeCloseTo(-4.75, 6);

    const tall = createPlotTransform(DEFAULT_VP, 400, 700);
    expect(tall.pixelsPerUnit).toBeCloseTo(20, 6);
    expect(tall.visibleViewport.xMax - tall.visibleViewport.xMin).toBeCloseTo(20, 6);
    expect(tall.visibleViewport.yMax - tall.visibleViewport.yMin).toBeCloseTo(35, 6);
    expect(tall.pxToMathX(tall.mathToPxX(-2.5))).toBeCloseTo(-2.5, 6);
    expect(tall.pxToMathY(tall.mathToPxY(7.5))).toBeCloseTo(7.5, 6);
  });

  it('chooses clean major and minor grid steps across zoom densities', () => {
    expect(computeGridSteps(30)).toEqual({ minorStep: 1, majorStep: 5 });
    expect(computeGridSteps(64)).toEqual({ minorStep: 0.5, majorStep: 1 });
    expect(computeGridSteps(140)).toEqual({ minorStep: 0.25, majorStep: 0.5 });
    expect(computeGridSteps(12)).toEqual({ minorStep: 2, majorStep: 10 });
  });

  it('generates clean ticks without negative zero', () => {
    const ticks = generateTicks(-4, 4, 2);
    expect(ticks).toEqual([-4, -2, 0, 2, 4]);
    expect(ticks.some((t) => Object.is(t, -0))).toBe(false);
    expect(generateTicks(10, 5, 1)).toEqual([]);
  });

  it('serializes point segments to compact SVG path commands', () => {
    const tf = createPlotTransform(DEFAULT_VP, 200, 200);
    const d = segmentsToSvgPath(
      [
        [
          { x: -10, y: 10 },
          { x: 0, y: 0 },
          { x: 10, y: -10 },
        ],
        [
          { x: 0, y: 5 },
          { x: 5, y: 5 },
        ],
        [{ x: 1, y: 1 }], // ignored single point
      ],
      tf,
    );
    expect(d).toBe('M0.00 0.00 L100.00 100.00 L200.00 200.00 M100.00 50.00 L150.00 50.00');
  });

  it('maps dragged anchor positions back to clamped (h, k) for all function types', () => {
    expect(anchorPositionToHK('quad', DEFAULT_PARAMS, 2.3, -1.6)).toEqual({ h: 2.5, k: -1.5 });
    expect(anchorPositionToHK('quad', DEFAULT_PARAMS, 2.34, -1.66, 0.1)).toEqual({
      h: 2.3,
      k: -1.7,
    });
    expect(anchorPositionToHK('quad', DEFAULT_PARAMS, 12, -15)).toEqual({ h: 8, k: -8 });

    // exp anchor sits at (h, a + k) when a != 0
    expect(anchorPositionToHK('exp', { a: 2, b: 1, h: 0, k: 0 }, 1.1, 4.9)).toEqual({
      h: 1,
      k: 3,
    });
    // exp anchor sits at (h, k) when a == 0
    expect(anchorPositionToHK('exp', { a: 0, b: 1, h: 0, k: 0 }, 1.1, 4.9)).toEqual({
      h: 1,
      k: 5,
    });

    // log2 and ln anchor sit at (h + 1/b, k) when a != 0 and b != 0
    expect(anchorPositionToHK('log2', { a: 1, b: 2, h: 0, k: 0 }, 2.5, -2)).toEqual({
      h: 2,
      k: -2,
    });
    expect(anchorPositionToHK('ln', { a: 1, b: 2, h: 0, k: 0 }, 2.5, -2)).toEqual({
      h: 2,
      k: -2,
    });

    // expE and cos anchor sit at (h, a + k) when a != 0
    expect(anchorPositionToHK('expE', { a: 2, b: 1, h: 0, k: 0 }, 1.1, 4.9)).toEqual({
      h: 1,
      k: 3,
    });
    expect(anchorPositionToHK('cos', { a: 2, b: 1, h: 0, k: 0 }, 0.1, 3.1)).toEqual({
      h: 0,
      k: 1,
    });
  });

  it('formats coordinate pairs cleanly', () => {
    expect(formatCoordPair(-0, 2.5)).toBe('(0, 2.5)');
    expect(formatCoordPair(-3.25, 4)).toBe('(-3.25, 4)');
  });

  it('computes pi-multiple grid steps and snaps dragged x to pi/4 when enabled', () => {
    expect(computePiGridSteps(30).majorStep).toBeCloseTo(Math.PI, 6);
    expect(computePiGridSteps(40).majorStep).toBeCloseTo(Math.PI / 2, 6);
    expect(computePiGridSteps(70).majorStep).toBeCloseTo(Math.PI / 4, 6);
    expect(computePiGridSteps(12).majorStep).toBeCloseTo(2 * Math.PI, 6);

    const snapped = anchorPositionToHK(
      'sin',
      DEFAULT_PARAMS,
      1.6,
      1.2,
      0.5,
      -2 * Math.PI,
      2 * Math.PI,
      -8,
      8,
      true,
    );
    expect(snapped.h).toBeCloseTo(Math.PI / 2, 6);
    expect(snapped.k).toBe(1);
  });
});
