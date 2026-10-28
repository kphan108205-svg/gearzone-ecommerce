import { Router } from "express";

import {
	createReview,
	updateReview,
	deleteReview,
	getProductReviews,
	checkReviewEligibility,
	getMyReviewedProducts,
	getAllReviewsAdmin,
	toggleReviewStatusAdmin,
	deleteReviewAdmin,
} from "../controllers/reviewController.js";
import {
	createReviewValidator,
	updateReviewValidator,
	reviewIdValidator,
	productIdParamValidator,
} from "../validators/reviewValidator.js";
import {
	authenticateUser,
	authenticateStaff,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/my-reviewed-products", authenticateUser, getMyReviewedProducts);
router.get(
	"/check-eligibility/:productId",
	authenticateUser,
	productIdParamValidator,
	checkReviewEligibility,
);
router.get("/product/:productId", productIdParamValidator, getProductReviews);
router.post("/", authenticateUser, createReviewValidator, createReview);
router.put("/:id", authenticateUser, updateReviewValidator, updateReview);
router.delete("/:id", authenticateUser, reviewIdValidator, deleteReview);

router.get("/admin/all", authenticateStaff, getAllReviewsAdmin);
router.patch(
	"/admin/:id/status",
	authenticateStaff,
	reviewIdValidator,
	toggleReviewStatusAdmin,
);
router.delete(
	"/admin/:id",
	authenticateStaff,
	reviewIdValidator,
	deleteReviewAdmin,
);

export default router;
