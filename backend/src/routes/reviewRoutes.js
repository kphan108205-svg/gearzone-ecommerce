import { Router } from "express";

import {
	createReview,
	updateReview,
	deleteReview,
	getProductReviews,
} from "../controllers/reviewController.js";
import {
	createReviewValidator,
	updateReviewValidator,
	reviewIdValidator,
	productIdParamValidator,
} from "../validators/reviewValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/product/:productId", productIdParamValidator, getProductReviews);
router.post("/", authenticate, createReviewValidator, createReview);
router.put("/:id", authenticate, updateReviewValidator, updateReview);
router.delete("/:id", authenticate, reviewIdValidator, deleteReview);

export default router;
