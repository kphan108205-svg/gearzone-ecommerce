import { Router } from "express";

import {
	createCoupon,
	updateCoupon,
	deleteCoupon,
	getAllCoupons,
	getActiveCoupons,
	getCouponById,
	applyCoupon,
} from "../controllers/couponController.js";
import {
	createCouponValidator,
	updateCouponValidator,
	applyCouponValidator,
	couponIdValidator,
} from "../validators/couponValidator.js";
import {
	authenticateUser,
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/active", getActiveCoupons);
router.post("/apply", authenticateUser, applyCouponValidator, applyCoupon);

router.get(
	"/",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	getAllCoupons,
);
router.get(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	couponIdValidator,
	getCouponById,
);
router.post(
	"/",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	createCouponValidator,
	createCoupon,
);
router.put(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	updateCouponValidator,
	updateCoupon,
);
router.delete(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	couponIdValidator,
	deleteCoupon,
);

export default router;
