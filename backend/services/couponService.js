/**
 * Coupon Service
 * ----------------
 * Coupons are bought with reward points. Only the server changes points or coupons.
 */

import { COUPON_STORE } from "../config/constants.js";
import { getLevel } from "../utils/levelCalculator.js";

/** Every coupon in the store. */
export function getAvailableCoupons() {
  return COUPON_STORE;
}

/** Spend points on a coupon. One transaction, so points can't be spent twice. */
export async function redeemCoupon(userId, couponCode, db) {
  const coupon = COUPON_STORE.find((c) => c.code === couponCode);
  if (!coupon) return { success: false, error: "Coupon not found" };

  const userRef = db.collection("users").doc(userId);

  return db.runTransaction(async (tx) => {
    const user = (await tx.get(userRef)).data() || {};
    const points = user.rewardPoints || 0;
    const owned = user.coupons || [];

    if (owned.some((c) => c.code === couponCode)) {
      return { success: false, error: "You have already redeemed this coupon" };
    }
    if (points < coupon.at) {
      return { success: false, error: `This coupon unlocks at ${coupon.at} points (you have ${points})` };
    }

    const remainingPoints = points - coupon.cost;
    const level = getLevel(remainingPoints);
    tx.set(
      userRef,
      {
        rewardPoints: remainingPoints,
        level: level.name,
        levelNumber: level.level,
        coupons: [...owned, coupon],
        updatedAt: new Date(),
      },
      { merge: true }
    );
    return { success: true, coupon, deductedPoints: coupon.cost, remainingPoints };
  });
}

/** Coupons this user has redeemed. */
export async function getUserCoupons(userId, db) {
  return (await db.collection("users").doc(userId).get()).data()?.coupons || [];
}
