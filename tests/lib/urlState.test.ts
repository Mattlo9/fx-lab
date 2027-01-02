import { describe, expect, it } from 'vitest';
import { buildShareUrl, parseLabUrlParams, serializeLabUrlParams } from '@/lib/urlState';
import { DEFAULT_PARAMS } from '@/math';

describe('urlState', () => {
  it('parses full shareable URLs including flags and pi expressions', () => {
    const parsed = parseLabUrlParams('?fn=sqrt&a=-1&b=-1&h=2&k=3&steps=1&adv=1&ghost=0&colors=0&pi=0');
    expect(parsed).toEqual({
      fn: 'sqrt',
      params: { a: -1, b: -1, h: 2, k: 3 },
      showSteps: true,
      advancedMode: true,
      showGhost: false,
      colorCoded: false,
      piAxisEnabled: false,
    });

    const piParsed = parseLabUrlParams('?fn=sin&h=pi/2');
    expect(piParsed.fn).toBe('sin');
    expect(piParsed.params?.h).toBeCloseTo(Math.PI / 2, 6);
  });

  it('infers advancedMode when URL contains non-identity b without adv flag', () => {
    const parsed = parseLabUrlParams('?fn=quad&b=2');
    expect(parsed.advancedMode).toBe(true);
    expect(parsed.params?.b).toBe(2);
  });

  it('sanitizes invalid values and clamps out-of-range parameters safely', () => {
    const parsed = parseLabUrlParams('?fn=unknown&a=abc&h=999&k=-999&steps=maybe');
    expect(parsed.fn).toBeUndefined();
    expect(parsed.params).toEqual({ a: 1, b: 1, h: 8, k: -8 });
    expect(parsed.showSteps).toBeUndefined();
  });

  it('serializes empty string for default state unless alwaysIncludeCore is true', () => {
    const baseSnapshot = {
      fn: 'quad' as const,
      params: DEFAULT_PARAMS,
      showGhost: true,
      colorCoded: true,
      piAxisEnabled: true,
      showSteps: false,
      advancedMode: false,
    };

    expect(serializeLabUrlParams(baseSnapshot, { alwaysIncludeCore: false })).toBe('');
    expect(serializeLabUrlParams(baseSnapshot, { alwaysIncludeCore: true })).toBe(
      '?fn=quad&a=1&h=0&k=0',
    );
    expect(buildShareUrl(baseSnapshot)).toContain('?fn=quad&a=1&h=0&k=0');
  });

  it('serializes non-default flags and advanced parameter b', () => {
    const query = serializeLabUrlParams({
      fn: 'sqrt',
      params: { a: -1, b: -1, h: 2, k: 3 },
      showGhost: false,
      colorCoded: false,
      piAxisEnabled: false,
      showSteps: true,
      advancedMode: true,
    });
    expect(query).toBe('?fn=sqrt&a=-1&b=-1&h=2&k=3&adv=1&steps=1&pi=0&ghost=0&colors=0');
  });

  it('round-trips all 8 new precalculus function ids cleanly', () => {
    for (const fn of ['expE', 'ln', 'cube', 'cbrt', 'cos', 'tan', 'inv2', 'poly'] as const) {
      const parsed = parseLabUrlParams(`?fn=${fn}&a=2&h=1&k=-1`);
      expect(parsed.fn).toBe(fn);
      expect(parsed.params).toEqual({ a: 2, b: 1, h: 1, k: -1 });
    }
  });

  it('parses and serializes equationForm=expanded and infers advancedMode when adv is omitted', () => {
    const inferred = parseLabUrlParams('?fn=quad&form=expanded');
    expect(inferred.equationForm).toBe('expanded');
    expect(inferred.advancedMode).toBe(true);

    const explicitAdvOff = parseLabUrlParams('?fn=quad&form=expanded&adv=0');
    expect(explicitAdvOff.equationForm).toBe('expanded');
    expect(explicitAdvOff.advancedMode).toBe(false);

    const invalidForm = parseLabUrlParams('?fn=quad&form=canonical');
    expect(invalidForm.equationForm).toBeUndefined();

    const expandedQuery = serializeLabUrlParams({
      fn: 'quad',
      params: { a: 1, b: 2, h: 3, k: 0 },
      showGhost: true,
      colorCoded: true,
      piAxisEnabled: true,
      showSteps: false,
      advancedMode: true,
      equationForm: 'expanded',
    });
    expect(expandedQuery).toBe('?fn=quad&a=1&b=2&h=3&k=0&adv=1&form=expanded');

    const factoredQuery = serializeLabUrlParams({
      fn: 'quad',
      params: DEFAULT_PARAMS,
      showGhost: true,
      colorCoded: true,
      piAxisEnabled: true,
      showSteps: false,
      advancedMode: false,
      equationForm: 'factored',
    });
    expect(factoredQuery).toBe('');
  });

  it('round-trips custom function expr and sanitizes/limits length to 200 chars', () => {
    const query = serializeLabUrlParams({
      fn: 'custom',
      customExpr: '{ x^2, x < 0; x + 1, x >= 0 }',
      params: DEFAULT_PARAMS,
      showGhost: true,
      colorCoded: true,
      piAxisEnabled: true,
      showSteps: false,
      advancedMode: false,
    });
    expect(query).toContain('fn=custom');
    expect(query).toContain('expr=');

    const parsed = parseLabUrlParams(query);
    expect(parsed.fn).toBe('custom');
    expect(parsed.customExpr).toBe('{ x^2, x < 0; x + 1, x >= 0 }');

    const overlong = `x+${'1+'.repeat(150)}1`;
    const sanitized = parseLabUrlParams(`?fn=custom&expr=${encodeURIComponent(`\u0000${overlong}`)}`);
    expect(sanitized.fn).toBe('custom');
    expect(sanitized.customExpr?.length).toBe(200);
    expect(sanitized.customExpr?.includes('\u0000')).toBe(false);
  });

  it('ignores removed legacy mode=challenge URL parameter cleanly', () => {
    const parsed = parseLabUrlParams('?fn=custom&mode=challenge&expr=sin(x)');
    expect(parsed.fn).toBe('custom');
    expect(parsed.customExpr).toBe('sin(x)');
    expect('mode' in parsed).toBe(false);
  });
});
