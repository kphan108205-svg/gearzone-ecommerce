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
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getAllSuppliers);
router.get("/:id", authenticate, supplierIdValidator, getSupplierById);
router.post("/", authenticate, createSupplierValidator, createSupplier);
router.put("/:id", authenticate, updateSupplierValidator, updateSupplier);
router.delete("/:id", authenticate, supplierIdValidator, deleteSupplier);

export default router;
