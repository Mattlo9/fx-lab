import {
  ALL_FN_IDS,
  clamp,
  cleanZero,
  formatNumber,
  isClose,
  parseNumericOrPi,
  type BaseFnId,
  type EquationForm,
  type TransformParams,
} from '@/math';

export interface UrlLabSnapshot {
  fn: BaseFnId;
  params: TransformParams;
  showGhost: boolean;
  colorCoded: boolean;
  piAxisEnabled: boolean;
  showSteps: boolean;
  advancedMode: boolean;
  equationForm?: EquationForm;
  mode?: 'explore' | 'challenge';
  customExpr?: string;
}

const MAX_URL_EXPR_LENGTH = 200;
const VALID_FN_SET = new Set<string>([...ALL_FN_IDS, 'custom']);

function sanitizeUrlExpr(raw: string | null): string | undefined {
  if (raw === null) return undefined;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, MAX_URL_EXPR_LENGTH);
}

function parseBoolFlag(raw: string | null): boolean | undefined {
  if (raw === null) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === '1' || normalized === 'true') return true;
  if (normalized === '0' || normalized === 'false') return false;
  return undefined;
}

function parseClampedParam(raw: string | null, min: number, max: number): number | undefined {
  if (raw === null) return undefined;
  const parsed = parseNumericOrPi(raw);
  if (parsed === null || !Number.isFinite(parsed)) return undefined;
  return cleanZero(clamp(parsed, min, max));
}

export function parseLabUrlParams(search: string): Partial<UrlLabSnapshot> {
  const result: Partial<UrlLabSnapshot> = {};
  let urlParams: URLSearchParams;
  try {
    urlParams = new URLSearchParams(search);
  } catch {
    return result;
  }

  const fnRaw = urlParams.get('fn');
  if (fnRaw && VALID_FN_SET.has(fnRaw)) {
    result.fn = fnRaw as BaseFnId;
  }

  const a = parseClampedParam(urlParams.get('a'), -4, 4);
  const b = parseClampedParam(urlParams.get('b'), -4, 4);
  const h = parseClampedParam(urlParams.get('h'), -8, 8);
  const k = parseClampedParam(urlParams.get('k'), -8, 8);

  if (a !== undefined || b !== undefined || h !== undefined || k !== undefined) {
    result.params = {
      a: a ?? 1,
      b: b ?? 1,
      h: h ?? 0,
      k: k ?? 0,
    };
  }

  const ghost = parseBoolFlag(urlParams.get('ghost'));
  if (ghost !== undefined) result.showGhost = ghost;

  const colors = parseBoolFlag(urlParams.get('colors'));
  if (colors !== undefined) result.colorCoded = colors;

  const pi = parseBoolFlag(urlParams.get('pi'));
  if (pi !== undefined) result.piAxisEnabled = pi;

  const steps = parseBoolFlag(urlParams.get('steps'));
  if (steps !== undefined) result.showSteps = steps;

  const adv = parseBoolFlag(urlParams.get('adv'));
  if (adv !== undefined) {
    result.advancedMode = adv;
  }

  const modeRaw = urlParams.get('mode')?.trim().toLowerCase();
  if (modeRaw === 'explore' || modeRaw === 'challenge') {
    result.mode = modeRaw;
  }

  const expr = sanitizeUrlExpr(urlParams.get('expr'));
  if (expr !== undefined) {
    result.customExpr = expr;
  }

  const formRaw = urlParams.get('form')?.trim().toLowerCase();
  if (formRaw === 'factored' || formRaw === 'expanded') {
    result.equationForm = formRaw;
  }

  // Infer advancedMode automatically if URL specifies a non-identity b parameter
  // or form=expanded without an explicit adv flag
  if (b !== undefined && !isClose(b, 1)) {
    result.advancedMode = true;
  } else if (result.equationForm === 'expanded' && adv === undefined) {
    result.advancedMode = true;
  }

  return result;
}

export function serializeLabUrlParams(
  snapshot: UrlLabSnapshot,
  options: { alwaysIncludeCore?: boolean } = {},
): string {
  const { alwaysIncludeCore = false } = options;
  const {
    fn,
    params,
    showGhost,
    colorCoded,
    piAxisEnabled,
    showSteps,
    advancedMode,
    equationForm = 'factored',
    mode = 'explore',
    customExpr,
  } = snapshot;

  const isAllDefault =
    fn === 'quad' &&
    isClose(params.a, 1) &&
    isClose(params.b, 1) &&
    isClose(params.h, 0) &&
    isClose(params.k, 0) &&
    showGhost &&
    colorCoded &&
    piAxisEnabled &&
    !showSteps &&
    !advancedMode &&
    equationForm === 'factored' &&
    mode === 'explore';

  if (!alwaysIncludeCore && isAllDefault) {
    return '';
  }

  const q = new URLSearchParams();
  q.set('fn', fn);
  if (fn === 'custom' && customExpr) {
    const safeExpr = sanitizeUrlExpr(customExpr);
    if (safeExpr) {
      q.set('expr', safeExpr);
    }
  }
  q.set('a', formatNumber(params.a, 4));
  if (advancedMode || !isClose(params.b, 1)) {
    q.set('b', formatNumber(params.b, 4));
  }
  q.set('h', formatNumber(params.h, 4));
  q.set('k', formatNumber(params.k, 4));

  if (advancedMode || !isClose(params.b, 1)) {
    q.set('adv', '1');
  }
  if (showSteps) {
    q.set('steps', '1');
  }
  if (!piAxisEnabled) {
    q.set('pi', '0');
  }
  if (!showGhost) {
    q.set('ghost', '0');
  }
  if (!colorCoded) {
    q.set('colors', '0');
  }
  if (equationForm === 'expanded') {
    q.set('form', 'expanded');
  }
  if (mode === 'challenge') {
    q.set('mode', 'challenge');
  }

  return `?${q.toString()}`;
}

export function buildShareUrl(snapshot: UrlLabSnapshot): string {
  const query = serializeLabUrlParams(snapshot, { alwaysIncludeCore: true });
  if (typeof window === 'undefined') return query;
  return `${window.location.origin}${window.location.pathname}${query}`;
}
