export const EPSILON = 1e-9;
export const PI_QUARTER = Math.PI / 4;

export function isZero(n: number): boolean {
  return Math.abs(n) < EPSILON;
}

export function isClose(a: number, b: number, tolerance = EPSILON): boolean {
  return Math.abs(a - b) < tolerance;
}

export function cleanZero(n: number): number {
  if (!Number.isFinite(n)) return n;
  const rounded = Math.round(n * 1e6) / 1e6;
  return Object.is(rounded, -0) || Math.abs(rounded) < EPSILON ? 0 : rounded;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function snapToStep(value: number, step: number, min: number, max: number): number {
  const snapped = Math.round(value / step) * step;
  return cleanZero(clamp(snapped, min, max));
}

export function formatNumber(n: number, maxDecimals = 2): string {
  const cleaned = cleanZero(n);
  if (Math.abs(cleaned - Math.round(cleaned)) < 1e-6) {
    return String(Math.round(cleaned));
  }
  const fixed = cleaned.toFixed(maxDecimals);
  return fixed.replace(/\.?0+$/, '');
}

export function formatFixed(n: number, decimals = 1): string {
  const cleaned = cleanZero(n);
  const formatted = cleaned.toFixed(decimals);
  return formatted === `-0.${'0'.repeat(decimals)}` ? `0.${'0'.repeat(decimals)}` : formatted;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function getPiQuarterIndex(value: number, tolerance = 1e-3): number | null {
  if (!Number.isFinite(value)) return null;
  const rawIndex = value / PI_QUARTER;
  const nearest = Math.round(rawIndex);
  if (Math.abs(value - nearest * PI_QUARTER) <= tolerance) {
    return nearest;
  }
  return null;
}

export function snapToPiQuarter(value: number, min: number, max: number): number {
  const minIndex = Math.ceil(min / PI_QUARTER - EPSILON);
  const maxIndex = Math.floor(max / PI_QUARTER + EPSILON);
  const nearest = Math.round(value / PI_QUARTER);
  const clampedIndex = Math.min(maxIndex, Math.max(minIndex, nearest));
  return cleanZero(clampedIndex * PI_QUARTER);
}

export function formatPiLatex(value: number, tolerance = 1e-3): string {
  const cleaned = cleanZero(value);
  if (isZero(cleaned)) return '0';

  const index = getPiQuarterIndex(cleaned, tolerance);
  if (index === null) {
    return formatNumber(cleaned);
  }
  if (index === 0) return '0';

  const sign = index < 0 ? '-' : '';
  const absIndex = Math.abs(index);
  const divisor = gcd(absIndex, 4);
  const num = absIndex / divisor;
  const den = 4 / divisor;

  if (den === 1) {
    return num === 1 ? `${sign}\\pi` : `${sign}${num}\\pi`;
  }
  const numPart = num === 1 ? '\\pi' : `${num}\\pi`;
  return `${sign}\\frac{${numPart}}{${den}}`;
}

export function formatPiPlain(value: number, tolerance = 1e-3): string {
  const cleaned = cleanZero(value);
  if (isZero(cleaned)) return '0';

  const index = getPiQuarterIndex(cleaned, tolerance);
  if (index === null) {
    return formatNumber(cleaned);
  }
  if (index === 0) return '0';

  const sign = index < 0 ? '-' : '';
  const absIndex = Math.abs(index);
  const divisor = gcd(absIndex, 4);
  const num = absIndex / divisor;
  const den = 4 / divisor;

  if (den === 1) {
    return num === 1 ? `${sign}π` : `${sign}${num}π`;
  }
  const numPart = num === 1 ? 'π' : `${num}π`;
  return `${sign}${numPart}/${den}`;
}

const PI_EXPRESSION_RE = /^([+-]?(?:\d+(?:\.\d+)?)?)\*?pi(?:\/(\d+(?:\.\d+)?))?$/;

export function parseNumericOrPi(raw: string): number | null {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/π/g, 'pi')
    .replace(/\s+/g, '');

  if (normalized === '') return null;

  if (!normalized.includes('pi')) {
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? cleanZero(parsed) : null;
  }

  const match = PI_EXPRESSION_RE.exec(normalized);
  if (!match) return null;

  const [, coefStr, denStr] = match;
  let coef: number;
  if (coefStr === '' || coefStr === '+') {
    coef = 1;
  } else if (coefStr === '-') {
    coef = -1;
  } else {
    coef = Number(coefStr);
  }
  if (!Number.isFinite(coef)) return null;

  let den = 1;
  if (denStr !== undefined) {
    den = Number(denStr);
    if (!Number.isFinite(den) || den === 0) return null;
  }

  return cleanZero((coef * Math.PI) / den);
}
