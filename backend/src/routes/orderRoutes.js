import { Router } from "express";

import {
	createOrder,
	getOrders,
	getOrderById,
	cancelOrder,
} from "../controllers/orderController.js";
import {
	createOrderValidator,
	orderIdValidator,
} from "../validators/orderValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getOrders);
router.get("/:id", authenticate, orderIdValidator, getOrderById);
router.post("/", authenticate, createOrderValidator, createOrder);
router.patch("/:id/cancel", authenticate, orderIdValidator, cancelOrder);

export default router;
