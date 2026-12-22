import "dotenv/config";
import cors from "cors";
import express from "express";
import challengeRoutes from "./src/routes/challengeRoutes.js";
import leaderboardRoutes from "./src/routes/leaderboardRoutes.js";
import sessionRoutes from "./src/routes/sessionRoutes.js";
import { StorageError } from "./src/utils/fileStorage.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const configuredOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  : null;

const localhostOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }

      if (configuredOrigins && configuredOrigins.length > 0) {
        if (configuredOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
      }

      if (localhostOriginPattern.test(origin)) {
        return callback(null, true);
      }

      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
  })
);

app.use(express.json());

// Friendly root API index so GET /api or GET /api/ never hits a confusing 404
app.get("/api", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "BUGBOUND backend API is running",
    endpoints: [
      "GET /api/health",
      "GET /api/challenges",
      "POST /api/sessions",
      "POST /api/sessions/:sessionId/attempts",
      "POST /api/sessions/:sessionId/commit-level",
      "POST /api/sessions/:sessionId/complete",
      "GET /api/leaderboard"
    ]
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "BUGBOUND backend is running"
  });
});

app.use("/api/challenges", challengeRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/leaderboard", leaderboardRoutes);

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body."
    });
  }

  if (err?.message?.startsWith("Origin not allowed by CORS:")) {
    return res.status(403).json({
      success: false,
      message: err.message
    });
  }

  if (err instanceof StorageError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message
    });
  }

  console.error("Unexpected server error:", err);
  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred."
  });
});

app.listen(PORT, () => {
  console.log(`BUGBOUND backend listening on http://localhost:${PORT}`);
});
