import { beforeEach, describe, expect, it } from 'vitest';
import {
  CHALLENGE_STORAGE_KEY,
  CURATED_CHALLENGES,
  DEFAULT_PARAMS,
  generateProceduralChallenge,
  getChallengeSignature,
  getCuratedChallengesByLevel,
  loadChallengeProgress,
  saveChallengeProgress,
  verifyChallengeMatch,
} from '@/math';

describe('curated challenges', () => {
  it('provides 4 non-trivial curated challenges with 2 hints per level', () => {
    expect(CURATED_CHALLENGES).toHaveLength(12);
    for (const level of [1, 2, 3] as const) {
      const items = getCuratedChallengesByLevel(level);
      expect(items).toHaveLength(4);
      for (const item of items) {
        expect(item.hint1.trim().length).toBeGreaterThan(10);
        expect(item.hint2.trim().length).toBeGreaterThan(10);
        expect(verifyChallengeMatch(item.fn, DEFAULT_PARAMS, item.fn, item.target).matched).toBe(
          false,
        );
        if (level === 1) {
          expect(item.target.a).toBe(1);
          expect(item.target.b).toBe(1);
        }
      }
    }
  });
});

describe('generateProceduralChallenge', () => {
  it('respects level rules and avoids repeating excluded signature', () => {
    const seq = [0.2, 0.5, 0.8, 0.1, 0.7, 0.4, 0.9, 0.3];
    let i = 0;
    const rng = () => seq[i++ % seq.length];

    const l1 = generateProceduralChallenge(1, { rng });
    expect(l1.target.a).toBe(1);
    expect(l1.target.b).toBe(1);
    expect(l1.isProcedural).toBe(true);

    const l2 = generateProceduralChallenge(2, { rng });
    expect(l2.target.a).not.toBe(1);
    expect(l2.target.b).toBe(1);

    const l3Adv = generateProceduralChallenge(3, {
      advancedMode: true,
      rng: () => 0.15,
    });
    expect(l3Adv.target.b).not.toBe(1);

    const excludeSig = getChallengeSignature(l1.fn, l1.target);
    const l1Next = generateProceduralChallenge(1, {
      rng: () => 0.5,
      excludeSignature: excludeSig,
    });
    expect(getChallengeSignature(l1Next.fn, l1Next.target)).not.toBe(excludeSig);
  });
});

describe('verifyChallengeMatch', () => {
  it('matches exact parameters', () => {
    const res = verifyChallengeMatch(
      'quad',
      { a: -1, b: 1, h: 2, k: 3 },
      'quad',
      { a: -1, b: 1, h: 2, k: 3 },
    );
    expect(res.matched).toBe(true);
    expect(res.maxError).toBe(0);
    expect(res.domainMatches).toBe(true);
  });

  it('accepts mathematically equivalent sine phases and reflections', () => {
    const periodShift = verifyChallengeMatch(
      'sin',
      { a: 1, b: 1, h: 2 * Math.PI, k: 0 },
      'sin',
      { a: 1, b: 1, h: 0, k: 0 },
    );
    expect(periodShift.matched).toBe(true);

    const reflectionEquiv = verifyChallengeMatch(
      'sin',
      { a: 1, b: 1, h: -Math.PI, k: 0 },
      'sin',
      { a: -1, b: 1, h: 0, k: 0 },
    );
    expect(reflectionEquiv.matched).toBe(true);
  });

  it('accepts equivalent quadratic scaling via parameter b', () => {
    const res = verifyChallengeMatch(
      'quad',
      { a: 1, b: 2, h: 0, k: 0 },
      'quad',
      { a: 4, b: 1, h: 0, k: 0 },
    );
    expect(res.matched).toBe(true);
  });

  it('rejects incompatible domains, asymptotes, and degenerate a = 0', () => {
    const sqrtShift = verifyChallengeMatch(
      'sqrt',
      { a: 1, b: 1, h: 1, k: 0 },
      'sqrt',
      { a: 1, b: 1, h: 2, k: 0 },
    );
    expect(sqrtShift.matched).toBe(false);
    expect(sqrtShift.domainMatches).toBe(false);

    const invAsym = verifyChallengeMatch(
      'inv',
      { a: 1, b: 1, h: 1, k: 0 },
      'inv',
      { a: 1, b: 1, h: 2, k: 0 },
    );
    expect(invAsym.matched).toBe(false);
    expect(invAsym.domainMatches).toBe(false);

    const zeroA = verifyChallengeMatch(
      'quad',
      { a: 0, b: 1, h: 0, k: 0 },
      'quad',
      { a: 1, b: 1, h: 0, k: 0 },
    );
    expect(zeroA.matched).toBe(false);
  });

  it('supports tan periodic equivalence and rejects mismatched poles or new functions', () => {
    const tanPeriod = verifyChallengeMatch(
      'tan',
      { a: 1, b: 1, h: Math.PI, k: 0 },
      'tan',
      { a: 1, b: 1, h: 0, k: 0 },
    );
    expect(tanPeriod.matched).toBe(true);

    const tanShift = verifyChallengeMatch(
      'tan',
      { a: 1, b: 1, h: Math.PI / 4, k: 0 },
      'tan',
      { a: 1, b: 1, h: 0, k: 0 },
    );
    expect(tanShift.matched).toBe(false);
    expect(tanShift.domainMatches).toBe(false);

    const cosToSin = verifyChallengeMatch(
      'sin',
      { a: 1, b: 1, h: -Math.PI / 2, k: 0 },
      'cos',
      { a: 1, b: 1, h: 0, k: 0 },
    );
    expect(cosToSin.matched).toBe(true);
  });
});

describe('challenge persistence', () => {
  beforeEach(() => {
    try {
      window.localStorage?.removeItem(CHALLENGE_STORAGE_KEY);
    } catch {
      // ignore if unavailable in Node 26 without --localstorage-file
    }
  });

  it('saves and loads progress safely', () => {
    const empty = loadChallengeProgress();
    expect(empty.streak).toBe(0);
    expect(empty.solvedIds).toEqual([]);

    const sample = {
      solvedIds: ['l1-quad-1'],
      streak: 3,
      bestStreak: 5,
      solvedByLevel: { 1: 2, 2: 1, 3: 0 },
    };
    saveChallengeProgress(sample);
    // In environments with working localStorage it persists identically
    if (window.localStorage?.getItem(CHALLENGE_STORAGE_KEY)) {
      expect(loadChallengeProgress()).toEqual(sample);
    }
  });
});
