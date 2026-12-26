/**
 * Photo Challenge Controller
 */

import { verifyPhoto, VisionUnavailableError } from "../services/photoVerificationService.js";
import { validateGPSForChallenge, logGPSEntry } from "../services/gpsService.js";
import { awardPhotoPoints } from "../services/rewardService.js";
import { getDestinationImage } from "../services/imageService.js";
import { db } from "../config/firebase.js";
import { PHOTO_CHALLENGE } from "../config/constants.js";

const POI_COORDINATES = {
  tajmahal:     { latitude: 27.1751, longitude: 78.0421 },
  indiagate:    { latitude: 28.6129, longitude: 77.2295 },
  gateway:      { latitude: 18.9220, longitude: 72.8347 },
  hawamahal:    { latitude: 26.9239, longitude: 75.8267 },
  mysorepalace: { latitude: 12.3052, longitude: 76.6552 },
  goldentemple: { latitude: 31.6200, longitude: 74.8765 },
  // banasthali intentionally omitted — demo challenge skips GPS
};

export async function handleVerifyPhoto(req, res) {
  try {
    const {
      userImageBase64,
      challengeId,
      latitude,
      longitude,
      timestamp,
      mockLocationFlag,
      isGalleryUpload,
    } = req.body;
    const { userId } = req;

    const DEMO_MODE = challengeId === PHOTO_CHALLENGE.DEMO_ID;
    console.log(
      "📸 VERIFY PHOTO HIT — Challenge:", challengeId,
      "| Gallery:", !!isGalleryUpload,
      "| Demo:", DEMO_MODE
    );

    if (!userImageBase64) {
      return res.status(400).json({ error: "A photo is required" });
    }
    if (!challengeId || typeof challengeId !== "string" || challengeId.includes("/")) {
      return res.status(400).json({ error: "Challenge ID is required" });
    }

    // Name, points, place and reference photo come from the server, never from the
    // browser. Otherwise anyone could invent a challenge and pass it.
    let landmarkName = PHOTO_CHALLENGE.LANDMARK_NAMES[challengeId];
    let fullPoints = PHOTO_CHALLENGE.POINTS[challengeId];
    let poiCoords = POI_COORDINATES[challengeId] || null;
    let referenceImageUrl = PHOTO_CHALLENGE.REFERENCE_IMAGES[challengeId];

    if (!landmarkName) {
      // Challenges made from a trip live in Firestore
      const challenge = (await db.collection("photoChallenges").doc(challengeId).get()).data();
      if (!challenge?.name || challenge.userId !== userId) {
        return res.status(404).json({ error: "Challenge not found" });
      }
      landmarkName = challenge.name;
      fullPoints = challenge.points || 100;
      if (challenge.latitude && challenge.longitude) {
        poiCoords = { latitude: challenge.latitude, longitude: challenge.longitude };
      }
      // Same search the page uses for the card's photo
      referenceImageUrl = challenge.image || await getDestinationImage(
        `${challenge.name} ${challenge.destination || ""} landmark photography`
      );
    }

    // ── GPS Validation (skipped entirely for demo) ────────────────────────
    let gpsValidation = { valid: true, errors: [] };
    let userWasNearLocation = true;

    if (!DEMO_MODE && latitude && longitude) {
      if (poiCoords) {
        gpsValidation = await validateGPSForChallenge(
          {
            userId, poiId: challengeId, latitude, longitude,
            timestamp: timestamp || new Date().toISOString(),
            mockLocationFlag: mockLocationFlag || false,
          },
          poiCoords, db
        );
        await logGPSEntry(
          userId,
          { latitude, longitude, timestamp: timestamp || new Date().toISOString() },
          db
        );
        userWasNearLocation = gpsValidation.valid;
        if (!gpsValidation.valid) {
          console.log("⚠️ GPS failed (continuing to AI):", gpsValidation.errors);
        }
      } else {
        console.log(`ℹ️ No POI coords for '${challengeId}' — AI vision only`);
        await logGPSEntry(
          userId,
          { latitude, longitude, timestamp: timestamp || new Date().toISOString() },
          db
        );
      }
    }

    // ── AI Vision Verification ────────────────────────────────────────────
    // In demo mode the service will:
    //   • Use strict building-only prompt for demo live photos
    //   • Do fingerprint-based gallery check for demo gallery uploads
    const verificationResult = await verifyPhoto(
      userImageBase64,
      referenceImageUrl,
      landmarkName,
      !!isGalleryUpload,
      DEMO_MODE,
      PHOTO_CHALLENGE.DEMO_KNOWN_IMAGES
    );

    // ── Points Calculation ────────────────────────────────────────────────
    const matchValid    = verificationResult.landmarkMatchScore >= PHOTO_CHALLENGE.MIN_LANDMARK_MATCH_SCORE;
    const livenessValid = verificationResult.livenessScore     >= PHOTO_CHALLENGE.MIN_LIVENESS_SCORE;

    let points  = 0;
    let message = "";

    if (DEMO_MODE) {
      // ── DEMO: gallery upload ──────────────────────────────────────────
      if (isGalleryUpload) {
        if (verificationResult.demoGalleryMatch) {
          // Known building photo from gallery → give demo points (no liveness bonus)
          points  = fullPoints;
          message = `🎓 Campus verified via gallery! Demo challenge complete. (Gallery photos earn points in demo mode.)`;
          console.log("✅ Demo gallery: known building matched → points:", points);
        } else {
          points  = 0;
          message = `🏛️ Wrong photo! Only your saved photos of the dept building are accepted in demo mode.`;
          console.log("🛡️ Demo gallery: unknown image → 0 pts");
        }

      // ── DEMO: live photo ──────────────────────────────────────────────
      } else {
        if (matchValid) {
          points  = fullPoints;
          message = `🎓 Building detected! Demo challenge complete. Welcome to Banasthali Vidyapeeth! ${verificationResult.reason || ""}`;
          console.log("✅ Demo live: building matched → points:", points);
        } else {
          points  = 0;
          message = verificationResult.reason
            ? `🚫 ${verificationResult.reason}`
            : `🚫 That doesn't look like the dept building. Point your camera at the building facade (not a person or room).`;
          console.log("🛡️ Demo live: no building detected → 0 pts. Reason:", verificationResult.reason);
        }
      }

    } else {
      // ── REGULAR challenge logic (unchanged) ──────────────────────────
      if (matchValid && livenessValid && !isGalleryUpload) {
        if (!userWasNearLocation && latitude && longitude) {
          points  = PHOTO_CHALLENGE.PARTIAL_MATCH_POINTS || 30;
          message = `📍 Photo verified but you're not at ${landmarkName}! Visit in person for full points.`;
          console.log("🛡️ Anti-exploit: GPS mismatch — partial points only");
        } else {
          points  = fullPoints;
          message = `🎉 Amazing! Your live photo of ${landmarkName} is verified! ${verificationResult.reason || ""}`;
        }
      } else if (isGalleryUpload && matchValid) {
        points  = 0;
        message = `📸 Nice try! We detected this is a gallery image of ${landmarkName}. Visit in person to earn points!`;
        console.log("🛡️ Anti-exploit: gallery upload — 0 pts, challenge incomplete");
      } else if (matchValid && !livenessValid) {
        points  = 0;
        message = `🖼️ This looks like a downloaded photo of ${landmarkName}. Take a live photo to earn points!`;
        console.log("🛡️ Anti-exploit: low liveness — 0 pts");
      } else {
        points  = 0;
        message = `😕 Your photo doesn't match ${landmarkName}. Try again from a better angle!`;
      }
    }

    // ── Award Points ──────────────────────────────────────────────────────
    let rewardResult = null;
    if (points > 0) {
      rewardResult = await awardPhotoPoints(userId, challengeId, points, verificationResult, db);
      if (rewardResult.alreadyCompleted) {
        points  = 0;
        message = `You've already completed ${landmarkName}, so no extra points this time.`;
      }
    }

    console.log(
      `✅ Result — Match: ${matchValid} (${verificationResult.landmarkMatchScore}),`,
      `Live: ${livenessValid} (${verificationResult.livenessScore}),`,
      `Points: ${points}, Demo: ${DEMO_MODE}`
    );

    res.json({
      match: matchValid,
      liveness: livenessValid,
      landmarkMatchScore: verificationResult.landmarkMatchScore,
      livenessScore: verificationResult.livenessScore,
      confidence: verificationResult.confidence,
      reason: verificationResult.reason,
      points,
      message,
      challengeId,
      totalPoints: rewardResult?.totalPoints ?? null,
      level: rewardResult?.level || null,
      demo: DEMO_MODE,
    });

  } catch (error) {
    if (error instanceof VisionUnavailableError) {
      return res.status(503).json({ error: error.message });
    }
    console.error("❌ Photo verification error:", error);
    res.status(500).json({ error: "Photo verification failed", details: error.message });
  }
}