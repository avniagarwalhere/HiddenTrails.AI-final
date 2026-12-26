/**
 * Itinerary Routes
 * ------------------
 * POST /generate-itinerary  — Generate a new AI itinerary
 * POST /regenerate-itinerary — Regenerate an existing trip's itinerary
 */

import { Router } from "express";
import {
  handleGenerateItinerary,
  handleRegenerateItinerary,
} from "../controllers/itineraryController.js";

import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.post("/generate-itinerary", requireAuth, handleGenerateItinerary);
router.post("/regenerate-itinerary", requireAuth, handleRegenerateItinerary);

export default router;
