import { readChallenges } from "../utils/fileStorage.js";
import { calculateMaxScore, getTotalLevels } from "../utils/scoring.js";

/**
 * Strip private fields (correctOptionId, explanation) before returning challenges to clients.
 */
function toPublicChallenge(challenge) {
  return {
    id: challenge.id,
    level: challenge.level ?? 1,
    title: challenge.title,
    category: challenge.category,
    description: challenge.description,
    question: challenge.question,
    codeSnippet: challenge.codeSnippet,
    options: Array.isArray(challenge.options)
      ? challenge.options.map((option) => ({
          id: option.id,
          text: option.text
        }))
      : [],
    points: challenge.points
  };
}

export async function getChallenges(req, res, next) {
  try {
    const challenges = await readChallenges();
    const maxScore = calculateMaxScore(challenges);
    const totalLevels = getTotalLevels(challenges);

    let filtered = challenges;
    if (req.query?.level !== undefined) {
      const requestedLevel = Number(req.query.level);
      if (!Number.isInteger(requestedLevel) || requestedLevel < 1 || requestedLevel > totalLevels) {
        return res.status(400).json({
          success: false,
          message: `level query parameter must be an integer between 1 and ${totalLevels}.`
        });
      }
      filtered = challenges.filter((challenge) => (challenge.level ?? 1) === requestedLevel);
    }

    return res.status(200).json({
      success: true,
      challenges: filtered.map(toPublicChallenge),
      maxScore,
      totalLevels
    });
  } catch (error) {
    return next(error);
  }
}
