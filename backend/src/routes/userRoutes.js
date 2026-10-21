import { Router } from "express";

import {
	updateUser,
	toggleUserStatus,
	getAllUsers,
	getUserById,
} from "../controllers/userController.js";
import {
	userIdValidator,
	updateUserStatusValidator,
	updateUserValidator,
} from "../validators/userValidator.js";
import { authenticateStaff } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticateStaff);

router.get("/", getAllUsers);
router.get("/:id", userIdValidator, getUserById);
router.patch("/:id/status", updateUserStatusValidator, toggleUserStatus);
router.put("/:id", updateUserValidator, updateUser);

export default router;
