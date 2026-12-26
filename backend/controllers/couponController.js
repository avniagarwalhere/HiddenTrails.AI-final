/**
 * Coupon Controller
 * -------------------
 * Handles HTTP request/response for coupon operations.
 */

import {
  getAvailableCoupons,
  redeemCoupon,
  getUserCoupons,
} from "../services/couponService.js";
import { db } from "../config/firebase.js";

/**
 * GET /coupons
 *
 * Returns all available (unredeemed, non-expired) coupons.
 * Optionally filters by userId to return user-specific coupons.
 */

export async function handleGetCoupons(req, res) {
  try {
    // ?mine=1 returns the coupons this user has redeemed
    const coupons = req.query.mine
      ? await getUserCoupons(req.userId, db)
      : getAvailableCoupons();
    res.json({ coupons });
  } catch (error) {
    console.error("❌ Get coupons error:", error);
    res.status(500).json({ error: "Failed to retrieve coupons" });
  }
}

/**
 * POST /coupon/redeem
 *
 * Redeems a coupon code for the authenticated user.
 * Deducts points and marks the coupon as used.
 *
 * Expected body:
 * {
 *   userId: string,
 *   couponCode: string
 * }
 */

export async function handleRedeemCoupon(req, res) {
  try {
    const { couponCode } = req.body;

    if (!couponCode) {
      return res.status(400).json({ error: "Coupon code is required" });
    }

    const result = await redeemCoupon(req.userId, couponCode, db);

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error("❌ Redeem coupon error:", error);
    res.status(500).json({ error: "Failed to redeem coupon" });
  }
}