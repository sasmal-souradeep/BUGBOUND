export const POINTS_PER_CHALLENGE = 100;
export const MAX_SCORE = 300;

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
 * Recalculate a session's total score from recorded attempts and canonical challenge definitions.
 * Each challenge can award points at most once.
 */
export function calculateTotalScore(attempts, challenges) {
  if (!attempts || typeof attempts !== "object") {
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

  return Math.min(total, MAX_SCORE);
}
