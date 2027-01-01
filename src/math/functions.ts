import { cleanZero, formatNumber, formatPiPlain, isZero } from './numbers';
import type {
  AnchorPoint,
  BaseFnId,
  BaseFunctionMeta,
  FunctionCategory,
  ParamColors,
  Point2D,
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

export const POLY_VERTICES: readonly Point2D[] = [
  { x: -4, y: -1 },
  { x: -2, y: 2 },
  { x: 0, y: 0 },
  { x: 2, y: 1 },
  { x: 4, y: -2 },
] as const;

export const FUNCTION_CATEGORIES: readonly { id: FunctionCategory; label: string }[] = [
  { id: 'algebraic', label: 'Algebraicas' },
  { id: 'transcendental', label: 'Trascendentes' },
  { id: 'graphical', label: 'Poligonal' },
] as const;

export const BASE_FUNCTIONS: readonly BaseFunctionMeta[] = [
  // Algebraicas (7)
  {
    id: 'quad',
    labelLatex: 'x^2',
    nameEs: 'Cuadrática',
    anchorLabel: 'Vértice',
    tier: 'mvp',
    plainSymbol: 'x²',
    category: 'algebraic',
  },
  {
    id: 'cube',
    labelLatex: 'x^3',
    nameEs: 'Cúbica',
    anchorLabel: 'Inflexión',
    tier: 'v15',
    plainSymbol: 'x³',
    category: 'algebraic',
  },
  {
    id: 'abs',
    labelLatex: '|x|',
    nameEs: 'Valor absoluto',
    anchorLabel: 'Vértice',
    tier: 'mvp',
    plainSymbol: '|x|',
    category: 'algebraic',
  },
  {
    id: 'sqrt',
    labelLatex: '\\sqrt{x}',
    nameEs: 'Raíz cuadrada',
    anchorLabel: 'Inicio',
    tier: 'mvp',
    plainSymbol: '√x',
    category: 'algebraic',
  },
  {
    id: 'cbrt',
    labelLatex: '\\sqrt[3]{x}',
    nameEs: 'Raíz cúbica',
    anchorLabel: 'Inflexión',
    tier: 'v15',
    plainSymbol: '∛x',
    category: 'algebraic',
  },
  {
    id: 'inv',
    labelLatex: '\\frac{1}{x}',
    nameEs: 'Racional',
    anchorLabel: 'Centro',
    tier: 'v15',
    plainSymbol: '1/x',
    category: 'algebraic',
  },
  {
    id: 'inv2',
    labelLatex: '\\frac{1}{x^2}',
    nameEs: 'Racional cuadrática',
    anchorLabel: 'Centro',
    tier: 'v15',
    plainSymbol: '1/x²',
    category: 'algebraic',
  },
  // Trascendentes (7)
  {
    id: 'exp',
    labelLatex: '2^x',
    nameEs: 'Exponencial',
    anchorLabel: 'Punto ancla',
    tier: 'mvp',
    plainSymbol: '2ˣ',
    category: 'transcendental',
  },
  {
    id: 'expE',
    labelLatex: 'e^x',
    nameEs: 'Exponencial natural',
    anchorLabel: 'Punto ancla',
    tier: 'v15',
    plainSymbol: 'eˣ',
    category: 'transcendental',
  },
  {
    id: 'log2',
    labelLatex: '\\log_2(x)',
    nameEs: 'Logarítmica',
    anchorLabel: 'Punto ancla',
    tier: 'v15',
    plainSymbol: 'log₂(x)',
    category: 'transcendental',
  },
  {
    id: 'ln',
    labelLatex: '\\ln(x)',
    nameEs: 'Logaritmo natural',
    anchorLabel: 'Punto ancla',
    tier: 'v15',
    plainSymbol: 'ln(x)',
    category: 'transcendental',
  },
  {
    id: 'sin',
    labelLatex: '\\sin(x)',
    nameEs: 'Seno',
    anchorLabel: 'Punto medio',
    tier: 'mvp',
    plainSymbol: 'sin(x)',
    category: 'transcendental',
  },
  {
    id: 'cos',
    labelLatex: '\\cos(x)',
    nameEs: 'Coseno',
    anchorLabel: 'Punto ancla',
    tier: 'v15',
    plainSymbol: 'cos(x)',
    category: 'transcendental',
  },
  {
    id: 'tan',
    labelLatex: '\\tan(x)',
    nameEs: 'Tangente',
    anchorLabel: 'Inflexión',
    tier: 'v15',
    plainSymbol: 'tan(x)',
    category: 'transcendental',
  },
  // Poligonal (1)
  {
    id: 'poly',
    labelLatex: 'f(x)',
    nameEs: 'Poligonal',
    anchorLabel: 'Referencia',
    tier: 'v15',
    plainSymbol: 'f(x)',
    category: 'graphical',
  },
] as const;

export const MVP_FN_IDS: readonly BaseFnId[] = ['quad', 'abs', 'sqrt', 'exp', 'sin'];
export const BUILT_IN_FN_IDS: readonly BaseFnId[] = BASE_FUNCTIONS.map((item) => item.id);
export const ALL_FN_IDS: readonly BaseFnId[] = BUILT_IN_FN_IDS;

const CUSTOM_FUNCTION_META: BaseFunctionMeta = {
  id: 'custom',
  labelLatex: 'f(x)',
  nameEs: 'Personalizada',
  anchorLabel: 'Punto ancla',
  tier: 'v15',
  plainSymbol: 'f(x)',
  category: 'custom',
};

export function isTrigFn(fn: BaseFnId): boolean {
  return fn === 'sin' || fn === 'cos' || fn === 'tan';
}

export function isUndefinedAtZeroB(fn: BaseFnId): boolean {
  return fn === 'inv' || fn === 'inv2' || fn === 'log2' || fn === 'ln';
}

export function hasUnitValueAtZero(fn: BaseFnId): boolean {
  return fn === 'exp' || fn === 'expE' || fn === 'cos';
}

export function getFunctionMeta(fn: BaseFnId): BaseFunctionMeta {
  if (fn === 'custom') return CUSTOM_FUNCTION_META;
  const found = BASE_FUNCTIONS.find((item) => item.id === fn);
  if (!found) {
    throw new Error(`Función base desconocida: ${fn}`);
  }
  return found;
}

function evaluatePoly(u: number): number | null {
  const minX = POLY_VERTICES[0].x;
  const maxX = POLY_VERTICES[POLY_VERTICES.length - 1].x;
  if (u < minX - 1e-9 || u > maxX + 1e-9) return null;

  const clampedU = Math.min(maxX, Math.max(minX, u));
  for (let i = 0; i < POLY_VERTICES.length - 1; i++) {
    const p0 = POLY_VERTICES[i];
    const p1 = POLY_VERTICES[i + 1];
    if (clampedU >= p0.x && clampedU <= p1.x) {
      const t = (clampedU - p0.x) / (p1.x - p0.x);
      return p0.y + t * (p1.y - p0.y);
    }
  }
  return null;
}

export function evaluateBase(fn: BaseFnId, u: number): number | null {
  if (!Number.isFinite(u)) return null;
  let result: number;

  switch (fn) {
    case 'quad':
      result = u * u;
      break;
    case 'cube':
      result = u * u * u;
      break;
    case 'abs':
      result = Math.abs(u);
      break;
    case 'sqrt':
      if (u < -1e-12) return null;
      result = Math.sqrt(Math.max(u, 0));
      break;
    case 'cbrt':
      result = Math.cbrt(u);
      break;
    case 'exp':
      result = Math.pow(2, u);
      break;
    case 'expE':
      result = Math.exp(u);
      break;
    case 'sin':
      result = Math.sin(u);
      break;
    case 'cos':
      result = Math.cos(u);
      break;
    case 'tan':
      if (Math.abs(Math.cos(u)) < 1e-10) return null;
      result = Math.tan(u);
      break;
    case 'inv':
      if (Math.abs(u) < 1e-12) return null;
      result = 1 / u;
      break;
    case 'inv2':
      if (Math.abs(u) < 1e-12) return null;
      result = 1 / (u * u);
      break;
    case 'log2':
      if (u <= 1e-12) return null;
      result = Math.log2(u);
      break;
    case 'ln':
      if (u <= 1e-12) return null;
      result = Math.log(u);
      break;
    case 'poly': {
      const polyVal = evaluatePoly(u);
      return polyVal === null ? null : cleanZero(polyVal);
    }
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

  if (isZero(b) && isUndefinedAtZeroB(fn)) {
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
    case 'cube':
    case 'cbrt':
    case 'tan':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: 'Inflexión',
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
    case 'expE':
    case 'cos':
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
    case 'inv2':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: isZero(a) ? 'Hueco' : 'Centro',
        kind: isZero(a) ? 'open' : 'center',
        draggable: true,
      };
    case 'log2':
    case 'ln':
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
    case 'poly':
      return {
        x: cleanZero(h),
        y: cleanZero(k),
        label: 'Referencia',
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

interface WitnessBasePoint {
  x: number;
  y: number;
  xLabel?: string;
  yLabel?: string;
}

const WITNESS_BASE_POINTS: Record<BaseFnId, readonly WitnessBasePoint[]> = {
  quad: [
    { x: -1, y: 1 },
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ],
  cube: [
    { x: -1, y: -1 },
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
  cbrt: [
    { x: -1, y: -1 },
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ],
  exp: [
    { x: -1, y: 0.5 },
    { x: 0, y: 1 },
    { x: 1, y: 2 },
  ],
  expE: [
    { x: -1, y: Math.exp(-1), yLabel: '1/e' },
    { x: 0, y: 1, yLabel: '1' },
    { x: 1, y: Math.exp(1), yLabel: 'e' },
  ],
  sin: [
    { x: 0, y: 0 },
    { x: Math.PI / 2, y: 1 },
    { x: Math.PI, y: 0 },
  ],
  cos: [
    { x: 0, y: 1 },
    { x: Math.PI / 2, y: 0 },
    { x: Math.PI, y: -1 },
  ],
  tan: [
    { x: -Math.PI / 4, y: -1 },
    { x: 0, y: 0 },
    { x: Math.PI / 4, y: 1 },
  ],
  inv: [
    { x: -1, y: -1 },
    { x: 1, y: 1 },
    { x: 2, y: 0.5 },
  ],
  inv2: [
    { x: -1, y: 1 },
    { x: 1, y: 1 },
    { x: 2, y: 0.25 },
  ],
  log2: [
    { x: 0.5, y: -1 },
    { x: 1, y: 0 },
    { x: 2, y: 1 },
  ],
  ln: [
    { x: Math.exp(-1), y: -1, xLabel: '1/e' },
    { x: 1, y: 0, xLabel: '1' },
    { x: Math.exp(1), y: 1, xLabel: 'e' },
  ],
  poly: POLY_VERTICES,
  custom: [],
};

export function getWitnessPoints(
  fn: BaseFnId,
  params: TransformParams,
  piMode = false,
): WitnessPointRow[] {
  const { a, b, h, k } = params;
  const basePoints = WITNESS_BASE_POINTS[fn];
  const trig = isTrigFn(fn);

  return basePoints.map((base) => {
    const basePoint: Point2D = { x: base.x, y: base.y };
    const baseXLabel = base.xLabel ?? (trig ? formatPiPlain(base.x) : formatNumber(base.x));
    const baseYLabel = base.yLabel ?? formatNumber(base.y);

    if (isZero(b)) {
      if (isUndefinedAtZeroB(fn) || !isZero(base.x)) {
        return {
          base: basePoint,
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
        base: basePoint,
        transformed: { x: tx, y: ty },
        baseXLabel,
        baseYLabel,
        transformedXLabel: piMode && trig ? formatPiPlain(tx) : formatNumber(tx),
        transformedYLabel: formatNumber(ty),
      };
    }

    const tx = cleanZero(base.x / b + h);
    const ty = cleanZero(a * base.y + k);
    return {
      base: basePoint,
      transformed: { x: tx, y: ty },
      baseXLabel,
      baseYLabel,
      transformedXLabel: piMode && trig ? formatPiPlain(tx) : formatNumber(tx),
      transformedYLabel: formatNumber(ty),
    };
  });
}
