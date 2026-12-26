/**
 * Reward Service
 * ----------------
 * Manages reward points: awarding, cap enforcement, level updates.
 * Supports both photo challenge rewards and trip-based rewards.
 */

import {
  calculateRewardPoints,
  checkDailyCap,
  checkMonthlyCap,
} from "../utils/rewardCalculator.js";
import { getLevel, calculateProgress } from "../utils/levelCalculator.js";
import { validateTrip } from "./gpsService.js";
import { PHOTO_CHALLENGE } from "../config/constants.js";

/**
 * Award points for a successful photo challenge completion.
 * Updates user's total points, level, and logs the reward history.
 *
 * @param {string} userId
 * @param {string} challengeId - e.g., "tajmahal", "indiagate"
 * @param {number} points      - Points to award
 * @param {{ landmarkMatchScore: number, livenessScore: number }} verificationResult
 * @param {admin.firestore.Firestore} db
 * @returns {Promise<{ success: boolean, totalPoints: number, level: object }>}
 */
export async function awardPhotoPoints(
  userId,
  challengeId,
  points,
  verificationResult,
  db
) {
  const userRef = db.collection("users").doc(userId);
  const challengeRef = db.collection("photoChallenges").doc(challengeId);

  // One transaction, so a challenge can only ever be paid once
  const result = await db.runTransaction(async (tx) => {
    const [userDoc, challengeDoc] = await Promise.all([tx.get(userRef), tx.get(challengeRef)]);
    const user = userDoc.data() || {};
    const completed = user.completedChallenges || [];
    const currentPoints = user.rewardPoints || 0;

    if (completed.includes(challengeId)) {
      return { alreadyCompleted: true, totalPoints: currentPoints, level: getLevel(currentPoints) };
    }

    const newTotal = currentPoints + points;
    const newLevel = getLevel(newTotal);
    const now = new Date();

    tx.set(
      userRef,
      {
        rewardPoints: newTotal,
        completedChallenges: [...completed, challengeId],
        level: newLevel.name,
        levelNumber: newLevel.level,
        updatedAt: now,
      },
      { merge: true }
    );
    if (challengeDoc.exists) tx.update(challengeRef, { completed: true });
    tx.set(db.collection("photoChallenges").doc(), {
      userId,
      challengeId,
      pointsAwarded: points,
      landmarkMatchScore: verificationResult.landmarkMatchScore,
      livenessScore: verificationResult.livenessScore,
      completedAt: now,
    });
    tx.set(userRef.collection("rewardHistory").doc(), {
      type: "photo_challenge",
      challengeId,
      points,
      claimedAt: now,
    });

    return { alreadyCompleted: false, totalPoints: newTotal, level: newLevel };
  });

  console.log(
    result.alreadyCompleted
      ? `ℹ️ ${userId} already completed ${challengeId}, no points added`
      : `✅ Photo reward: +${points} pts for ${userId} (${challengeId}) → Total: ${result.totalPoints}`
  );

  return { success: true, ...result };
}

/**
 * Make the campus demo challenge playable again and take its points back.
 * Refused once those points are spent, or resetting would give endless free points.
 */
export async function resetDemoChallenge(userId, db) {
  const userRef = db.collection("users").doc(userId);
  const { DEMO_ID, POINTS } = PHOTO_CHALLENGE;

  return db.runTransaction(async (tx) => {
    const user = (await tx.get(userRef)).data() || {};
    const completed = user.completedChallenges || [];
    const newTotal = (user.rewardPoints || 0) - POINTS[DEMO_ID];

    if (!completed.includes(DEMO_ID)) {
      return { success: false, error: "The demo challenge is not completed yet, so there is nothing to reset." };
    }
    if (newTotal < 0) {
      return { success: false, error: `You need ${POINTS[DEMO_ID]} points to reset the demo, because it takes back the points it gave you.` };
    }

    const level = getLevel(newTotal);
    tx.update(userRef, {
      rewardPoints: newTotal,
      completedChallenges: completed.filter((id) => id !== DEMO_ID),
      level: level.name,
      levelNumber: level.level,
      updatedAt: new Date(),
    });
    return { success: true, totalPoints: newTotal };
  });
}

/**
 * Award points for a validated real-world trip.
 * Validates the trip, checks caps, calculates points, and updates the user.
 *
 * @param {string} userId
 * @param {{ gpsPoints: Array, visitedPOIs: Array }} tripData
 * @param {admin.firestore.Firestore} db
 * @returns {Promise<{ success: boolean, points: number, totalPoints: number, level: object, errors?: string[] }>}
 */
export async function awardTripReward(userId, tripData, db) {
  // Step 1: Validate the trip meets minimum criteria
  const tripValidation = validateTrip(tripData);
  if (!tripValidation.valid) {
    return {
      success: false,
      points: 0,
      errors: tripValidation.errors,
    };
  }

  // Step 2: Check daily cap
  const dailyCheck = await checkDailyCap(userId, db);
  if (!dailyCheck.allowed) {
    return {
      success: false,
      points: 0,
      errors: [dailyCheck.reason],
    };
  }

  // Step 3: Check monthly cap
  const monthlyCheck = await checkMonthlyCap(userId, db);
  if (!monthlyCheck.allowed) {
    return {
      success: false,
      points: 0,
      errors: [monthlyCheck.reason],
    };
  }

  // Step 4: Calculate reward points (capped at daily maximum remaining)
  let points = calculateRewardPoints(tripValidation.stats.totalDistanceKm);
  const dailyRemaining = 200 - dailyCheck.todayPoints;
  const monthlyRemaining = 1000 - monthlyCheck.monthPoints;
  points = Math.min(points, dailyRemaining, monthlyRemaining);

  if (points <= 0) {
    return {
      success: false,
      points: 0,
      errors: ["Points cap reached for the current period"],
    };
  }

  // Step 5: Update user's total points and level
  const userRef = db.collection("users").doc(userId);
  const userDoc = await userRef.get();

  let currentPoints = 0;
  if (userDoc.exists) {
    currentPoints = userDoc.data().rewardPoints || 0;
  }

  const newTotal = currentPoints + points;
  const newLevel = getLevel(newTotal);

  await userRef.set(
    {
      rewardPoints: newTotal,
      level: newLevel.name,
      levelNumber: newLevel.level,
      updatedAt: new Date(),
    },
    { merge: true }
  );

  // Step 6: Log reward history
  await userRef.collection("rewardHistory").add({
    type: "trip_reward",
    points,
    tripStats: tripValidation.stats,
    claimedAt: new Date(),
  });

  console.log(
    `✅ Trip reward: +${points} pts for ${userId} → Total: ${newTotal}`
  );

  return {
    success: true,
    points,
    totalPoints: newTotal,
    level: newLevel,
    tripStats: tripValidation.stats,
  };
}

/**
 * Get the current reward status for a user.
 *
 * @param {string} userId
 * @param {admin.firestore.Firestore} db
 * @returns {Promise<{ points: number, level: object, progress: object, completedChallenges: string[] }>}
 */
export async function getUserRewards(userId, db) {
  const userDoc = await db.collection("users").doc(userId).get();

  let points = 0;
  if (userDoc.exists) {
    points = userDoc.data().rewardPoints || 0;
  }

  const level = getLevel(points);
  const progress = calculateProgress(points);

  // Get list of completed photo challenges
  const challengeSnap = await db
    .collection("photoChallenges")
    .where("userId", "==", userId)
    .get();

  const completedChallenges = [];
  challengeSnap.forEach((doc) => {
    if (doc.data().challengeId) completedChallenges.push(doc.data().challengeId);
  });

  return {
    points,
    level,
    progress,
    completedChallenges,
  };
}
