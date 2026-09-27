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
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", getAllProducts);
router.get("/:slug", getProductBySlug);
router.post("/", authenticate, createProductValidator, createProduct);
router.put("/:id", authenticate, updateProductValidator, updateProduct);
router.delete("/:id", authenticate, deleteProductValidator, deleteProduct);

export default router;
