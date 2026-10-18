import { Router } from "express";

import {
	createBrand,
	updateBrand,
	deleteBrand,
	getAllBrands,
	getBrandBySlug,
	getBrandsByCategory,
} from "../controllers/brandController.js";
import {
	createBrandValidator,
	updateBrandValidator,
	deleteBrandValidator,
} from "../validators/brandValidator.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllBrands);
router.get("/category/:categoryId", getBrandsByCategory);
router.get("/:slug", getBrandBySlug);
router.post(
	"/",
	authenticateStaff,
	authorizeRoles("admin"),
	createBrandValidator,
	createBrand,
);
router.put(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	updateBrandValidator,
	updateBrand,
);
router.delete(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	deleteBrandValidator,
	deleteBrand,
);

export default router;
