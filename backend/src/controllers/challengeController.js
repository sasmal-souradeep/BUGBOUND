import { readChallenges } from "../utils/fileStorage.js";

/**
 * Strip private fields (correctOptionId, explanation) before returning challenges to clients.
 */
function toPublicChallenge(challenge) {
  return {
    id: challenge.id,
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

export async function getChallenges(_req, res, next) {
  try {
    const challenges = await readChallenges();
    const publicChallenges = challenges.map(toPublicChallenge);

    return res.status(200).json({
      success: true,
      challenges: publicChallenges
    });
  } catch (error) {
    return next(error);
  }
}
