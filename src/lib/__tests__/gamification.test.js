import { describe, it, expect } from 'vitest';
import { calculateLevelFromXP, calculateStreak, XP_PER_LEVEL } from '@/lib/gamification';

describe('calculateLevelFromXP', () => {
  it('returns level 1 for 0 XP', () => {
    expect(calculateLevelFromXP(0)).toBe(1);
  });

  it('stays at level 1 until XP_PER_LEVEL is reached', () => {
    expect(calculateLevelFromXP(XP_PER_LEVEL - 1)).toBe(1);
  });

  it('advances to level 2 exactly at XP_PER_LEVEL', () => {
    expect(calculateLevelFromXP(XP_PER_LEVEL)).toBe(2);
  });

  it('advances multiple levels for large XP totals', () => {
    expect(calculateLevelFromXP(XP_PER_LEVEL * 3)).toBe(4);
  });
});

describe('calculateStreak', () => {
  it('starts the streak at 1 when there is no prior activity date', () => {
    expect(calculateStreak(null, 0, '2026-06-20')).toBe(1);
    expect(calculateStreak(undefined, 5, '2026-06-20')).toBe(1);
  });

  it('keeps the streak unchanged for activity on the same day', () => {
    expect(calculateStreak('2026-06-20', 4, '2026-06-20')).toBe(4);
  });

  it('increments the streak by 1 for activity exactly one day later', () => {
    expect(calculateStreak('2026-06-19', 4, '2026-06-20')).toBe(5);
  });

  it('resets the streak to 1 when more than one day has passed', () => {
    expect(calculateStreak('2026-06-10', 12, '2026-06-20')).toBe(1);
  });

  it('treats a missing prior streak value as 0 before incrementing', () => {
    expect(calculateStreak('2026-06-19', undefined, '2026-06-20')).toBe(1);
  });
});
