import { Router } from "express";

import {
	register,
	login,
	googleAuth,
	getMe,
	getProfile,
	updateProfile,
	changePassword,
} from "../controllers/authController.js";
import { authenticateUser } from "../middlewares/authMiddleware.js";
import {
	registerValidator,
	loginValidator,
	googleValidator,
	updateProfileValidator,
	changePasswordValidator,
} from "../validators/authValidator.js";

const router = Router();

router.post("/register", registerValidator, register);
router.post("/login", loginValidator, login);
router.post("/google", googleValidator, googleAuth);
router.get("/me", authenticateUser, getMe);

router.get("/profile", authenticateUser, getProfile);
router.put("/profile", authenticateUser, updateProfileValidator, updateProfile);
router.put(
	"/change-password",
	authenticateUser,
	changePasswordValidator,
	changePassword,
);

export default router;
