import { Router } from "express";

import {
	createCategory,
	updateCategory,
	deleteCategory,
	getAllCategories,
	getCategoryBySlug,
} from "../controllers/categoryController.js";
import {
	createCategoryValidator,
	updateCategoryValidator,
	deleteCategoryValidator,
} from "../validators/categoryValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllCategories);
router.get("/:slug", getCategoryBySlug);
router.post("/", authenticate, createCategoryValidator, createCategory);
router.put("/:id", authenticate, updateCategoryValidator, updateCategory);
router.delete("/:id", authenticate, deleteCategoryValidator, deleteCategory);

export default router;
