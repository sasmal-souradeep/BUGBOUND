export const POINTS_PER_CHALLENGE = 100;

/**
 * Compute the dynamic maximum score across all loaded challenges.
 */
export function calculateMaxScore(challenges = []) {
  if (!Array.isArray(challenges) || challenges.length === 0) {
    return 0;
  }

  return challenges.reduce((sum, challenge) => {
    const pointValue =
      typeof challenge?.points === "number" && challenge.points > 0
        ? challenge.points
        : POINTS_PER_CHALLENGE;
    return sum + pointValue;
  }, 0);
}

/**
 * Compute the highest level number represented in challenges.
 */
export function getTotalLevels(challenges = []) {
  if (!Array.isArray(challenges) || challenges.length === 0) {
    return 1;
  }

  return challenges.reduce((maxLevel, challenge) => {
    const level =
      typeof challenge?.level === "number" && Number.isInteger(challenge.level) && challenge.level > 0
        ? challenge.level
        : 1;
    return Math.max(maxLevel, level);
  }, 1);
}

/**
 * Return all challenges assigned to a given level.
 */
export function getChallengesForLevel(challenges = [], level) {
  return challenges.filter((challenge) => (challenge.level ?? 1) === level);
}

/**
 * Evaluate a submitted answer strictly on the backend.
 * Duplicate attempts never award points a second time.
 */
export function evaluateAttempt(challenge, selectedOptionId, alreadyAttempted) {
  const correct = selectedOptionId === challenge.correctOptionId;
  const pointValue =
    typeof challenge.points === "number" && challenge.points > 0
      ? challenge.points
      : POINTS_PER_CHALLENGE;

  const awardedPoints = !alreadyAttempted && correct ? pointValue : 0;

  return {
    correct,
    awardedPoints
  };
}

/**
 * Recalculate a session's total score dynamically from recorded attempts
 * and canonical challenge definitions. Each challenge can award points at most once.
 */
export function calculateTotalScore(attempts, challenges) {
  if (!attempts || typeof attempts !== "object" || !Array.isArray(challenges)) {
    return 0;
  }

  const challengeMap = new Map(challenges.map((challenge) => [challenge.id, challenge]));
  let total = 0;

  for (const [challengeId, attempt] of Object.entries(attempts)) {
    const challenge = challengeMap.get(challengeId);
    if (!challenge || !attempt) {
      continue;
    }

    if (attempt.selectedOptionId === challenge.correctOptionId) {
      const pointValue =
        typeof challenge.points === "number" && challenge.points > 0
          ? challenge.points
          : POINTS_PER_CHALLENGE;
      total += pointValue;
    }
  }

  return total;
}
