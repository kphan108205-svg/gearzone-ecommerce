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
} from "../validators/categoryValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllCategories);
router.get("/:slug", getCategoryBySlug);
router.post("/", authenticate, createCategoryValidator, createCategory);
router.put("/:id", authenticate, updateCategoryValidator, updateCategory);
router.delete("/:id", authenticate, deleteCategory);

export default router;
