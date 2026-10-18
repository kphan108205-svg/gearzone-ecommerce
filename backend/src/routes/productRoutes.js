import { Router } from "express";

import {
	createProduct,
	updateProduct,
	deleteProduct,
	getAllProducts,
	getProductBySlug,
} from "../controllers/productController.js";
import {
	createProductValidator,
	updateProductValidator,
	deleteProductValidator,
} from "../validators/productValidator.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllProducts);
router.get("/:slug", getProductBySlug);
router.post(
	"/",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	createProductValidator,
	createProduct,
);
router.put(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin", "staff"),
	updateProductValidator,
	updateProduct,
);
router.delete(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	deleteProductValidator,
	deleteProduct,
);

export default router;
