import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildShareUrl,
  parseLabUrlParams,
  serializeLabUrlParams,
  type UrlLabSnapshot,
} from '@/lib/urlState';
import {
  DEFAULT_PARAMS,
  PI_QUARTER,
  clamp,
  cleanZero,
  computeHFromExpandedC,
  isTrigFn,
  parseCustomFunction,
  type BaseFnId,
  type CustomParseResult,
  type DetectedFamilyTransform,
  type EquationForm,
  type ParamKey,
  type Point2D,
  type ThemeMode,
  type TransformParams,
  type Viewport,
} from '@/math';

export const DEFAULT_CUSTOM_EXPR = 'sqrt(9 - x^2)';

export const DEFAULT_VIEWPORT: Viewport = {
  xMin: -10,
  xMax: 10,
  yMin: -10,
  yMax: 10,
};

export const PARAM_BOUNDS: Record<ParamKey, { min: number; max: number; step: number }> = {
  a: { min: -4, max: 4, step: 0.25 },
  b: { min: -4, max: 4, step: 0.25 },
  h: { min: -8, max: 8, step: 0.5 },
  k: { min: -8, max: 8, step: 0.5 },
};

export const PI_H_BOUNDS = {
  min: -2 * Math.PI,
  max: 2 * Math.PI,
  step: PI_QUARTER,
};

const MIN_VIEWPORT_SPAN = 2;
const MAX_VIEWPORT_SPAN = 60;

export function isDefaultViewport(vp: Viewport): boolean {
  return (
    Math.abs(vp.xMin - DEFAULT_VIEWPORT.xMin) < 1e-4 &&
    Math.abs(vp.xMax - DEFAULT_VIEWPORT.xMax) < 1e-4 &&
    Math.abs(vp.yMin - DEFAULT_VIEWPORT.yMin) < 1e-4 &&
    Math.abs(vp.yMax - DEFAULT_VIEWPORT.yMax) < 1e-4
  );
}

export function isDefaultParams(params: TransformParams): boolean {
  return (
    Math.abs(params.a - DEFAULT_PARAMS.a) < 1e-6 &&
    Math.abs(params.b - DEFAULT_PARAMS.b) < 1e-6 &&
    Math.abs(params.h - DEFAULT_PARAMS.h) < 1e-6 &&
    Math.abs(params.k - DEFAULT_PARAMS.k) < 1e-6
  );
}

function readInitialTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function readInitialUrlSnapshot(): Partial<UrlLabSnapshot> {
  if (typeof window === 'undefined') return {};
  return parseLabUrlParams(window.location.search);
}

export interface LabStateController {
  fn: BaseFnId;
  customExpr: string;
  parsedCustom: CustomParseResult;
  params: TransformParams;
  showGhost: boolean;
  colorCoded: boolean;
  piAxisEnabled: boolean;
  isPiMode: boolean;
  showSteps: boolean;
  advancedMode: boolean;
  equationForm: EquationForm;
  hoveredWitnessIndex: number | null;
  theme: ThemeMode;
  viewport: Viewport;
  viewportRevision: number;
  isAtDefaultParams: boolean;
  isAtDefaultViewport: boolean;
  // Actions
  setFn: (fn: BaseFnId) => void;
  setCustomExpr: (expr: string) => void;
  applyDetectedFamily: (match: DetectedFamilyTransform) => void;
  setParam: (key: ParamKey, value: number) => void;
  setExpandedC: (c: number) => void;
  setParamsPartial: (patch: Partial<TransformParams>) => void;
  setHoveredWitnessIndex: (index: number | null) => void;
  resetParams: () => void;
  resetViewport: () => void;
  zoomViewport: (factor: number, focalPoint?: Point2D) => void;
  panViewport: (dxMath: number, dyMath: number) => void;
  toggleGhost: () => void;
  toggleColorCoded: () => void;
  togglePiAxis: () => void;
  toggleSteps: () => void;
  toggleAdvancedMode: () => void;
  setEquationForm: (form: EquationForm) => void;
  toggleEquationForm: () => void;
  toggleTheme: () => void;
  getShareUrl: () => string;
}

export function useLabState(): LabStateController {
  const [initialUrl] = useState<Partial<UrlLabSnapshot>>(readInitialUrlSnapshot);

  const [fn, setFnState] = useState<BaseFnId>(initialUrl.fn ?? 'quad');
  const [customExpr, setCustomExprState] = useState<string>(
    initialUrl.customExpr ?? DEFAULT_CUSTOM_EXPR,
  );
  const [params, setParams] = useState<TransformParams>(initialUrl.params ?? DEFAULT_PARAMS);
  const [showGhost, setShowGhost] = useState<boolean>(initialUrl.showGhost ?? true);
  const [colorCoded, setColorCoded] = useState<boolean>(initialUrl.colorCoded ?? true);
  const [piAxisEnabled, setPiAxisEnabled] = useState<boolean>(initialUrl.piAxisEnabled ?? true);
  const initialAdvancedMode = initialUrl.advancedMode ?? false;
  const [showSteps, setShowSteps] = useState<boolean>(initialUrl.showSteps ?? false);
  const [advancedMode, setAdvancedMode] = useState<boolean>(initialAdvancedMode);
  const [equationForm, setEquationFormState] = useState<EquationForm>(
    !initialAdvancedMode ? 'factored' : (initialUrl.equationForm ?? 'factored'),
  );
  const [hoveredWitnessIndex, setHoveredWitnessIndex] = useState<number | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [viewport, setViewport] = useState<Viewport>(DEFAULT_VIEWPORT);
  const [viewportRevision, setViewportRevision] = useState<number>(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('fx_lab_theme', theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const query = serializeLabUrlParams(
      {
        fn,
        params,
        showGhost,
        colorCoded,
        piAxisEnabled,
        showSteps,
        advancedMode,
        equationForm,
        customExpr,
      },
      { alwaysIncludeCore: false },
    );
    const nextUrl = `${window.location.pathname}${query}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [
    fn,
    params,
    showGhost,
    colorCoded,
    piAxisEnabled,
    showSteps,
    advancedMode,
    equationForm,
    customExpr,
  ]);

  const parsedCustom = useMemo<CustomParseResult>(
    () => parseCustomFunction(customExpr),
    [customExpr],
  );

  const setFn = useCallback((nextFn: BaseFnId) => {
    setFnState(nextFn);
    setHoveredWitnessIndex(null);
  }, []);

  const setCustomExpr = useCallback((expr: string) => {
    setCustomExprState(expr);
    setHoveredWitnessIndex(null);
  }, []);

  const applyDetectedFamily = useCallback((match: DetectedFamilyTransform) => {
    setFnState(match.fn);
    setParams(match.params);
    setAdvancedMode(match.needsAdvancedMode);
    setEquationFormState(match.equationForm);
    setHoveredWitnessIndex(null);
  }, []);

  const setParam = useCallback((key: ParamKey, value: number) => {
    if (!Number.isFinite(value)) return;
    const bounds = PARAM_BOUNDS[key];
    const nextValue = cleanZero(clamp(value, bounds.min, bounds.max));
    setParams((prev) => (prev[key] === nextValue ? prev : { ...prev, [key]: nextValue }));
  }, []);

  const setExpandedC = useCallback(
    (c: number) => {
      if (!Number.isFinite(c)) return;
      setParams((prev) => {
        const nextH = computeHFromExpandedC(prev.b, c);
        if (nextH === null) return prev;
        const bounds = isTrigFn(fn) && piAxisEnabled ? PI_H_BOUNDS : PARAM_BOUNDS.h;
        const clampedH = cleanZero(clamp(nextH, bounds.min, bounds.max));
        return clampedH === prev.h ? prev : { ...prev, h: clampedH };
      });
    },
    [fn, piAxisEnabled],
  );

  const setParamsPartial = useCallback((patch: Partial<TransformParams>) => {
    setParams((prev) => {
      const next: TransformParams = { ...prev };
      let changed = false;
      for (const key of ['a', 'b', 'h', 'k'] as const) {
        const raw = patch[key];
        if (raw !== undefined && Number.isFinite(raw)) {
          const bounds = PARAM_BOUNDS[key];
          const clamped = cleanZero(clamp(raw, bounds.min, bounds.max));
          if (clamped !== prev[key]) {
            next[key] = clamped;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const resetViewport = useCallback(() => {
    setViewport(DEFAULT_VIEWPORT);
    setViewportRevision((r) => r + 1);
  }, []);

  const resetParams = useCallback(() => {
    setParams(DEFAULT_PARAMS);
    setViewport(DEFAULT_VIEWPORT);
    setViewportRevision((r) => r + 1);
  }, []);

  const zoomViewport = useCallback((factor: number, focalPoint?: Point2D) => {
    setViewport((prev) => {
      const spanX = prev.xMax - prev.xMin;
      const spanY = prev.yMax - prev.yMin;
      const nextSpanX = clamp(spanX * factor, MIN_VIEWPORT_SPAN, MAX_VIEWPORT_SPAN);
      const actualFactor = nextSpanX / spanX;
      const nextSpanY = spanY * actualFactor;

      const fx = focalPoint ? focalPoint.x : (prev.xMin + prev.xMax) / 2;
      const fy = focalPoint ? focalPoint.y : (prev.yMin + prev.yMax) / 2;

      const rx = (fx - prev.xMin) / spanX;
      const ry = (fy - prev.yMin) / spanY;

      const xMin = fx - rx * nextSpanX;
      const yMin = fy - ry * nextSpanY;

      return {
        xMin,
        xMax: xMin + nextSpanX,
        yMin,
        yMax: yMin + nextSpanY,
      };
    });
  }, []);

  const panViewport = useCallback((dxMath: number, dyMath: number) => {
    if (!Number.isFinite(dxMath) || !Number.isFinite(dyMath)) return;
    setViewport((prev) => ({
      xMin: prev.xMin + dxMath,
      xMax: prev.xMax + dxMath,
      yMin: prev.yMin + dyMath,
      yMax: prev.yMax + dyMath,
    }));
  }, []);

  const toggleGhost = useCallback(() => {
    setShowGhost((prev) => !prev);
  }, []);

  const toggleColorCoded = useCallback(() => {
    setColorCoded((prev) => !prev);
  }, []);

  const togglePiAxis = useCallback(() => {
    setPiAxisEnabled((prev) => !prev);
  }, []);

  const toggleSteps = useCallback(() => {
    setShowSteps((prev) => !prev);
  }, []);

  const toggleAdvancedMode = useCallback(() => {
    setAdvancedMode((prev) => {
      const next = !prev;
      if (!next) {
        setParams((current) => (current.b === 1 ? current : { ...current, b: 1 }));
        setEquationFormState('factored');
      }
      return next;
    });
  }, []);

  const setEquationForm = useCallback((form: EquationForm) => {
    setEquationFormState(form);
  }, []);

  const toggleEquationForm = useCallback(() => {
    setEquationFormState((prev) => (prev === 'factored' ? 'expanded' : 'factored'));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const getShareUrl = useCallback(
    () =>
      buildShareUrl({
        fn,
        params,
        showGhost,
        colorCoded,
        piAxisEnabled,
        showSteps,
        advancedMode,
        equationForm,
        customExpr,
      }),
    [
      fn,
      params,
      showGhost,
      colorCoded,
      piAxisEnabled,
      showSteps,
      advancedMode,
      equationForm,
      customExpr,
    ],
  );

  // Keyboard shortcut: press R (outside inputs and math-field) to reset parameters and center plane
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'MATH-FIELD' ||
          target.isContentEditable ||
          Boolean(target.closest?.('math-field')))
      ) {
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        resetParams();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetParams]);

  return {
    fn,
    customExpr,
    parsedCustom,
    params,
    showGhost,
    colorCoded,
    piAxisEnabled,
    isPiMode: isTrigFn(fn) && piAxisEnabled,
    showSteps,
    advancedMode,
    equationForm,
    hoveredWitnessIndex,
    theme,
    viewport,
    viewportRevision,
    isAtDefaultParams: isDefaultParams(params),
    isAtDefaultViewport: isDefaultViewport(viewport),
    setFn,
    setCustomExpr,
    applyDetectedFamily,
    setParam,
    setExpandedC,
    setParamsPartial,
    setHoveredWitnessIndex,
    resetParams,
    resetViewport,
    zoomViewport,
    panViewport,
    toggleGhost,
    toggleColorCoded,
    togglePiAxis,
    toggleSteps,
    toggleAdvancedMode,
    setEquationForm,
    toggleEquationForm,
    toggleTheme,
    getShareUrl,
  };
}
