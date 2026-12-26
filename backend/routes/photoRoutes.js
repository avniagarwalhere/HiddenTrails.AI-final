/**
 * Photo Challenge Routes
 * ------------------------
 * POST /verify-photo           — Verify a photo (backwards compatible)
 * POST /photo/verify           — Verify a photo (new RESTful path)
 * GET  /photo-challenges/:userId — Get user's photo challenges
 */

import { Router } from "express";
import { handleVerifyPhoto } from "../controllers/photoController.js";
import { db } from "../config/firebase.js";

import { resetDemoChallenge } from "../services/rewardService.js";
import { requireAuth, requireSelf } from "../middleware/requireAuth.js";

const router = Router();

// Both paths point to the same handler for compatibility
router.post("/verify-photo", requireAuth, handleVerifyPhoto);
router.post("/photo/verify", requireAuth, handleVerifyPhoto);

// POST /photo-challenges/reset-demo — make the campus demo challenge playable again
router.post("/photo-challenges/reset-demo", requireAuth, async (req, res) => {
  try {
    const result = await resetDemoChallenge(req.userId, db);
    res.status(result.success ? 200 : 400).json(result);
  } catch (err) {
    console.error("❌ Reset demo error:", err);
    res.status(500).json({ error: "Failed to reset the demo challenge" });
  }
});

// GET /photo-challenges/:userId — fetch user's dynamic challenges from Firestore
router.get("/photo-challenges/:userId", requireAuth, requireSelf, async (req, res) => {
  try {
    const { userId } = req.params;
    const snapshot = await db.collection("photoChallenges")
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .get();

    const challenges = [];
    snapshot.forEach(doc => {
      // Completion records share this collection but have no name
      if (doc.data().name) challenges.push({ id: doc.id, ...doc.data() });
    });

    res.json({ challenges });
  } catch (err) {
    console.error("❌ Fetch challenges error:", err);
    // Fallback: try without ordering if index missing
    try {
      const snapshot = await db.collection("photoChallenges")
        .where("userId", "==", req.params.userId)
        .get();
      const challenges = [];
      snapshot.forEach(doc => {
        if (doc.data().name) challenges.push({ id: doc.id, ...doc.data() });
      });
      res.json({ challenges });
    } catch (err2) {
      res.status(500).json({ error: "Failed to fetch challenges", challenges: [] });
    }
  }
});
// DELETE /photo-challenges/:userId/:destination — delete all challenges for a user+destination
router.delete("/photo-challenges/:userId/:destination", requireAuth, requireSelf, async (req, res) => {
  try {
    const { userId, destination } = req.params;
    const decodedDestination = decodeURIComponent(destination);

    const snapshot = await db.collection("photoChallenges")
      .where("userId", "==", userId)
      .where("destination", "==", decodedDestination)
      .get();

    if (snapshot.empty) {
      return res.json({ deleted: 0, message: "No challenges found for this destination" });
    }

    const batch = db.batch();
    snapshot.forEach(doc => batch.delete(doc.ref));
    await batch.commit();

    console.log(`🗑️ Deleted ${snapshot.size} photo challenges for ${decodedDestination} (user: ${userId})`);
    res.json({ deleted: snapshot.size, message: `Deleted ${snapshot.size} challenges for ${decodedDestination}` });
  } catch (err) {
    console.error("❌ Delete challenges error:", err);
    res.status(500).json({ error: "Failed to delete challenges" });
  }
});

export default router;
