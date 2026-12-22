# BUGBOUND Backend

Backend API for **BUGBOUND: The Last Commit**, built with Node.js, Express (ES Modules), CORS, and JSON file persistence.

## Installation

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` if you want to customize the port or CORS origins:

```bash
cp .env.example .env
```

Environment variables:

- `PORT` (default: `3001`)
- `CORS_ORIGIN` (optional comma-separated list; defaults to allowing `localhost` / `127.0.0.1` origins for Vite local dev/preview)

## Startup

Development (with Nodemon):

```bash
npm run dev
```

Production / normal start:

```bash
npm start
```

Base API URL: `http://localhost:3001/api`

## Data Storage

- `data/challenges.json` — canonical challenge data (includes private `correctOptionId` and `explanation`, stripped from `GET /api/challenges`).
- `data/leaderboard.json` — persistent leaderboard entries saved when sessions are completed.
- `data/sessions.json` — created automatically on first session to persist session state and recorded attempts across restarts.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check that the backend is running. |
| `GET` | `/api/challenges` | Return the 3 public challenges without answers or explanations. |
| `POST` | `/api/sessions` | Create a new player session (`{ "playerName": "PlayerOne" }`). |
| `POST` | `/api/sessions/:sessionId/attempts` | Submit an answer (`{ "challengeId": "syntax-01", "selectedOptionId": "b" }`). Scores are calculated server-side; duplicate attempts return `alreadyAttempted: true` and `awardedPoints: 0`. |
| `POST` | `/api/sessions/:sessionId/complete` | Complete a session, compute final score server-side, and save once to the leaderboard. |
| `GET` | `/api/leaderboard` | Return the top 10 scores sorted highest to lowest. |

## Scoring

- Three challenges (`syntax-01`, `logic-01`, `runtime-01`), each worth `100` points.
- Correct answer: `+100` points (once per challenge per session).
- Incorrect answer: `0` points.
- Maximum possible score: `300` points.

## Error Format

All errors return JSON:

```json
{
  "success": false,
  "message": "A clear explanation of the error."
}
```
