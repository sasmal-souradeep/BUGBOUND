import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.resolve(__dirname, "../../data");
export const CHALLENGES_FILE = path.join(DATA_DIR, "challenges.json");
export const LEADERBOARD_FILE = path.join(DATA_DIR, "leaderboard.json");
export const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");

const mutationQueues = new Map();
const writeQueues = new Map();

export class StorageError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = "StorageError";
    this.statusCode = statusCode;
  }
}

function enqueue(queueMap, key, task) {
  const previous = queueMap.get(key) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  queueMap.set(key, next);
  return next.finally(() => {
    if (queueMap.get(key) === next) {
      queueMap.delete(key);
    }
  });
}

/**
 * Serialize async read-modify-write operations on a logical store key.
 * Prevents concurrent double-submit requests from overwriting each other.
 */
export function withStoreLock(key, task) {
  return enqueue(mutationQueues, key, task);
}

/**
 * Read and parse a JSON file safely.
 * Returns defaultValue if the file is missing or empty (when allowMissing is true).
 * Throws StorageError if JSON is corrupted or unreadable.
 */
export async function readJsonFile(
  filePath,
  { defaultValue = null, allowMissing = true, label = "data" } = {}
) {
  let raw;
  try {
    raw = await readFile(filePath, "utf-8");
  } catch (error) {
    if (error.code === "ENOENT" && allowMissing) {
      return structuredClone(defaultValue);
    }
    if (error.code === "ENOENT") {
      throw new StorageError(`Required ${label} file is missing.`, 500);
    }
    console.error(`Failed to read ${filePath}:`, error);
    throw new StorageError(`Unable to read ${label} file.`, 500);
  }

  if (!raw.trim()) {
    if (allowMissing) {
      return structuredClone(defaultValue);
    }
    throw new StorageError(`${label} file is empty or corrupted.`, 500);
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error(`Corrupted JSON in ${filePath}:`, error);
    throw new StorageError(`${label} file contains corrupted JSON.`, 500);
  }
}

/**
 * Atomically write JSON data to disk using a per-file write queue and temp file rename.
 */
export async function writeJsonFile(filePath, data, { label = "data" } = {}) {
  return enqueue(writeQueues, filePath, async () => {
    try {
      await mkdir(path.dirname(filePath), { recursive: true });
      const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      const content = `${JSON.stringify(data, null, 2)}\n`;
      await writeFile(tempPath, content, "utf-8");
      await rename(tempPath, filePath);
    } catch (error) {
      console.error(`Failed to write ${filePath}:`, error);
      throw new StorageError(`Unable to save ${label} file.`, 500);
    }
  });
}

export async function readChallenges() {
  const data = await readJsonFile(CHALLENGES_FILE, {
    allowMissing: false,
    label: "challenges"
  });

  if (!Array.isArray(data)) {
    throw new StorageError("Challenges data must be an array.", 500);
  }

  return data;
}

export async function readSessions() {
  const data = await readJsonFile(SESSIONS_FILE, {
    defaultValue: {},
    allowMissing: true,
    label: "sessions"
  });

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new StorageError("Sessions data is corrupted.", 500);
  }

  return data;
}

export async function writeSessions(sessions) {
  await writeJsonFile(SESSIONS_FILE, sessions, { label: "sessions" });
}

export async function readLeaderboard() {
  const data = await readJsonFile(LEADERBOARD_FILE, {
    defaultValue: [],
    allowMissing: true,
    label: "leaderboard"
  });

  if (!Array.isArray(data)) {
    throw new StorageError("Leaderboard data is corrupted.", 500);
  }

  return data;
}

export async function writeLeaderboard(entries) {
  await writeJsonFile(LEADERBOARD_FILE, entries, { label: "leaderboard" });
}
