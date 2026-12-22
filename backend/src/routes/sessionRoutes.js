import { Router } from "express";
import {
  completeSession,
  createSession,
  submitAttempt
} from "../controllers/sessionController.js";

const router = Router();

router.post("/", createSession);
router.post("/:sessionId/attempts", submitAttempt);
router.post("/:sessionId/complete", completeSession);

export default router;
