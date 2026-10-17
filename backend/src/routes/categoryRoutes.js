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
import { authenticateUserOrStaff } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllCategories);
router.get("/:slug", getCategoryBySlug);
router.post("/", authenticateUserOrStaff, createCategoryValidator, createCategory);
router.put("/:id", authenticateUserOrStaff, updateCategoryValidator, updateCategory);
router.delete("/:id", authenticateUserOrStaff, deleteCategoryValidator, deleteCategory);

export default router;
