import { Router } from "express";

import {
	handlePayosWebhook,
	getPaymentStatus,
} from "../controllers/paymentController.js";
import { authenticateUser } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/payos-webhook", handlePayosWebhook);

router.get("/order/:orderId/status", authenticateUser, getPaymentStatus);

export default router;
