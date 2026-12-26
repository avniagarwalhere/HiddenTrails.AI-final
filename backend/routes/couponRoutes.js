/**
 * Coupon Routes
 * ---------------
 * GET  /coupons          — Get available or user-specific coupons
 * POST /coupon/redeem    — Redeem a coupon code
 */

import { Router } from "express";
import {
  handleGetCoupons,
  handleRedeemCoupon,
} from "../controllers/couponController.js";

import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.get("/coupons", requireAuth, handleGetCoupons);
router.post("/coupon/redeem", requireAuth, handleRedeemCoupon);

export default router;
