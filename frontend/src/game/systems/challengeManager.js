/**
 * Coordinates the three required dungeon challenges and their progression state.
 * Never hardcodes challenge questions, options, or correct answers.
 * All challenge content and scoring come strictly from the backend API.
 */

export const CHALLENGE_ORDER = ['syntax-01', 'logic-01', 'runtime-01'];

export const CHALLENGE_META = {
  'syntax-01': {
    sector: 'SECTOR 01',
    label: 'SYNTAX NODE',
    terminalX: 850,
    terminalY: 396,
    accentHex: '#22d3ee',
    accentInt: 0x22d3ee,
  },
  'logic-01': {
    sector: 'SECTOR 02',
    label: 'LOGIC NODE',
    terminalX: 1740,
    terminalY: 360,
    accentHex: '#a855f7',
    accentInt: 0xa855f7,
  },
  'runtime-01': {
    sector: 'SECTOR 03',
    label: 'RUNTIME NODE',
    terminalX: 2470,
    terminalY: 340,
    accentHex: '#ff3b5c',
    accentInt: 0xff3b5c,
  },
};

export function sortChallengesBySequence(challenges = []) {
  const byId = new Map(challenges.map((c) => [c.id, c]));
  const ordered = [];
  for (const id of CHALLENGE_ORDER) {
    if (byId.has(id)) {
      ordered.push(byId.get(id));
      byId.delete(id);
    }
  }
  for (const remaining of byId.values()) {
    ordered.push(remaining);
  }
  return ordered;
}

export function getChallengeById(challenges = [], id) {
  return challenges.find((c) => c.id === id) || null;
}

export function getAttemptCount(attemptsMap = {}) {
  return CHALLENGE_ORDER.filter((id) => Boolean(attemptsMap[id])).length;
}

export function areAllChallengesAttempted(attemptsMap = {}) {
  return CHALLENGE_ORDER.every((id) => Boolean(attemptsMap[id]));
}

export function getNextPendingChallengeId(attemptsMap = {}) {
  return CHALLENGE_ORDER.find((id) => !attemptsMap[id]) || null;
}
