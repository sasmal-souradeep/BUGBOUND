# BUGBOUND: The Last Commit — Frontend

2D pixel-art cyberpunk debugging adventure game built with **React**, **Vite**, **Tailwind CSS**, **Phaser 3**, and **Lucide React**.

> "One bug. A thousand errors. One developer against the machine."

## Features

- Playable 2D pixel-art cyberpunk dungeon powered by Phaser 3 with crisp procedural sprites, parallax server-tower backgrounds, animated player physics (coyote time + jump buffering), moving data bridges, firewall hazards, checkpoints, laser gates, and an exit restoration core portal.
- Three sequential debugging terminals matching the backend contract:
  1. `syntax-01` — Syntax error
  2. `logic-01` — Logical error
  3. `runtime-01` — Runtime error
- Procedural Web Audio API cyberpunk chiptune music & SFX with mute/unmute toggle (starts only after user gesture).
- Full backend integration via `src/services/api.js` (no hardcoded challenge questions, options, answers, or local point awarding).
- Keyboard-accessible debugging terminal (`↑`/`↓` or `1`–`3`, `Enter`, `Esc`).
- Complete flow: Main Menu → Session Creation → Dungeon Gameplay → Debug Terminals → Session Completion → Victory Screen → Leaderboard.
- Graceful backend-offline warnings, API error banners, pause menu, and kernel-panic checkpoint reboot.

## Prerequisites

- **Node.js** 18+
- **npm** 9+
- Running BUGBOUND backend server (default: `http://localhost:3001/api`)

## Installation

```bash
cd frontend
npm install
```

## Environment Variables

Copy `.env.example` to `.env` and adjust the backend URL if needed:

```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:3001/api
```

## Running the Frontend

```bash
npm run dev
```

Vite serves the app on its default port (`http://localhost:5173`).

## Production Build

```bash
npm run build
npm run preview
```

## Controls

| Key | Action |
| --- | --- |
| `A` / `Left Arrow` | Move left |
| `D` / `Right Arrow` | Move right |
| `Space` / `W` / `Up Arrow` | Jump |
| `E` | Interact with nearby terminal |
| `ESC` | Pause / Resume (or close modal) |
| `↑` / `↓` or `1`–`3` | Select option in debug terminal |
| `Enter` | Submit answer / continue in debug terminal |

## API Contract Used

All requests go through `src/services/api.js`:

- `GET /api/health` — Backend connectivity check
- `GET /api/challenges` — Fetch all three challenges
- `POST /api/sessions` — Create a player session
- `POST /api/sessions/:sessionId/attempts` — Submit a challenge answer
- `POST /api/sessions/:sessionId/complete` — Finalize session and get verified score
- `GET /api/leaderboard` — Fetch global leaderboard rankings

## Project Structure

```text
frontend/
├── public/assets/
│   ├── sprites/
│   ├── tiles/
│   ├── backgrounds/
│   └── audio/
├── src/
│   ├── components/
│   │   ├── MainMenu.jsx
│   │   ├── GameHUD.jsx
│   │   ├── DebugTerminal.jsx
│   │   ├── PauseMenu.jsx
│   │   ├── GameOver.jsx
│   │   ├── VictoryScreen.jsx
│   │   └── LeaderboardModal.jsx
│   ├── game/
│   │   ├── config.js
│   │   ├── scenes/
│   │   │   ├── BootScene.js
│   │   │   └── DungeonScene.js
│   │   └── systems/
│   │       ├── audioManager.js
│   │       └── challengeManager.js
│   ├── services/
│   │   └── api.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```
