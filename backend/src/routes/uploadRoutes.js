import { Router } from "express";

import {
	uploadSingleImage,
	uploadMultipleImages,
} from "../controllers/uploadController.js";
import { upload } from "../middlewares/uploadMiddleware.js";
import { authenticateUserOrStaff } from "../middlewares/authMiddleware.js";

const router = Router();

router.post(
	"/single",
	authenticateUserOrStaff,
	upload.single("image"),
	uploadSingleImage,
);
router.post(
	"/multiple",
	authenticateUserOrStaff,
	upload.array("images", 10),
	uploadMultipleImages,
);

export default router;
