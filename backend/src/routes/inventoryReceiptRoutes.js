import { Router } from "express";

import {
	createInventoryReceipt,
	getAllInventoryReceipts,
	getInventoryReceiptById,
	cancelInventoryReceipt,
} from "../controllers/inventoryReceiptController.js";
import {
	createInventoryReceiptValidator,
	inventoryReceiptIdValidator,
} from "../validators/inventoryReceiptValidator.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticateStaff, authorizeRoles("admin", "manager"));

router.get("/", getAllInventoryReceipts);
router.get("/:id", inventoryReceiptIdValidator, getInventoryReceiptById);
router.post("/", createInventoryReceiptValidator, createInventoryReceipt);
router.patch(
	"/:id/cancel",
	inventoryReceiptIdValidator,
	cancelInventoryReceipt,
);

export default router;
