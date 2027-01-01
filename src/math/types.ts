export type BaseFnId =
  | 'quad'
  | 'abs'
  | 'sqrt'
  | 'exp'
  | 'sin'
  | 'inv'
  | 'log2'
  | 'expE'
  | 'ln'
  | 'cube'
  | 'cbrt'
  | 'cos'
  | 'tan'
  | 'inv2'
  | 'poly'
  | 'custom';

export type FunctionCategory = 'algebraic' | 'transcendental' | 'graphical' | 'custom';

export type FeatureTier = 'mvp' | 'v15';

export type ParamKey = 'a' | 'b' | 'h' | 'k';

export type EquationForm = 'factored' | 'expanded';

export type ThemeMode = 'light' | 'dark';

export interface TransformParams {
  a: number;
  b: number;
  h: number;
  k: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface Viewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface Asymptote {
  axis: 'x' | 'y';
  value: number;
  param: 'h' | 'k';
  labelLatex: string;
}

export interface AnchorPoint {
  x: number;
  y: number;
  label: string;
  kind: 'solid' | 'open' | 'center';
  draggable: boolean;
}

export interface WitnessPointRow {
  base: Point2D;
  transformed: Point2D | null;
  baseXLabel: string;
  baseYLabel: string;
  transformedXLabel: string;
  transformedYLabel: string;
}

export interface DomainRangeResult {
  domainLatex: string;
  rangeLatex: string;
  isEmpty: boolean;
  isConstant: boolean;
}

export interface SampledCurve {
  segments: Point2D[][];
  asymptotes: Asymptote[];
  openPoints: Point2D[];
  closedPoints: Point2D[];
  anchor: AnchorPoint | null;
}

export interface ParamColors {
  a: string;
  b: string;
  h: string;
  k: string;
}

export interface BaseFunctionMeta {
  id: BaseFnId;
  labelLatex: string;
  nameEs: string;
  anchorLabel: string;
  tier: FeatureTier;
  plainSymbol: string;
  category: FunctionCategory;
}
