/**
 * Centralized API service for BUGBOUND: The Last Commit.
 * Strictly implements the shared backend API contract.
 */

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, data = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.isNetworkError = isNetworkError;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeout ?? 10000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    let payload = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const msg =
        payload?.message ||
        payload?.error ||
        `Server returned HTTP ${response.status} for ${path}`;
      throw new ApiError(msg, { status: response.status, data: payload });
    }

    if (payload && payload.success === false) {
      throw new ApiError(
        payload.message || payload.error || 'Request was rejected by the server.',
        { status: response.status, data: payload }
      );
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new ApiError(
        `Connection timed out reaching ${API_BASE_URL}. Ensure the BUGBOUND backend is running.`,
        { isNetworkError: true }
      );
    }
    throw new ApiError(
      `Unable to reach the BUGBOUND backend at ${API_BASE_URL}. Start the backend server and try again.`,
      { isNetworkError: true }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * A. GET /api/health
 */
export async function checkHealth() {
  return request('/health', { method: 'GET', timeout: 5000 });
}

/**
 * B. GET /api/challenges (returns array + dynamic maxScore/totalLevels metadata)
 */
export async function getChallenges() {
  const data = await request('/challenges', { method: 'GET' });
  if (!Array.isArray(data?.challenges)) {
    throw new ApiError('Malformed challenges response from backend.', { data });
  }
  return data.challenges;
}

export async function getChallengePack(level) {
  const query = level ? `?level=${encodeURIComponent(level)}` : '';
  const data = await request(`/challenges${query}`, { method: 'GET' });
  if (!Array.isArray(data?.challenges)) {
    throw new ApiError('Malformed challenges response from backend.', { data });
  }
  return {
    challenges: data.challenges,
    maxScore: data.maxScore ?? data.challenges.reduce((sum, c) => sum + (c.points ?? 100), 0),
    totalLevels: data.totalLevels ?? 10,
  };
}

/**
 * C. POST /api/sessions
 */
export async function createSession(playerName) {
  const data = await request('/sessions', {
    method: 'POST',
    body: JSON.stringify({ playerName }),
  });
  if (!data?.session?.sessionId) {
    throw new ApiError('Malformed session response from backend.', { data });
  }
  return {
    ...data.session,
    maxScore: data.maxScore ?? null,
    totalLevels: data.totalLevels ?? null,
  };
}

/**
 * D. POST /api/sessions/:sessionId/attempts
 */
export async function submitAttempt(sessionId, challengeId, selectedOptionId) {
  const data = await request(`/sessions/${encodeURIComponent(sessionId)}/attempts`, {
    method: 'POST',
    body: JSON.stringify({ challengeId, selectedOptionId }),
  });
  if (!data?.result) {
    throw new ApiError('Malformed attempt response from backend.', { data });
  }
  return data.result;
}

/**
 * D2. POST /api/sessions/:sessionId/commit-level
 */
export async function commitLevel(sessionId, level) {
  const data = await request(`/sessions/${encodeURIComponent(sessionId)}/commit-level`, {
    method: 'POST',
    body: JSON.stringify({ level }),
  });
  if (!data?.commit) {
    throw new ApiError('Malformed commit-level response from backend.', { data });
  }
  return {
    commit: data.commit,
    session: data.session,
  };
}

/**
 * E. POST /api/sessions/:sessionId/complete
 */
export async function completeSession(sessionId) {
  const data = await request(`/sessions/${encodeURIComponent(sessionId)}/complete`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  if (!data?.session) {
    throw new ApiError('Malformed completion response from backend.', { data });
  }
  return {
    ...data.session,
    maxScore: data.maxScore ?? null,
    totalLevels: data.totalLevels ?? null,
  };
}

/**
 * F. GET /api/leaderboard
 */
export async function getLeaderboard() {
  const data = await request('/leaderboard', { method: 'GET' });
  if (!Array.isArray(data?.leaderboard)) {
    throw new ApiError('Malformed leaderboard response from backend.', { data });
  }
  return data.leaderboard;
}
