import { readLeaderboard } from "../utils/fileStorage.js";

const TOP_LIMIT = 10;

export async function getLeaderboard(_req, res, next) {
  try {
    const rawEntries = await readLeaderboard();

    const sortedTop = rawEntries
      .filter(
        (entry) =>
          entry &&
          typeof entry.playerName === "string" &&
          typeof entry.score === "number" &&
          Number.isFinite(entry.score)
      )
      .sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }
        const timeA = a.completedAt ? Date.parse(a.completedAt) : 0;
        const timeB = b.completedAt ? Date.parse(b.completedAt) : 0;
        if (timeA !== timeB) {
          return timeA - timeB;
        }
        return a.playerName.localeCompare(b.playerName);
      })
      .slice(0, TOP_LIMIT)
      .map((entry, index) => ({
        rank: index + 1,
        playerName: entry.playerName,
        score: entry.score
      }));

    return res.status(200).json({
      success: true,
      leaderboard: sortedTop
    });
  } catch (error) {
    return next(error);
  }
}
