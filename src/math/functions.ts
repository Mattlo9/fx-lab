import { cleanZero, formatNumber, formatPiPlain, isZero } from './numbers';
import type {
  AnchorPoint,
  BaseFnId,
  BaseFunctionMeta,
  ParamColors,
  TransformParams,
  WitnessPointRow,
} from './types';

export const DEFAULT_PARAMS: TransformParams = {
  a: 1,
  b: 1,
  h: 0,
  k: 0,
};

export const PARAM_COLORS_LIGHT: ParamColors = {
  a: '#E11D48',
  b: '#7C3AED',
  h: '#2563EB',
  k: '#16A34A',
};

export const PARAM_COLORS_DARK: ParamColors = {
  a: '#FB7185',
  b: '#A78BFA',
  h: '#60A5FA',
  k: '#4ADE80',
};

export const BASE_FUNCTIONS: readonly BaseFunctionMeta[] = [
  {
    id: 'quad',
    labelLatex: 'x^2',
    nameEs: 'Cuadrática',
    anchorLabel: 'Vértice',
    tier: 'mvp',
    plainSymbol: 'x²',
  },
  {
    id: 'abs',
    labelLatex: '|x|',
    nameEs: 'Valor absoluto',
    anchorLabel: 'Vértice',
    tier: 'mvp',
    plainSymbol: '|x|',
  },
  {
    id: 'sqrt',
    labelLatex: '\\sqrt{x}',
    nameEs: 'Raíz cuadrada',
    anchorLabel: 'Inicio',
    tier: 'mvp',
    plainSymbol: '√x',
  },
  {
    id: 'exp',
    labelLatex: '2^x',
    nameEs: 'Exponencial',
    anchorLabel: 'Punto ancla',
    tier: 'mvp',
    plainSymbol: '2ˣ',
  },
  {
    id: 'sin',
    labelLatex: '\\sin(x)',
    nameEs: 'Seno',
    anchorLabel: 'Punto medio',
    tier: 'mvp',
    plainSymbol: 'sin(x)',
  },
  {
    id: 'inv',
    labelLatex: '\\frac{1}{x}',
    nameEs: 'Racional',
    anchorLabel: 'Centro',
    tier: 'v15',
    plainSymbol: '1/x',
  },
  {
    id: 'log2',
    labelLatex: '\\log_2(x)',
    nameEs: 'Logarítmica',
    anchorLabel: 'Punto ancla',
    tier: 'v15',
    plainSymbol: 'log₂(x)',
  },
] as const;

export const MVP_FN_IDS: readonly BaseFnId[] = ['quad', 'abs', 'sqrt', 'exp', 'sin'];
export const BUILT_IN_FN_IDS: readonly BaseFnId[] = ['quad', 'abs', 'sqrt', 'exp', 'sin', 'inv', 'log2'];
export const ALL_FN_IDS: readonly BaseFnId[] = BUILT_IN_FN_IDS;

const CUSTOM_FUNCTION_META: BaseFunctionMeta = {
  id: 'custom',
  labelLatex: 'f(x)',
  nameEs: 'Personalizada',
  anchorLabel: 'Punto ancla',
  tier: 'v15',
  plainSymbol: 'f(x)',
};

export function getFunctionMeta(fn: BaseFnId): BaseFunctionMeta {
  if (fn === 'custom') return CUSTOM_FUNCTION_META;
  const found = BASE_FUNCTIONS.find((item) => item.id === fn);
  if (!found) {
    throw new Error(`Función base desconocida: ${fn}`);
  }
  return found;
}

export function evaluateBase(fn: BaseFnId, u: number): number | null {
  if (!Number.isFinite(u)) return null;
  let result: number;

  switch (fn) {
    case 'quad':
      result = u * u;
      break;
    case 'abs':
      result = Math.abs(u);
      break;
    case 'sqrt':
      if (u < -1e-12) return null;
      result = Math.sqrt(Math.max(u, 0));
      break;
    case 'exp':
      result = Math.pow(2, u);
      break;
    case 'sin':
      result = Math.sin(u);
      break;
    case 'inv':
      if (Math.abs(u) < 1e-12) return null;
      result = 1 / u;
      break;
    case 'log2':
      if (u <= 1e-12) return null;
      result = Math.log2(u);
      break;
    case 'custom':
      return null;
  }

  return Number.isFinite(result) ? cleanZero(result) : null;
}

export function evaluateTransformed(
  fn: BaseFnId,
  params: TransformParams,
  x: number,
): number | null {
  if (!Number.isFinite(x)) return null;
  const u = params.b * (x - params.h);
  const baseVal = evaluateBase(fn, u);

  if (baseVal === null) return null;
  if (isZero(params.a)) {
    return cleanZero(params.k);
  }

  const y = params.a * baseVal + params.k;
  return Number.isFinite(y) ? cleanZero(y) : null;
}

export function getAnchorPoint(fn: BaseFnId, params: TransformParams): AnchorPoint | null {
  const { a, b, h, k } = params;

  if (isZero(b) && (fn === 'inv' || fn === 'log2')) {
    return null;
  }

  switch (fn) {
    case 'quad':
    case 'abs':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: 'Vértice',
        kind: 'solid',
        draggable: true,
      };
    case 'sqrt':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: 'Inicio',
        kind: 'solid',
        draggable: true,
      };
    case 'exp':
      if (isZero(a)) {
        return {
          x: cleanZero(h),
          y: cleanZero(k),
          label: 'Referencia',
          kind: 'solid',
          draggable: true,
        };
      }
      return {
        x: cleanZero(h),
        y: cleanZero(a + k),
        label: isZero(b) ? 'Referencia' : 'Punto ancla',
        kind: 'solid',
        draggable: true,
      };
    case 'sin':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: 'Punto medio',
        kind: 'solid',
        draggable: true,
      };
    case 'inv':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: isZero(a) ? 'Hueco' : 'Centro',
        kind: isZero(a) ? 'open' : 'center',
        draggable: true,
      };
    case 'log2':
      if (isZero(a)) {
        return {
          x: cleanZero(h),
          y: cleanZero(k),
          label: 'Extremo abierto',
          kind: 'open',
          draggable: true,
        };
      }
      return {
        x: cleanZero(h + 1 / b),
        y: cleanZero(k),
        label: 'Punto ancla',
        kind: 'solid',
        draggable: true,
      };
    case 'custom':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: 'Centro',
        kind: 'center',
        draggable: true,
      };
  }
}

const WITNESS_BASE_POINTS: Record<BaseFnId, readonly { x: number; y: number }[]> = {
  quad: [
    { x: -1, y: 1 },
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ],
  abs: [
    { x: -1, y: 1 },
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ],
  sqrt: [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
    { x: 4, y: 2 },
  ],
  exp: [
    { x: -1, y: 0.5 },
    { x: 0, y: 1 },
    { x: 1, y: 2 },
  ],
  sin: [
    { x: 0, y: 0 },
    { x: Math.PI / 2, y: 1 },
    { x: Math.PI, y: 0 },
  ],
  inv: [
    { x: -1, y: -1 },
    { x: 1, y: 1 },
    { x: 2, y: 0.5 },
  ],
  log2: [
    { x: 0.5, y: -1 },
    { x: 1, y: 0 },
    { x: 2, y: 1 },
  ],
  custom: [],
};

export function getWitnessPoints(
  fn: BaseFnId,
  params: TransformParams,
  piMode = false,
): WitnessPointRow[] {
  const { a, b, h, k } = params;
  const basePoints = WITNESS_BASE_POINTS[fn];

  return basePoints.map((base) => {
    const baseXLabel = fn === 'sin' ? formatPiPlain(base.x) : formatNumber(base.x);
    const baseYLabel = formatNumber(base.y);

    if (isZero(b)) {
      if (fn === 'inv' || fn === 'log2' || !isZero(base.x)) {
        return {
          base,
          transformed: null,
          baseXLabel,
          baseYLabel,
          transformedXLabel: '—',
          transformedYLabel: '—',
        };
      }
      const ty = cleanZero(a * base.y + k);
      const tx = cleanZero(h);
      return {
        base,
        transformed: { x: tx, y: ty },
        baseXLabel,
        baseYLabel,
        transformedXLabel: piMode && fn === 'sin' ? formatPiPlain(tx) : formatNumber(tx),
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
      transformedXLabel: piMode && fn === 'sin' ? formatPiPlain(tx) : formatNumber(tx),
      transformedYLabel: formatNumber(ty),
    };
  });
}
