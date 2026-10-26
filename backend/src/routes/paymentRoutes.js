import { Router } from "express";

import paymentController from "../controllers/paymentController.js";
import { authenticateUser } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/payos-webhook", paymentController.handlePayosWebhook);

router.get(
	"/order/:orderId/status",
	authenticateUser,
	paymentController.getPaymentStatus,
);

export default router;
