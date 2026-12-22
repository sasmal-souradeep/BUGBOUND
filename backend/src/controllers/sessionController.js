import { createHash, randomUUID } from "node:crypto";
import {
  readChallenges,
  readLeaderboard,
  readSessions,
  withStoreLock,
  writeLeaderboard,
  writeSessions
} from "../utils/fileStorage.js";
import {
  calculateMaxScore,
  calculateTotalScore,
  evaluateAttempt,
  getChallengesForLevel,
  getTotalLevels
} from "../utils/scoring.js";

const MAX_PLAYER_NAME_LENGTH = 50;

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function makeCommitHash(sessionId, level) {
  return createHash("sha1")
    .update(`${sessionId}:level:${level}`)
    .digest("hex")
    .slice(0, 7);
}

function normalizeCommittedLevels(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value.filter((lvl) => Number.isInteger(lvl) && lvl > 0))].sort(
    (a, b) => a - b
  );
}

function toPublicSession(session) {
  return {
    sessionId: session.sessionId,
    playerName: session.playerName,
    score: session.score,
    currentLevel: session.currentLevel ?? 1,
    committedLevels: normalizeCommittedLevels(session.committedLevels),
    status: session.status
  };
}

export async function createSession(req, res, next) {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object."
      });
    }

    const { playerName } = req.body;
    if (typeof playerName !== "string" || !playerName.trim()) {
      return res.status(400).json({
        success: false,
        message: "playerName is required and must be a non-empty string."
      });
    }

    const cleanedName = playerName.trim();
    if (cleanedName.length > MAX_PLAYER_NAME_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `playerName must be ${MAX_PLAYER_NAME_LENGTH} characters or fewer.`
      });
    }

    const challenges = await readChallenges();
    const maxScore = calculateMaxScore(challenges);
    const totalLevels = getTotalLevels(challenges);

    const session = {
      sessionId: randomUUID(),
      playerName: cleanedName,
      score: 0,
      currentLevel: 1,
      committedLevels: [],
      status: "active",
      attempts: {},
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    await withStoreLock("sessions", async () => {
      const sessions = await readSessions();
      sessions[session.sessionId] = session;
      await writeSessions(sessions);
    });

    return res.status(201).json({
      success: true,
      session: toPublicSession(session),
      maxScore,
      totalLevels
    });
  } catch (error) {
    return next(error);
  }
}

export async function submitAttempt(req, res, next) {
  try {
    const { sessionId } = req.params;

    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object."
      });
    }

    const { challengeId, selectedOptionId } = req.body;

    if (typeof challengeId !== "string" || !challengeId.trim()) {
      return res.status(400).json({
        success: false,
        message: "challengeId is required and must be a non-empty string."
      });
    }

    if (typeof selectedOptionId !== "string" || !selectedOptionId.trim()) {
      return res.status(400).json({
        success: false,
        message: "selectedOptionId is required and must be a non-empty string."
      });
    }

    const trimmedChallengeId = challengeId.trim();
    const trimmedOptionId = selectedOptionId.trim();

    const challenges = await readChallenges();
    const maxScore = calculateMaxScore(challenges);
    const challenge = challenges.find((item) => item.id === trimmedChallengeId);

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: `Unknown challengeId: ${trimmedChallengeId}`
      });
    }

    const validOption =
      Array.isArray(challenge.options) &&
      challenge.options.some((option) => option.id === trimmedOptionId);

    if (!validOption) {
      return res.status(400).json({
        success: false,
        message: `Invalid selectedOptionId '${trimmedOptionId}' for challenge '${trimmedChallengeId}'.`
      });
    }

    const outcome = await withStoreLock("sessions", async () => {
      const sessions = await readSessions();
      const session = sessions[sessionId];

      if (!session) {
        return { status: 404, message: `Session not found: ${sessionId}` };
      }

      if (session.status !== "active") {
        return {
          status: 409,
          message: "Cannot submit attempts on a completed session."
        };
      }

      if (!session.attempts || typeof session.attempts !== "object") {
        session.attempts = {};
      }

      const alreadyAttempted = Object.prototype.hasOwnProperty.call(
        session.attempts,
        challenge.id
      );

      const { correct, awardedPoints } = evaluateAttempt(
        challenge,
        trimmedOptionId,
        alreadyAttempted
      );

      if (!alreadyAttempted) {
        session.attempts[challenge.id] = {
          challengeId: challenge.id,
          level: challenge.level ?? 1,
          selectedOptionId: trimmedOptionId,
          correct,
          awardedPoints,
          attemptedAt: new Date().toISOString()
        };
      }

      const totalScore = calculateTotalScore(session.attempts, challenges);
      session.score = totalScore;

      await writeSessions(sessions);

      return {
        status: 200,
        result: {
          sessionId: session.sessionId,
          challengeId: challenge.id,
          level: challenge.level ?? 1,
          correct,
          selectedOptionId: trimmedOptionId,
          correctOptionId: challenge.correctOptionId,
          explanation: challenge.explanation,
          awardedPoints,
          totalScore,
          maxScore,
          alreadyAttempted
        }
      };
    });

    if (outcome.status !== 200) {
      return res.status(outcome.status).json({
        success: false,
        message: outcome.message
      });
    }

    return res.status(200).json({
      success: true,
      result: outcome.result
    });
  } catch (error) {
    return next(error);
  }
}

export async function commitLevel(req, res, next) {
  try {
    const { sessionId } = req.params;
    const challenges = await readChallenges();
    const totalLevels = getTotalLevels(challenges);
    const maxScore = calculateMaxScore(challenges);

    const rawLevel = req.body?.level;
    const level = Number(rawLevel);
    if (!Number.isInteger(level) || level < 1 || level > totalLevels) {
      return res.status(400).json({
        success: false,
        message: `level is required and must be an integer between 1 and ${totalLevels}.`
      });
    }

    const levelChallenges = getChallengesForLevel(challenges, level);
    if (levelChallenges.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No challenges configured for level ${level}.`
      });
    }

    const outcome = await withStoreLock("sessions", async () => {
      const sessions = await readSessions();
      const session = sessions[sessionId];

      if (!session) {
        return { status: 404, message: `Session not found: ${sessionId}` };
      }

      if (session.status !== "active") {
        return {
          status: 409,
          message: "Cannot commit a level on a completed session."
        };
      }

      if (!session.attempts || typeof session.attempts !== "object") {
        session.attempts = {};
      }

      const missingIds = levelChallenges
        .filter((challenge) => !Object.prototype.hasOwnProperty.call(session.attempts, challenge.id))
        .map((challenge) => challenge.id);

      if (missingIds.length > 0) {
        return {
          status: 400,
          message: `Clear all terminals on Level ${level} before committing (${missingIds.length} remaining).`
        };
      }

      const committedLevels = normalizeCommittedLevels(session.committedLevels);
      const alreadyCommitted = committedLevels.includes(level);
      if (!alreadyCommitted) {
        committedLevels.push(level);
        committedLevels.sort((a, b) => a - b);
      }

      const score = calculateTotalScore(session.attempts, challenges);
      const nextLevel = Math.min(totalLevels, level + 1);
      session.score = score;
      session.committedLevels = committedLevels;
      session.currentLevel = Math.max(session.currentLevel ?? 1, nextLevel);
      session.lastCommitAt = new Date().toISOString();

      await writeSessions(sessions);

      const commitHash = makeCommitHash(session.sessionId, level);

      return {
        status: 200,
        commit: {
          sessionId: session.sessionId,
          level,
          alreadyCommitted,
          score,
          maxScore,
          committedLevels,
          nextLevel,
          isFinalLevel: level >= totalLevels,
          commitHash,
          message: `Commit Pushed to Branch! (${commitHash})`
        },
        session: toPublicSession(session)
      };
    });

    if (outcome.status !== 200) {
      return res.status(outcome.status).json({
        success: false,
        message: outcome.message
      });
    }

    return res.status(200).json({
      success: true,
      commit: outcome.commit,
      session: outcome.session
    });
  } catch (error) {
    return next(error);
  }
}

export async function completeSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    const challenges = await readChallenges();
    const maxScore = calculateMaxScore(challenges);
    const totalLevels = getTotalLevels(challenges);

    const outcome = await withStoreLock("sessions", async () => {
      const sessions = await readSessions();
      const session = sessions[sessionId];

      if (!session) {
        return { status: 404, message: `Session not found: ${sessionId}` };
      }

      const finalScore = calculateTotalScore(session.attempts, challenges);
      const committedLevels = normalizeCommittedLevels(session.committedLevels);

      // Record final level as committed if all its challenges were attempted
      const finalLevelChallenges = getChallengesForLevel(challenges, totalLevels);
      const allFinalAttempted =
        finalLevelChallenges.length > 0 &&
        session.attempts &&
        finalLevelChallenges.every((challenge) =>
          Object.prototype.hasOwnProperty.call(session.attempts, challenge.id)
        );
      if (allFinalAttempted && !committedLevels.includes(totalLevels)) {
        committedLevels.push(totalLevels);
        committedLevels.sort((a, b) => a - b);
      }

      session.score = finalScore;
      session.committedLevels = committedLevels;
      session.currentLevel = Math.max(session.currentLevel ?? 1, totalLevels);
      session.status = "completed";

      if (!session.completedAt) {
        session.completedAt = new Date().toISOString();
      }

      await writeSessions(sessions);

      return { status: 200, session: { ...session } };
    });

    if (outcome.status !== 200) {
      return res.status(outcome.status).json({
        success: false,
        message: outcome.message
      });
    }

    await withStoreLock("leaderboard", async () => {
      const leaderboard = await readLeaderboard();
      const alreadySaved = leaderboard.some(
        (entry) => entry && entry.sessionId === outcome.session.sessionId
      );

      if (!alreadySaved) {
        leaderboard.push({
          sessionId: outcome.session.sessionId,
          playerName: outcome.session.playerName,
          score: outcome.session.score,
          completedAt: outcome.session.completedAt
        });
        await writeLeaderboard(leaderboard);
      }
    });

    return res.status(200).json({
      success: true,
      session: toPublicSession(outcome.session),
      maxScore,
      totalLevels
    });
  } catch (error) {
    return next(error);
  }
}
