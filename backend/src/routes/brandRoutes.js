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
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllBrands);
router.get("/category/:categoryId", getBrandsByCategory);
router.get("/:slug", getBrandBySlug);
router.post("/", authenticate, createBrandValidator, createBrand);
router.put("/:id", authenticate, updateBrandValidator, updateBrand);
router.delete("/:id", authenticate, deleteBrandValidator, deleteBrand);

export default router;
