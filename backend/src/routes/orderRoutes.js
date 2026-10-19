import { Router } from "express";

import {
	createOrder,
	updateOrderStatusAdmin,
	cancelOrder,
	getOrders,
	getOrderById,
	getAllOrdersAdmin,
	getOrderByIdAdmin,
} from "../controllers/orderController.js";
import {
	createOrderValidator,
	updateOrderStatusValidator,
	orderIdValidator,
} from "../validators/orderValidator.js";
import {
	authenticate,
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get(
	"/admin/all",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	getAllOrdersAdmin,
);
router.get(
	"/admin/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	orderIdValidator,
	getOrderByIdAdmin,
);
router.patch(
	"/admin/:id/status",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	updateOrderStatusValidator,
	updateOrderStatusAdmin,
);

router.get("/", authenticate, getOrders);
router.get("/:id", authenticate, orderIdValidator, getOrderById);
router.post("/", authenticate, createOrderValidator, createOrder);
router.patch("/:id/cancel", authenticate, orderIdValidator, cancelOrder);

export default router;
