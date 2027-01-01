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
  generateProceduralChallenge,
  getChallengeSignature,
  getCuratedChallengesByLevel,
  isTrigFn,
  loadChallengeProgress,
  parseCustomFunction,
  saveChallengeProgress,
  verifyChallengeMatch,
  type BaseFnId,
  type ChallengeLevel,
  type ChallengeProgress,
  type ChallengeSpec,
  type CustomParseResult,
  type EquationForm,
  type MatchVerificationResult,
  type ParamKey,
  type Point2D,
  type ThemeMode,
  type TransformParams,
  type Viewport,
} from '@/math';

export type LabMode = 'explore' | 'challenge';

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

function pickInitialChallenge(level: ChallengeLevel, progress: ChallengeProgress): ChallengeSpec {
  const curated = getCuratedChallengesByLevel(level);
  const unsolved = curated.find((item) => !progress.solvedIds.includes(item.id));
  return unsolved ?? curated[0];
}

const NO_MATCH: MatchVerificationResult = { matched: false, maxError: Infinity, domainMatches: false };

export interface LabStateController {
  mode: LabMode;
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
  // Challenge mode state
  challengeLevel: ChallengeLevel;
  activeChallenge: ChallengeSpec;
  hintStage: 0 | 1 | 2;
  challengeProgress: ChallengeProgress;
  challengeResult: MatchVerificationResult;
  // Actions
  setMode: (mode: LabMode) => void;
  setFn: (fn: BaseFnId) => void;
  setCustomExpr: (expr: string) => void;
  setParam: (key: ParamKey, value: number) => void;
  setExpandedC: (c: number) => void;
  setParamsPartial: (patch: Partial<TransformParams>) => void;
  setHoveredWitnessIndex: (index: number | null) => void;
  setChallengeLevel: (level: ChallengeLevel) => void;
  nextChallenge: () => void;
  newRandomChallenge: () => void;
  revealNextHint: () => void;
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
  const [initialProgress] = useState<ChallengeProgress>(loadChallengeProgress);

  const initialMode: LabMode = initialUrl.mode ?? 'explore';
  const initialFn: BaseFnId =
    initialMode === 'challenge' && initialUrl.fn === 'custom'
      ? 'quad'
      : (initialUrl.fn ?? 'quad');

  const [mode, setModeState] = useState<LabMode>(initialMode);
  const [fn, setFnState] = useState<BaseFnId>(initialFn);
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
    initialUrl.mode === 'challenge' || !initialAdvancedMode
      ? 'factored'
      : (initialUrl.equationForm ?? 'factored'),
  );
  const [hoveredWitnessIndex, setHoveredWitnessIndex] = useState<number | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [viewport, setViewport] = useState<Viewport>(DEFAULT_VIEWPORT);
  const [viewportRevision, setViewportRevision] = useState<number>(0);

  const [challengeLevel, setChallengeLevelState] = useState<ChallengeLevel>(1);
  const [challengeProgress, setChallengeProgress] = useState<ChallengeProgress>(initialProgress);
  const [activeChallenge, setActiveChallenge] = useState<ChallengeSpec>(() =>
    pickInitialChallenge(1, initialProgress),
  );
  const [hintStage, setHintStage] = useState<0 | 1 | 2>(0);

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
        mode,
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
    mode,
    customExpr,
  ]);

  const parsedCustom = useMemo<CustomParseResult>(
    () => parseCustomFunction(customExpr),
    [customExpr],
  );

  const challengeResult = useMemo<MatchVerificationResult>(() => {
    if (mode !== 'challenge') return NO_MATCH;
    return verifyChallengeMatch(fn, params, activeChallenge.fn, activeChallenge.target);
  }, [mode, fn, params, activeChallenge]);

  // Persist newly solved challenge progress cleanly
  useEffect(() => {
    if (mode !== 'challenge' || !challengeResult.matched) return;
    setChallengeProgress((prev) => {
      if (prev.solvedIds.includes(activeChallenge.id)) return prev;
      const nextStreak = prev.streak + 1;
      const next: ChallengeProgress = {
        solvedIds: [...prev.solvedIds, activeChallenge.id],
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        solvedByLevel: {
          ...prev.solvedByLevel,
          [activeChallenge.level]: prev.solvedByLevel[activeChallenge.level] + 1,
        },
      };
      saveChallengeProgress(next);
      return next;
    });
  }, [mode, challengeResult.matched, activeChallenge.id, activeChallenge.level]);

  const applyChallenge = useCallback((spec: ChallengeSpec) => {
    setActiveChallenge(spec);
    setFnState(spec.fn);
    setParams(DEFAULT_PARAMS);
    setHintStage(0);
    setHoveredWitnessIndex(null);
    setViewport(DEFAULT_VIEWPORT);
    setViewportRevision((r) => r + 1);
    if (spec.level < 3) {
      setAdvancedMode(false);
      setEquationFormState('factored');
    }
  }, []);

  const setMode = useCallback(
    (nextMode: LabMode) => {
      setModeState(nextMode);
      if (nextMode === 'challenge') {
        if (fn === 'custom') {
          setFnState('quad');
        }
        applyChallenge(activeChallenge);
      }
    },
    [fn, activeChallenge, applyChallenge],
  );

  const setChallengeLevel = useCallback(
    (level: ChallengeLevel) => {
      setChallengeLevelState(level);
      const nextSpec = pickInitialChallenge(level, challengeProgress);
      applyChallenge(nextSpec);
    },
    [challengeProgress, applyChallenge],
  );

  const nextChallenge = useCallback(() => {
    const curated = getCuratedChallengesByLevel(challengeLevel);
    const currentIndex = curated.findIndex((item) => item.id === activeChallenge.id);
    if (currentIndex >= 0 && currentIndex < curated.length - 1) {
      applyChallenge(curated[currentIndex + 1]);
      return;
    }
    const nextUnsolved = curated.find(
      (item) => item.id !== activeChallenge.id && !challengeProgress.solvedIds.includes(item.id),
    );
    if (nextUnsolved) {
      applyChallenge(nextUnsolved);
      return;
    }
    const generated = generateProceduralChallenge(challengeLevel, {
      advancedMode,
      excludeSignature: getChallengeSignature(activeChallenge.fn, activeChallenge.target),
    });
    applyChallenge(generated);
  }, [challengeLevel, activeChallenge, challengeProgress.solvedIds, advancedMode, applyChallenge]);

  const newRandomChallenge = useCallback(() => {
    if (!challengeResult.matched) {
      setChallengeProgress((prev) => {
        if (prev.streak === 0) return prev;
        const next: ChallengeProgress = { ...prev, streak: 0 };
        saveChallengeProgress(next);
        return next;
      });
    }
    const generated = generateProceduralChallenge(challengeLevel, {
      advancedMode,
      excludeSignature: getChallengeSignature(activeChallenge.fn, activeChallenge.target),
    });
    applyChallenge(generated);
  }, [challengeResult.matched, challengeLevel, advancedMode, activeChallenge, applyChallenge]);

  const revealNextHint = useCallback(() => {
    setHintStage((prev) => (prev === 0 ? 1 : 2));
  }, []);

  const setFn = useCallback((nextFn: BaseFnId) => {
    setFnState(nextFn);
    setHoveredWitnessIndex(null);
  }, []);

  const setCustomExpr = useCallback((expr: string) => {
    setCustomExprState(expr);
    setHoveredWitnessIndex(null);
  }, []);

  const setParam = useCallback(
    (key: ParamKey, value: number) => {
      if (!Number.isFinite(value)) return;
      if (mode === 'challenge' && challengeLevel === 1 && (key === 'a' || key === 'b')) {
        return;
      }
      const bounds = PARAM_BOUNDS[key];
      const nextValue = cleanZero(clamp(value, bounds.min, bounds.max));
      setParams((prev) => (prev[key] === nextValue ? prev : { ...prev, [key]: nextValue }));
    },
    [mode, challengeLevel],
  );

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

  const setParamsPartial = useCallback(
    (patch: Partial<TransformParams>) => {
      setParams((prev) => {
        const next: TransformParams = { ...prev };
        let changed = false;
        for (const key of ['a', 'b', 'h', 'k'] as const) {
          if (mode === 'challenge' && challengeLevel === 1 && (key === 'a' || key === 'b')) {
            continue;
          }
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
    },
    [mode, challengeLevel],
  );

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
        mode,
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
      mode,
      customExpr,
    ],
  );

  // Keyboard shortcut: press R (outside inputs) to reset parameters and center plane
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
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
    mode,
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
    challengeLevel,
    activeChallenge,
    hintStage,
    challengeProgress,
    challengeResult,
    setMode,
    setFn,
    setCustomExpr,
    setParam,
    setExpandedC,
    setParamsPartial,
    setHoveredWitnessIndex,
    setChallengeLevel,
    nextChallenge,
    newRandomChallenge,
    revealNextHint,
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
