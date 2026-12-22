/**
 * Large multi-room dungeon definitions for all 10 progressive levels (~2.5x–3x larger).
 * Every level features longer corridors, distinct rooms, elevated alcoves, moving bridges,
 * safe checkpoint pockets, spread-out terminals, and escalating glitch enemy patrols.
 *
 * Physics reference:
 *  - GRAVITY = 1120, JUMP_VELOCITY = -490 => max jump height ~107px, max gap ~214px.
 *  - All platform steps are <= 64px and all unbridged gaps are <= 96px.
 *  - World height is 640px (FLOOR_Y = 560px) allowing both horizontal & vertical scrolling.
 */

export const FLOOR_Y = 560;
export const WORLD_HEIGHT = 640;

const LEVEL_THEMES = [
  {
    level: 1,
    name: 'INTERN CUBICLE',
    subtitle: 'Orientation Day · Explore the wing & push your first commit',
    accentHex: '#22f58f',
    accentInt: 0x22f58f,
    skyTop: 0x030816,
    skyBottom: 0x091d2e,
    hazardTint: 0x22d3ee,
    terminalCount: 2,
    roomCount: 3,
    roomWidth: 960,
    enemyCount: 2,
    enemySpeed: 58,
    chaseRange: 0,
    bridgeSpeed: 50,
    pitFrequency: 0,
    roomLabels: ['SPAWN DESK', 'CUBICLE ALCOVE', 'COMMIT VAULT'],
  },
  {
    level: 2,
    name: 'COFFEE MACHINE BAY',
    subtitle: 'Low caffeine · Longer halls & first glitch stalker',
    accentHex: '#22d3ee',
    accentInt: 0x22d3ee,
    skyTop: 0x040717,
    skyBottom: 0x0a1c38,
    hazardTint: 0x22d3ee,
    terminalCount: 2,
    roomCount: 3,
    roomWidth: 1080,
    enemyCount: 3,
    enemySpeed: 74,
    chaseRange: 105,
    bridgeSpeed: 56,
    pitFrequency: 1,
    roomLabels: ['ESPRESSO AIRLOCK', 'BREAKROOM DECK', 'BRANCH BAY'],
  },
  {
    level: 3,
    name: 'DEV LAPTOP SANDBOX',
    subtitle: 'Localhost bugs woke up across three test chambers',
    accentHex: '#38bdf8',
    accentInt: 0x38bdf8,
    skyTop: 0x050819,
    skyBottom: 0x10173a,
    hazardTint: 0x38bdf8,
    terminalCount: 2,
    roomCount: 4,
    roomWidth: 960,
    enemyCount: 4,
    enemySpeed: 86,
    chaseRange: 125,
    bridgeSpeed: 62,
    pitFrequency: 1,
    roomLabels: ['BOOT HALL', 'TERMINAL ALCOVE', 'SANDBOX GALLERY', 'GIT VAULT'],
  },
  {
    level: 4,
    name: 'GIT BRANCH ALLEY',
    subtitle: 'Ride the data bridges and dodge merge-conflict drones',
    accentHex: '#a855f7',
    accentInt: 0xa855f7,
    skyTop: 0x090518,
    skyBottom: 0x1b0b36,
    hazardTint: 0xa855f7,
    terminalCount: 2,
    roomCount: 4,
    roomWidth: 1040,
    enemyCount: 4,
    enemySpeed: 98,
    chaseRange: 145,
    bridgeSpeed: 68,
    pitFrequency: 1,
    roomLabels: ['MAIN FORK', 'FEATURE CORRIDOR', 'REBASE ALCOVE', 'PUSH CHAMBER'],
  },
  {
    level: 5,
    name: 'STAGING SERVER',
    subtitle: 'Pre-production sprawl · Hunter bugs patrol every corridor',
    accentHex: '#c084fc',
    accentInt: 0xc084fc,
    skyTop: 0x0a061b,
    skyBottom: 0x1f1040,
    hazardTint: 0xc084fc,
    terminalCount: 2,
    roomCount: 4,
    roomWidth: 1120,
    enemyCount: 5,
    enemySpeed: 110,
    chaseRange: 165,
    bridgeSpeed: 74,
    pitFrequency: 1,
    roomLabels: ['STAGING ENTRY', 'REPLICA ROOM', 'LOAD BALANCER', 'RELEASE GATE'],
  },
  {
    level: 6,
    name: 'QA BUG PIT',
    subtitle: 'Massive 5-room complex · 3 terminals & 6 patrolling bugs',
    accentHex: '#f59e0b',
    accentInt: 0xf59e0b,
    skyTop: 0x10080c,
    skyBottom: 0x26120c,
    hazardTint: 0xf59e0b,
    terminalCount: 3,
    roomCount: 5,
    roomWidth: 1000,
    enemyCount: 6,
    enemySpeed: 120,
    chaseRange: 185,
    bridgeSpeed: 78,
    pitFrequency: 1,
    roomLabels: ['TRIAGE ENTRY', 'SMOKE ROOM', 'REGRESSION BAY', 'FLAKY ALCOVE', 'SIGN-OFF VAULT'],
  },
  {
    level: 7,
    name: 'HR COMPLIANCE WING',
    subtitle: 'Long corporate corridors guarded by glitch auditors',
    accentHex: '#fbbf24',
    accentInt: 0xfbbf24,
    skyTop: 0x0f0912,
    skyBottom: 0x24190c,
    hazardTint: 0xfbbf24,
    terminalCount: 3,
    roomCount: 5,
    roomWidth: 1080,
    enemyCount: 7,
    enemySpeed: 130,
    chaseRange: 205,
    bridgeSpeed: 84,
    pitFrequency: 1,
    roomLabels: ['LOBBY CHECK-IN', 'TIMESHEET HALL', 'POLICY GALLERY', 'AUDIT ALCOVE', 'APPROVAL CORE'],
  },
  {
    level: 8,
    name: 'LEGACY MONOLITH',
    subtitle: 'Endless spaghetti wings · 8 relentless hunter bugs',
    accentHex: '#fb7185',
    accentInt: 0xfb7185,
    skyTop: 0x120612,
    skyBottom: 0x260b24,
    hazardTint: 0xfb7185,
    terminalCount: 3,
    roomCount: 5,
    roomWidth: 1160,
    enemyCount: 8,
    enemySpeed: 140,
    chaseRange: 225,
    bridgeSpeed: 90,
    pitFrequency: 1,
    roomLabels: ['ENTRY MODULE', 'GOD CLASS HALL', 'DEAD CODE WING', 'PATCH ALCOVE', 'EXIT BRIDGE'],
  },
  {
    level: 9,
    name: 'PRODUCTION DUNGEON',
    subtitle: 'SEV-1 Friday alert! 9 fast hunters across 6 halls',
    accentHex: '#ff3b5c',
    accentInt: 0xff3b5c,
    skyTop: 0x16040b,
    skyBottom: 0x2c0716,
    hazardTint: 0xff3b5c,
    terminalCount: 3,
    roomCount: 6,
    roomWidth: 1040,
    enemyCount: 9,
    enemySpeed: 152,
    chaseRange: 245,
    bridgeSpeed: 96,
    pitFrequency: 1,
    roomLabels: ['INCIDENT DESK', 'ALERT CORRIDOR', 'DB REPLICA', 'HOTFIX ALCOVE', 'CANARY DECK', 'ROLLBACK VAULT'],
  },
  {
    level: 10,
    name: 'MAINFRAME CORE',
    subtitle: 'Final 6-room gauntlet · Push The Last Commit!',
    accentHex: '#22f58f',
    accentInt: 0x22f58f,
    skyTop: 0x050e12,
    skyBottom: 0x220718,
    hazardTint: 0xff3b5c,
    terminalCount: 3,
    roomCount: 6,
    roomWidth: 1120,
    enemyCount: 10,
    enemySpeed: 164,
    chaseRange: 270,
    bridgeSpeed: 102,
    pitFrequency: 1,
    roomLabels: ['AIRLOCK ZERO', 'KERNEL HALL', 'MEMORY GALLERY', 'ROOT ALCOVE', 'CORE BRIDGE', 'LAST COMMIT'],
  },
];

function buildLevel(theme) {
  const {
    level,
    roomCount,
    roomWidth,
    terminalCount,
    enemyCount,
    enemySpeed,
    chaseRange,
    bridgeSpeed,
    pitFrequency,
    roomLabels,
  } = theme;

  const floorSpans = [];
  const pits = [];
  const floatingPlatforms = [];
  const movingPlatforms = [];
  const checkpoints = [];
  const signs = [];
  const rooms = [];
  const alcoves = [];

  let cursorX = 0;

  // Build room-by-room dungeon layout with corridors, alcoves, and safe gaps
  for (let r = 0; r < roomCount; r++) {
    const startX = cursorX;
    const endX = startX + roomWidth;
    floorSpans.push({ startX, endX });
    rooms.push({ index: r, startX, endX, label: roomLabels[r] || `ROOM 0${r + 1}` });

    // Overhead room sign & ceiling alcove accent
    signs.push({
      x: startX + 120,
      y: 255,
      title: `LVL ${String(level).padStart(2, '0')} // R0${r + 1}`,
      sub: roomLabels[r] || `SECTOR ${r + 1}`,
    });

    // Multi-tier floating platforms & elevated alcoves inside each room
    const midX = startX + Math.floor(roomWidth * 0.5);
    const leftPlatX = startX + Math.floor(roomWidth * 0.24);
    const rightPlatX = startX + Math.floor(roomWidth * 0.68);

    // Lower step deck (easy jump: 60px above FLOOR_Y)
    floatingPlatforms.push({ x: leftPlatX, y: FLOOR_Y - 62, count: 4 });
    // Upper alcove gallery (reachable from lower step: 62px higher => 124px above FLOOR_Y)
    floatingPlatforms.push({ x: midX - 64, y: FLOOR_Y - 124, count: 5 });
    // Right mezzanine deck
    floatingPlatforms.push({ x: rightPlatX, y: FLOOR_Y - 62, count: 4 });

    // Decorative alcove wall backplate rectangle for dungeon depth
    alcoves.push({
      x: midX - 110,
      y: FLOOR_Y - 188,
      w: 220,
      h: 188,
      label: r === roomCount - 1 ? 'COMMIT VAULT' : `ALCOVE 0${r + 1}`,
    });

    // Place a checkpoint beacon at the entrance of every middle room (after the spawn room)
    if (r > 0 && r < roomCount - 1) {
      checkpoints.push({ x: startX + 86, y: FLOOR_Y });
    }

    // Add a bridged pit or jump gap between rooms
    if (r < roomCount - 1) {
      const useBridge = pitFrequency > 0 && (r % 2 === 1 || level >= 4);
      const gapWidth = useBridge ? 160 : pitFrequency > 0 ? 96 : 0;

      if (gapWidth > 0) {
        const pitStart = endX;
        const pitEnd = endX + gapWidth;
        pits.push({ startX: pitStart, endX: pitEnd });

        if (useBridge) {
          movingPlatforms.push({
            x: pitStart + gapWidth / 2,
            y: FLOOR_Y - 52,
            minX: pitStart + 36,
            maxX: pitEnd - 36,
            speed: bridgeSpeed + r * 4,
          });
        }
        cursorX = pitEnd;
      } else {
        // Gentle connected doorway hallway on Level 1
        cursorX = endX;
      }
    } else {
      cursorX = endX;
    }
  }

  const worldWidth = cursorX;
  const spawn = { x: 110, y: FLOOR_Y - 40 };

  // Spread terminals across rooms (never inside the spawn pocket or final commit vault)
  const terminals = [];
  const playableRoomIndices = [];
  for (let r = 0; r < roomCount - 1; r++) {
    playableRoomIndices.push(r);
  }
  for (let t = 0; t < terminalCount; t++) {
    const roomPick = Math.min(
      playableRoomIndices.length - 1,
      Math.floor(((t + 0.5) / terminalCount) * playableRoomIndices.length)
    );
    const room = rooms[playableRoomIndices[roomPick]];
    // Alternate between upper alcove deck and main floor for variety!
    const useUpper = t % 2 === 1;
    const termX = useUpper
      ? Math.floor((room.startX + room.endX) / 2) + 8
      : Math.floor(room.startX + (room.endX - room.startX) * 0.56);
    const termY = useUpper ? FLOOR_Y - 124 : FLOOR_Y;
    terminals.push({ x: termX, y: termY });
  }

  // Ensure strictly increasing X order for terminals
  terminals.sort((a, b) => a.x - b.x);

  // Place Commit Terminal & Exit Portal generously inside the final room
  const lastRoom = rooms[rooms.length - 1];
  const commitTerminal = {
    x: lastRoom.startX + Math.floor(roomWidth * 0.48),
    y: FLOOR_Y,
  };
  const portal = {
    x: lastRoom.startX + Math.floor(roomWidth * 0.8),
    y: FLOOR_Y,
  };

  // Place patrolling/chasing glitch enemies safely on floor spans away from spawn & terminals
  const enemies = [];
  const safeZones = [
    spawn.x,
    ...checkpoints.map((c) => c.x),
    ...terminals.filter((t) => t.y === FLOOR_Y).map((t) => t.x),
    commitTerminal.x,
    portal.x,
  ];

  // Collect candidate patrol segments (flat segments inside rooms)
  const candidateSegments = [];
  for (const room of rooms) {
    const segs = [
      { minX: room.startX + 190, maxX: room.startX + Math.floor(roomWidth * 0.42) },
      { minX: room.startX + Math.floor(roomWidth * 0.62), maxX: room.endX - 96 },
    ];
    for (const seg of segs) {
      if (seg.maxX - seg.minX >= 150) {
        // Avoid placing directly over spawn point
        const center = (seg.minX + seg.maxX) / 2;
        if (Math.abs(center - spawn.x) > 190) {
          candidateSegments.push(seg);
        }
      }
    }
  }

  for (let i = 0; i < enemyCount; i++) {
    const seg = candidateSegments[i % candidateSegments.length];
    if (!seg) break;

    const jitter = ((i * 37) % 50) - 25;
    const minX = Math.max(seg.minX, seg.minX + 12);
    const maxX = Math.min(seg.maxX, seg.maxX - 12);
    const mid = Math.max(minX, Math.min(maxX, (minX + maxX) / 2 + jitter));

    // Nudge slightly if a ground terminal happens to share exact X center
    let safeX = mid;
    for (const zx of safeZones) {
      if (Math.abs(safeX - zx) < 90) {
        safeX = Math.max(minX, Math.min(maxX, zx + 110));
      }
    }

    const isHunter = level >= 4 && i % 2 === 1;
    enemies.push({
      x: Math.round(safeX),
      y: FLOOR_Y - 14,
      minX: Math.round(minX),
      maxX: Math.round(maxX),
      speed: Math.round(enemySpeed + (i % 3) * 8 + (isHunter ? 10 : 0)),
      chaseRange: chaseRange > 0 ? Math.round(chaseRange + (isHunter ? 25 : 0)) : 0,
      kind: isHunter ? 'hunter' : 'bug',
    });
  }

  return {
    level,
    name: theme.name,
    subtitle: theme.subtitle,
    accentHex: theme.accentHex,
    accentInt: theme.accentInt,
    skyTop: theme.skyTop,
    skyBottom: theme.skyBottom,
    hazardTint: theme.hazardTint,
    worldWidth,
    spawn,
    floorSpans,
    pits,
    floatingPlatforms,
    movingPlatforms,
    checkpoints,
    terminals,
    commitTerminal,
    portal,
    enemies,
    signs,
    alcoves,
    rooms,
  };
}

export const LEVELS = LEVEL_THEMES.map(buildLevel);

export function getLevelConfig(levelNumber) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, (Number(levelNumber) || 1) - 1));
  return LEVELS[idx];
}
