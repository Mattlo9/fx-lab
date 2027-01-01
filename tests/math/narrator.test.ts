import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  buildConstructionLayers,
  describeTransformations,
  type Viewport,
} from '@/math';

const DEFAULT_VP: Viewport = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

describe('describeTransformations', () => {
  it('describes identity cleanly', () => {
    expect(describeTransformations('quad', DEFAULT_PARAMS)).toBe(
      'Función base sin transformaciones activas.',
    );
  });

  it('describes combined classic vertical reflection and translations', () => {
    const desc = describeTransformations('quad', { a: -1, b: 1, h: 2, k: 1 });
    expect(desc).toBe(
      'Reflejada respecto al eje X, desplazada 2 unidades a la derecha y 1 unidad hacia arriba.',
    );
  });

  it('describes b scaling, reflection, and sine period in pi', () => {
    const compressed = describeTransformations('sin', { a: 1, b: 2, h: Math.PI / 2, k: 0 }, { piMode: true });
    expect(compressed).toContain('Comprimida horizontalmente por factor 2 (periodo π)');
    expect(compressed).toContain('desplazada π/2 a la derecha');

    const stretched = describeTransformations('sin', { a: 1, b: -0.5, h: 0, k: 0 });
    expect(stretched).toContain('Reflejada respecto al eje Y');
    expect(stretched).toContain('estirada horizontalmente por factor 2 (periodo 4π)');
  });

  it('describes a = 0 with explicit domain restrictions and holes', () => {
    expect(describeTransformations('sqrt', { a: 0, b: 1, h: 2, k: 3 })).toBe(
      'Función constante en y = 3 para x ≥ 2.',
    );
    expect(describeTransformations('sqrt', { a: 0, b: -1, h: 2, k: 3 })).toBe(
      'Función constante en y = 3 para x ≤ 2.',
    );
    expect(describeTransformations('log2', { a: 0, b: 1, h: -1, k: 4 })).toBe(
      'Función constante en y = 4 para x > -1.',
    );
    expect(describeTransformations('log2', { a: 0, b: -1, h: -1, k: 4 })).toBe(
      'Función constante en y = 4 para x < -1.',
    );
    expect(describeTransformations('inv', { a: 0, b: 1, h: 3, k: -2 })).toBe(
      'Función constante en y = -2 con hueco en x = 3.',
    );
  });

  it('describes b = 0 cases consistently', () => {
    expect(describeTransformations('inv', { a: 1, b: 0, h: 0, k: 0 })).toBe(
      'Función no definida para b = 0.',
    );
    expect(describeTransformations('inv2', { a: 1, b: 0, h: 0, k: 0 })).toBe(
      'Función no definida para b = 0.',
    );
    expect(describeTransformations('log2', { a: 1, b: 0, h: 0, k: 0 })).toBe(
      'Función no definida para b = 0.',
    );
    expect(describeTransformations('ln', { a: 1, b: 0, h: 0, k: 0 })).toBe(
      'Función no definida para b = 0.',
    );
    expect(describeTransformations('exp', { a: 2, b: 0, h: 1, k: 3 })).toBe(
      'Función constante en y = 5 al anular b.',
    );
    expect(describeTransformations('expE', { a: 2, b: 0, h: 1, k: 3 })).toBe(
      'Función constante en y = 5 al anular b.',
    );
    expect(describeTransformations('cos', { a: 2, b: 0, h: 1, k: 3 })).toBe(
      'Función constante en y = 5 al anular b.',
    );
  });

  it('describes tan period pi/|b| and cos pi shift accurately', () => {
    expect(describeTransformations('tan', { a: 1, b: 2, h: Math.PI / 4, k: 0 }, { piMode: true })).toContain(
      'periodo π/2',
    );
    expect(describeTransformations('tan', { a: 1, b: 0.5, h: 0, k: 0 })).toContain(
      'periodo 2π',
    );
    expect(describeTransformations('cos', { a: 1, b: 1, h: -Math.PI / 2, k: 0 }, { piMode: true })).toBe(
      'Desplazada π/2 a la izquierda.',
    );
  });
});

describe('buildConstructionLayers', () => {
  it('returns empty steps and null vector for identity', () => {
    const layers = buildConstructionLayers('quad', DEFAULT_PARAMS, DEFAULT_VP);
    expect(layers.steps).toEqual([]);
    expect(layers.anchorVector).toBeNull();
  });

  it('returns only anchorVector when shifting solely along h or k', () => {
    const layers = buildConstructionLayers('quad', { a: 1, b: 1, h: 2, k: 0 }, DEFAULT_VP);
    expect(layers.steps).toEqual([]);
    expect(layers.anchorVector).toEqual({
      from: { x: 0, y: 0 },
      to: { x: 2, y: 0 },
      dx: 2,
      dy: 0,
    });
  });

  it('returns both intermediate steps and anchor vector for full transformation', () => {
    const layers = buildConstructionLayers('quad', { a: -2, b: 1, h: 2, k: 3 }, DEFAULT_VP);
    expect(layers.steps.map((s) => s.id)).toEqual(['horizontal', 'vertical-scale']);
    expect(layers.steps[0].params).toEqual({ a: 1, b: 1, h: 2, k: 0 });
    expect(layers.steps[1].params).toEqual({ a: -2, b: 1, h: 2, k: 0 });
    expect(layers.anchorVector).toEqual({
      from: { x: 0, y: 0 },
      to: { x: 2, y: 3 },
      dx: 2,
      dy: 3,
    });
  });

  it('omits intermediate curves when a = 0 or b = 0', () => {
    const zeroA = buildConstructionLayers('sqrt', { a: 0, b: 1, h: 2, k: 3 }, DEFAULT_VP);
    expect(zeroA.steps).toEqual([]);
    expect(zeroA.anchorVector).toEqual({
      from: { x: 0, y: 0 },
      to: { x: 2, y: 3 },
      dx: 2,
      dy: 3,
    });
  });
});
