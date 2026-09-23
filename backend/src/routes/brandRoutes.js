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
} from "../validators/brandValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllBrands);
router.get("/:slug", getBrandBySlug);
router.get("/category/:categoryId", getBrandsByCategory);
router.post("/", authenticate, createBrandValidator, createBrand);
router.put("/:id", authenticate, updateBrandValidator, updateBrand);
router.delete("/:id", authenticate, deleteBrand);

export default router;
