import { Router } from "express";

import {
	createSupplier,
	updateSupplier,
	deleteSupplier,
	getAllSuppliers,
	getSupplierById,
} from "../controllers/supplierController.js";
import {
	createSupplierValidator,
	updateSupplierValidator,
	supplierIdValidator,
} from "../validators/supplierValidator.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get(
	"/",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	getAllSuppliers,
);
router.get(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	supplierIdValidator,
	getSupplierById,
);
router.post(
	"/",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	createSupplierValidator,
	createSupplier,
);
router.put(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	updateSupplierValidator,
	updateSupplier,
);
router.delete(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	supplierIdValidator,
	deleteSupplier,
);

export default router;
