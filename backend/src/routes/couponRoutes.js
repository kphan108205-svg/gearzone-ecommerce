import { Router } from "express";

import {
	createCoupon,
	updateCoupon,
	getAllCoupons,
	getCouponById,
	applyCoupon,
} from "../controllers/couponController.js";
import {
	createCouponValidator,
	updateCouponValidator,
	applyCouponValidator,
	couponIdValidator,
} from "../validators/couponValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/apply", authenticate, applyCouponValidator, applyCoupon);

router.get("/", authenticate, getAllCoupons);
router.get("/:id", authenticate, couponIdValidator, getCouponById);
router.post("/", authenticate, createCouponValidator, createCoupon);
router.put("/:id", authenticate, updateCouponValidator, updateCoupon);

export default router;
