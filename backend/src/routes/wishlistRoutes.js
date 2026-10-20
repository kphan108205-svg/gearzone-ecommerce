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
import { authenticateUser } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", authenticateUser, getWishlist);
router.post("/", authenticateUser, addToWishlistValidator, addToWishlist);
router.delete(
	"/:productId",
	authenticateUser,
	removeFromWishlistValidator,
	removeFromWishlist,
);

export default router;
