import {
  DEFAULT_PARAMS,
  evaluateTransformed,
  getFunctionMeta,
  isTrigFn,
  isUndefinedAtZeroB,
} from './functions';
import { cleanZero, formatNumber, formatPiPlain, isClose, isZero } from './numbers';
import { getAsymptotes, getTanPoles } from './sampling';
import type { BaseFnId, TransformParams, Viewport } from './types';

const CHALLENGE_VERIFY_VIEWPORT: Viewport = { xMin: -9, xMax: 9, yMin: -12, yMax: 12 };

export type ChallengeLevel = 1 | 2 | 3;

export interface ChallengeSpec {
  id: string;
  level: ChallengeLevel;
  fn: BaseFnId;
  target: TransformParams;
  hint1: string;
  hint2: string;
  isProcedural?: boolean;
}

export interface ChallengeProgress {
  solvedIds: string[];
  streak: number;
  bestStreak: number;
  solvedByLevel: Record<ChallengeLevel, number>;
}

export interface MatchVerificationResult {
  matched: boolean;
  maxError: number;
  domainMatches: boolean;
}

export const CHALLENGE_STORAGE_KEY = 'fx_lab_challenge_v1';

export const EMPTY_CHALLENGE_PROGRESS: ChallengeProgress = {
  solvedIds: [],
  streak: 0,
  bestStreak: 0,
  solvedByLevel: { 1: 0, 2: 0, 3: 0 },
};

export function getChallengeSignature(fn: BaseFnId, target: TransformParams): string {
  return `${fn}|${cleanZero(target.a)}|${cleanZero(target.b)}|${cleanZero(target.h)}|${cleanZero(target.k)}`;
}

function isIdentityParams(params: TransformParams): boolean {
  return (
    isClose(params.a, DEFAULT_PARAMS.a) &&
    isClose(params.b, DEFAULT_PARAMS.b) &&
    isClose(params.h, DEFAULT_PARAMS.h) &&
    isClose(params.k, DEFAULT_PARAMS.k)
  );
}

export const CURATED_CHALLENGES: readonly ChallengeSpec[] = [
  // Nivel 1 — Traslaciones puras (a = 1, b = 1)
  {
    id: 'l1-quad-1',
    level: 1,
    fn: 'quad',
    target: { a: 1, b: 1, h: 2, k: -3 },
    hint1: 'Localiza el vértice de la parábola objetivo para deducir h y k.',
    hint2: 'El vértice está desplazado 2 unidades a la derecha y 3 hacia abajo.',
  },
  {
    id: 'l1-abs-2',
    level: 1,
    fn: 'abs',
    target: { a: 1, b: 1, h: -3, k: 2 },
    hint1: 'Ubica la punta en forma de V respecto al origen (0, 0).',
    hint2: 'La esquina del valor absoluto se encuentra en (-3, 2).',
  },
  {
    id: 'l1-sqrt-3',
    level: 1,
    fn: 'sqrt',
    target: { a: 1, b: 1, h: 1, k: 2 },
    hint1: 'Observa el punto inicial donde comienza el trazo de la raíz.',
    hint2: 'La curva arranca exactamente en (1, 2).',
  },
  {
    id: 'l1-exp-4',
    level: 1,
    fn: 'exp',
    target: { a: 1, b: 1, h: -1, k: -2 },
    hint1: 'Fíjate primero en la asíntota horizontal para determinar k.',
    hint2: 'La asíntota está en y = -2 y el punto ancla en (-1, -1).',
  },

  // Nivel 2 — Escala y reflexión vertical (a + h, k; b = 1)
  {
    id: 'l2-quad-1',
    level: 2,
    fn: 'quad',
    target: { a: -1, b: 1, h: 2, k: 3 },
    hint1: 'Observa hacia dónde abre la parábola para deducir el signo de a.',
    hint2: 'Abre hacia abajo con a = -1 y su vértice está en (2, 3).',
  },
  {
    id: 'l2-abs-2',
    level: 2,
    fn: 'abs',
    target: { a: 2, b: 1, h: -3, k: -2 },
    hint1: 'Compara la inclinación de los brazos de la V frente a |x|.',
    hint2: 'La pendiente se duplica (a = 2) con vértice en (-3, -2).',
  },
  {
    id: 'l2-sqrt-3',
    level: 2,
    fn: 'sqrt',
    target: { a: -1.5, b: 1, h: -2, k: 4 },
    hint1: 'La curva desciende en vez de subir: a debe ser negativo.',
    hint2: 'Comienza en (-2, 4) y tiene factor vertical a = -1.5.',
  },
  {
    id: 'l2-sin-4',
    level: 2,
    fn: 'sin',
    target: { a: 2, b: 1, h: 0, k: 1 },
    hint1: 'Identifica la línea media horizontal (k) y la amplitud vertical (|a|).',
    hint2: 'Oscila entre -1 y 3: línea media k = 1 y amplitud a = 2.',
  },

  // Nivel 3 — Combinado con las 7 funciones
  {
    id: 'l3-inv-1',
    level: 3,
    fn: 'inv',
    target: { a: -1, b: 1, h: 2, k: 1 },
    hint1: 'Ubica el cruce de las dos asíntotas para hallar (h, k).',
    hint2: 'Las asíntotas se cruzan en (2, 1) y las ramas están reflejadas (a = -1).',
  },
  {
    id: 'l3-log2-2',
    level: 3,
    fn: 'log2',
    target: { a: 2, b: 1, h: -2, k: 1 },
    hint1: 'Observa la asíntota vertical para deducir h antes de ajustar a y k.',
    hint2: 'La asíntota está en x = -2, con a = 2 y k = 1.',
  },
  {
    id: 'l3-exp-3',
    level: 3,
    fn: 'exp',
    target: { a: -2, b: 1, h: 1, k: 3 },
    hint1: 'La curva cae por debajo de su asíntota horizontal: a es negativo.',
    hint2: 'Asíntota en y = 3, reflexión y estiramiento a = -2, con h = 1.',
  },
  {
    id: 'l3-sin-4',
    level: 3,
    fn: 'sin',
    target: { a: -1.5, b: 1, h: cleanZero(Math.PI / 2), k: -1 },
    hint1: 'Combina línea media (k), amplitud y reflexión vertical (a) con el desfase en π.',
    hint2: 'Usa k = -1, a = -1.5 y desplazamiento horizontal h = π/2.',
  },
] as const;

export function getCuratedChallengesByLevel(level: ChallengeLevel): readonly ChallengeSpec[] {
  return CURATED_CHALLENGES.filter((item) => item.level === level);
}

export function buildDynamicHints(
  fn: BaseFnId,
  target: TransformParams,
): { hint1: string; hint2: string } {
  const { a, b, h, k } = target;
  const hLabel = isTrigFn(fn) ? formatPiPlain(h) : formatNumber(h);
  const kLabel = formatNumber(k);
  const aLabel = formatNumber(a);
  const bSuffix = !isClose(b, 1) ? ` y factor horizontal b = ${formatNumber(b)}` : '';

  switch (fn) {
    case 'quad':
    case 'abs':
      return {
        hint1:
          a < 0
            ? 'La curva abre hacia abajo (a < 0). Observa primero la ubicación del vértice.'
            : 'Localiza el vértice para deducir h y k, y luego compara la abertura vertical.',
        hint2: `Vértice en (${hLabel}, ${kLabel}) con a = ${aLabel}${bSuffix}.`,
      };
    case 'cube':
    case 'cbrt':
      return {
        hint1: 'Identifica el punto de inflexión (h, k) y si la rama derecha sube o baja (signo de a).',
        hint2: `Inflexión en (${hLabel}, ${kLabel}) con a = ${aLabel}${bSuffix}.`,
      };
    case 'sqrt':
      return {
        hint1:
          b < 0
            ? 'El dominio apunta hacia la izquierda (b < 0). Identifica primero el punto de inicio.'
            : 'Identifica el punto inicial cerrado y si la curva sube o baja (signo de a).',
        hint2: `Inicia en (${hLabel}, ${kLabel}) con a = ${aLabel}${bSuffix}.`,
      };
    case 'exp':
    case 'expE':
      return {
        hint1: 'Observa primero la asíntota horizontal para deducir k y el lado de crecimiento.',
        hint2: `Asíntota en y = ${kLabel}, a = ${aLabel} y h = ${hLabel}${bSuffix}.`,
      };
    case 'sin':
      return {
        hint1: 'Determina la línea media horizontal (k) y la amplitud desde el pico al centro (|a|).',
        hint2: `Línea media k = ${kLabel}, factor a = ${aLabel} y desfase h = ${hLabel}${bSuffix}.`,
      };
    case 'cos':
      return {
        hint1: 'Ubica la línea media (k), la amplitud (|a|) y el máximo en x = h (si a > 0).',
        hint2: `Línea media k = ${kLabel}, factor a = ${aLabel} y desfase h = ${hLabel}${bSuffix}.`,
      };
    case 'tan':
      return {
        hint1: 'Localiza un punto de inflexión (h, k) entre dos asíntotas verticales consecutivas.',
        hint2: `Inflexión en (${hLabel}, ${kLabel}), factor a = ${aLabel}${bSuffix}.`,
      };
    case 'inv':
    case 'inv2':
      return {
        hint1: 'Ubica las dos asíntotas (vertical y horizontal) para encontrar el centro (h, k).',
        hint2: `Centro en (${hLabel}, ${kLabel}) con a = ${aLabel}${bSuffix}.`,
      };
    case 'log2':
    case 'ln':
      return {
        hint1: 'Observa la asíntota vertical para deducir h y si la rama crece o decrece.',
        hint2: `Asíntota en x = ${hLabel}, con a = ${aLabel} y k = ${kLabel}${bSuffix}.`,
      };
    case 'poly':
      return {
        hint1: 'Ubica el vértice central de referencia (0, 0) transformado para hallar (h, k).',
        hint2: `Referencia en (${hLabel}, ${kLabel}) con a = ${aLabel}${bSuffix}.`,
      };
    case 'custom':
      return {
        hint1: 'Compara el punto ancla y la forma de la curva base para ajustar h, k y a.',
        hint2: `Usa a = ${aLabel}, h = ${hLabel} y k = ${kLabel}${bSuffix}.`,
      };
  }
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

let proceduralCounter = 0;

export interface GenerateChallengeOptions {
  advancedMode?: boolean;
  rng?: () => number;
  excludeSignature?: string;
}

export function generateProceduralChallenge(
  level: ChallengeLevel,
  options: GenerateChallengeOptions = {},
): ChallengeSpec {
  const { advancedMode = false, rng = Math.random, excludeSignature } = options;

  const fnPool: readonly BaseFnId[] =
    level === 1
      ? ['quad', 'cube', 'abs', 'sqrt', 'cbrt', 'exp', 'expE']
      : level === 2
        ? ['quad', 'cube', 'abs', 'sqrt', 'cbrt', 'exp', 'expE', 'sin', 'cos']
        : [
            'quad',
            'cube',
            'abs',
            'sqrt',
            'cbrt',
            'exp',
            'expE',
            'sin',
            'cos',
            'tan',
            'inv',
            'inv2',
            'log2',
            'ln',
          ];

  const aPool: readonly number[] =
    level === 1 ? [1] : [-2.5, -2, -1.5, -1, -0.5, 0.5, 1.5, 2, 2.5];

  const bPool: readonly number[] =
    level === 3 && advancedMode ? [-2, -1, -0.5, 0.5, 2] : [1];

  const hkPool: readonly number[] = [-4, -3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
  const trigHPool: readonly number[] = [
    -Math.PI,
    (-3 * Math.PI) / 4,
    -Math.PI / 2,
    -Math.PI / 4,
    0,
    Math.PI / 4,
    Math.PI / 2,
    (3 * Math.PI) / 4,
    Math.PI,
  ];

  let fn: BaseFnId = fnPool[0];
  let target: TransformParams = { a: 1, b: 1, h: 1, k: 1 };

  for (let attempt = 0; attempt < 25; attempt++) {
    fn = pickRandom(fnPool, rng);
    const a = pickRandom(aPool, rng);
    const b = pickRandom(bPool, rng);
    const h = cleanZero(isTrigFn(fn) ? pickRandom(trigHPool, rng) : pickRandom(hkPool, rng));
    const k = cleanZero(pickRandom(hkPool, rng));

    target = { a, b, h, k };
    const sig = getChallengeSignature(fn, target);
    if (!isIdentityParams(target) && sig !== excludeSignature) {
      break;
    }
  }

  proceduralCounter += 1;
  const hints = buildDynamicHints(fn, target);
  const meta = getFunctionMeta(fn);

  return {
    id: `proc-l${level}-${fn}-${proceduralCounter}`,
    level,
    fn,
    target,
    hint1: `${meta.nameEs}: ${hints.hint1}`,
    hint2: hints.hint2,
    isProcedural: true,
  };
}

function asymptotesCompatible(
  userFn: BaseFnId,
  userParams: TransformParams,
  targetFn: BaseFnId,
  targetParams: TransformParams,
  tolerance = 0.06,
): boolean {
  const userAsym = getAsymptotes(userFn, userParams, CHALLENGE_VERIFY_VIEWPORT);
  const targetAsym = getAsymptotes(targetFn, targetParams, CHALLENGE_VERIFY_VIEWPORT);
  if (userAsym.length !== targetAsym.length) return false;

  for (const ta of targetAsym) {
    const match = userAsym.find(
      (ua) => ua.axis === ta.axis && Math.abs(ua.value - ta.value) <= tolerance,
    );
    if (!match) return false;
  }
  return true;
}

export function verifyChallengeMatch(
  userFn: BaseFnId,
  userParams: TransformParams,
  targetFn: BaseFnId,
  targetParams: TransformParams,
): MatchVerificationResult {
  // Exact parameter shortcut
  if (
    userFn === targetFn &&
    Math.abs(userParams.a - targetParams.a) < 0.02 &&
    Math.abs(userParams.b - targetParams.b) < 0.02 &&
    Math.abs(userParams.h - targetParams.h) < 0.02 &&
    Math.abs(userParams.k - targetParams.k) < 0.02
  ) {
    return { matched: true, maxError: 0, domainMatches: true };
  }

  const asymOk = asymptotesCompatible(userFn, userParams, targetFn, targetParams);

  const sampleCount = 81;
  const xMin = CHALLENGE_VERIFY_VIEWPORT.xMin;
  const xMax = CHALLENGE_VERIFY_VIEWPORT.xMax;
  const step = (xMax - xMin) / (sampleCount - 1);

  const targetTanPoles =
    targetFn === 'tan' && !isZero(targetParams.b)
      ? getTanPoles(targetParams, xMin - 1, xMax + 1)
      : [];
  const userTanPoles =
    userFn === 'tan' && !isZero(userParams.b)
      ? getTanPoles(userParams, xMin - 1, xMax + 1)
      : [];

  let maxError = 0;
  let validSamples = 0;
  let domainMismatches = 0;

  for (let i = 0; i < sampleCount; i++) {
    const x = xMin + i * step;

    // Skip tiny guard band around vertical poles of inv / inv2 / log2 / ln
    if (
      isUndefinedAtZeroB(targetFn) &&
      !isZero(targetParams.b) &&
      Math.abs(x - targetParams.h) < 0.18
    ) {
      continue;
    }

    // Skip tiny guard band around periodic poles of tan
    if (
      (targetTanPoles.length > 0 && targetTanPoles.some((p) => Math.abs(x - p) < 0.18)) ||
      (userTanPoles.length > 0 && userTanPoles.some((p) => Math.abs(x - p) < 0.18))
    ) {
      continue;
    }

    const yUser = evaluateTransformed(userFn, userParams, x);
    const yTarget = evaluateTransformed(targetFn, targetParams, x);

    if (yUser === null && yTarget === null) {
      continue;
    }

    if (yUser === null || yTarget === null) {
      const finiteVal = yUser ?? yTarget;
      if (finiteVal !== null && Math.abs(finiteVal) <= 12) {
        domainMismatches += 1;
      }
      continue;
    }

    if (Math.abs(yTarget) > 12) {
      continue;
    }

    const diff = Math.abs(yUser - yTarget);
    if (diff > maxError) maxError = diff;
    validSamples += 1;
  }

  const domainMatches = domainMismatches <= 1 && asymOk;
  const matched = validSamples >= 12 && domainMatches && maxError <= 0.06;

  return {
    matched,
    maxError: cleanZero(maxError),
    domainMatches,
  };
}

export function loadChallengeProgress(): ChallengeProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...EMPTY_CHALLENGE_PROGRESS, solvedIds: [], solvedByLevel: { 1: 0, 2: 0, 3: 0 } };
  }
  try {
    const raw = window.localStorage.getItem(CHALLENGE_STORAGE_KEY);
    if (!raw) {
      return { ...EMPTY_CHALLENGE_PROGRESS, solvedIds: [], solvedByLevel: { 1: 0, 2: 0, 3: 0 } };
    }
    const parsed = JSON.parse(raw) as Partial<ChallengeProgress>;
    return {
      solvedIds: Array.isArray(parsed.solvedIds)
        ? parsed.solvedIds.filter((id): id is string => typeof id === 'string')
        : [],
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? Math.floor(parsed.streak) : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0
          ? Math.floor(parsed.bestStreak)
          : 0,
      solvedByLevel: {
        1:
          typeof parsed.solvedByLevel?.[1] === 'number' && parsed.solvedByLevel[1] >= 0
            ? Math.floor(parsed.solvedByLevel[1])
            : 0,
        2:
          typeof parsed.solvedByLevel?.[2] === 'number' && parsed.solvedByLevel[2] >= 0
            ? Math.floor(parsed.solvedByLevel[2])
            : 0,
        3:
          typeof parsed.solvedByLevel?.[3] === 'number' && parsed.solvedByLevel[3] >= 0
            ? Math.floor(parsed.solvedByLevel[3])
            : 0,
      },
    };
  } catch {
    return { ...EMPTY_CHALLENGE_PROGRESS, solvedIds: [], solvedByLevel: { 1: 0, 2: 0, 3: 0 } };
  }
}

export function saveChallengeProgress(progress: ChallengeProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota or restricted storage errors
  }
}
