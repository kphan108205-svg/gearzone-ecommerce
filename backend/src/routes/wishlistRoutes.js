import { Router } from "express";

import {
	addToWishlist,
	removeFromWishlist,
	getWishlist,
} from "../controllers/wishlistController.js";
import {
	addToWishlistValidator,
	removeFromWishlistValidator,
} from "../validators/wishlistValidator.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticate, getWishlist);
router.post("/", authenticate, addToWishlistValidator, addToWishlist);
router.delete(
	"/:productId",
	authenticate,
	removeFromWishlistValidator,
	removeFromWishlist,
);

export default router;
