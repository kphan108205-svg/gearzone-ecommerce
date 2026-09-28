import { Router } from "express";

import {
	createOrder,
	getOrders,
	getOrderById,
	cancelOrder,
} from "../controllers/orderController.js";
import {
	createOrderValidator,
	cancelOrderValidator,
} from "../validators/orderValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getOrders);
router.get("/:id", authenticate, getOrderById);
router.post("/", authenticate, createOrderValidator, createOrder);
router.patch("/:id/cancel", authenticate, cancelOrderValidator, cancelOrder);

export default router;
