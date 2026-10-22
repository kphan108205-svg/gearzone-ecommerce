import { Router } from "express";

import {
	getPaymentMethods,
	getAllPaymentMethodsAdmin,
} from "../controllers/paymentMethodController.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getPaymentMethods);
router.get(
	"/admin/all",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	getAllPaymentMethodsAdmin,
);

export default router;
