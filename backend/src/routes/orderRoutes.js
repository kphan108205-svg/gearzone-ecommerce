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
	authenticateUser,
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

router.get("/", authenticateUser, getOrders);
router.get("/:id", authenticateUser, orderIdValidator, getOrderById);
router.post("/", authenticateUser, createOrderValidator, createOrder);
router.patch("/:id/cancel", authenticateUser, orderIdValidator, cancelOrder);

export default router;
