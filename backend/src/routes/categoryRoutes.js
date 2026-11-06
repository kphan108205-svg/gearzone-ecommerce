import { Router } from "express";

import {
	createCategory,
	updateCategory,
	deleteCategory,
	getAllCategories,
	getCategoryBySlug,
	getCategorySpecifications,
} from "../controllers/categoryController.js";
import {
	createCategoryValidator,
	updateCategoryValidator,
	deleteCategoryValidator,
} from "../validators/categoryValidator.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllCategories);
router.get("/:idOrSlug/specifications", getCategorySpecifications);
router.get("/:slug", getCategoryBySlug);
router.post(
	"/",
	authenticateStaff,
	authorizeRoles("admin"),
	createCategoryValidator,
	createCategory,
);
router.put(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	updateCategoryValidator,
	updateCategory,
);
router.delete(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	deleteCategoryValidator,
	deleteCategory,
);

export default router;
