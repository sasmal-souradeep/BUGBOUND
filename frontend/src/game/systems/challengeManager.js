/**
 * Coordinates the 10-level dungeon challenges and progression state.
 * Never hardcodes challenge questions, options, or correct answers.
 * All challenge content and scoring come strictly from the backend API.
 */

export const TOTAL_LEVELS = 10;

export const CATEGORY_STYLE_META = {
  syntax: { short: 'SYN', label: 'SYNTAX BUG', accentHex: '#22d3ee', accentInt: 0x22d3ee },
  logic: { short: 'LOG', label: 'LOGIC BUG', accentHex: '#a855f7', accentInt: 0xa855f7 },
  runtime: { short: 'RUN', label: 'RUNTIME BUG', accentHex: '#ff3b5c', accentInt: 0xff3b5c },
  workplace: { short: 'HR', label: 'HR / MANAGER', accentHex: '#fbbf24', accentInt: 0xfbbf24 },
};

export function getCategoryMeta(category) {
  const key = String(category || 'syntax').toLowerCase();
  return CATEGORY_STYLE_META[key] || CATEGORY_STYLE_META.syntax;
}

export function sortChallengesBySequence(challenges = []) {
  return [...challenges].sort((a, b) => {
    const levelDiff = (a.level ?? 1) - (b.level ?? 1);
    if (levelDiff !== 0) return levelDiff;
    return String(a.id).localeCompare(String(b.id));
  });
}

export function getChallengesForLevel(challenges = [], level) {
  return challenges.filter((c) => (c.level ?? 1) === level);
}

export function getChallengeById(challenges = [], id) {
  return challenges.find((c) => c.id === id) || null;
}

export function getLevelAttemptCount(challenges = [], level, attemptsMap = {}) {
  const levelChallenges = getChallengesForLevel(challenges, level);
  return levelChallenges.filter((c) => Boolean(attemptsMap[c.id])).length;
}

export function areLevelChallengesAttempted(challenges = [], level, attemptsMap = {}) {
  const levelChallenges = getChallengesForLevel(challenges, level);
  if (levelChallenges.length === 0) return false;
  return levelChallenges.every((c) => Boolean(attemptsMap[c.id]));
}

export function areAllChallengesAttempted(challenges = [], attemptsMap = {}) {
  if (!Array.isArray(challenges) || challenges.length === 0) return false;
  return challenges.every((c) => Boolean(attemptsMap[c.id]));
}

export function computeMaxScore(challenges = []) {
  return challenges.reduce((sum, c) => sum + (c.points ?? 100), 0);
}
