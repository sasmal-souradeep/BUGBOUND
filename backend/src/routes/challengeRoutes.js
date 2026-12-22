import { Router } from "express";
import { getChallenges } from "../controllers/challengeController.js";

const router = Router();

router.get("/", getChallenges);

export default router;
