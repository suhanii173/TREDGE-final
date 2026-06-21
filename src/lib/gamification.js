/** XP required to advance one level. */
export const XP_PER_LEVEL = 500;

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Computes the user's level from their total XP.
 * Level 1 starts at 0 XP; every XP_PER_LEVEL thereafter advances a level.
 */
export function calculateLevelFromXP(totalXP) {
  return Math.floor(totalXP / XP_PER_LEVEL) + 1;
}

/**
 * Computes the user's updated daily-activity streak.
 *
 * - No previous activity date -> streak starts at 1.
 * - Same calendar day as last activity -> streak is unchanged.
 * - Exactly one day later -> streak increments by 1.
 * - Any larger gap -> streak resets to 1.
 *
 * @param {string|null} lastActivityDate - ISO date string (YYYY-MM-DD) of the last activity, or null/undefined.
 * @param {number} currentStreak - the streak value prior to today's activity.
 * @param {string} today - ISO date string (YYYY-MM-DD) for "today".
 */
export function calculateStreak(lastActivityDate, currentStreak, today) {
  if (!lastActivityDate) return 1;

  const dayDiff = Math.round((new Date(today) - new Date(lastActivityDate)) / MS_PER_DAY);
  if (dayDiff === 0) return currentStreak || 0;
  if (dayDiff === 1) return (currentStreak || 0) + 1;
  return 1;
}
