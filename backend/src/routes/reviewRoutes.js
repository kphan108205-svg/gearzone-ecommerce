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
import { authenticateUser } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/product/:productId", productIdParamValidator, getProductReviews);
router.post("/", authenticateUser, createReviewValidator, createReview);
router.put("/:id", authenticateUser, updateReviewValidator, updateReview);
router.delete("/:id", authenticateUser, reviewIdValidator, deleteReview);

export default router;
