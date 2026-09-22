import { Router } from "express";

import {
	register,
	login,
	googleAuth,
	getMe,
} from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import {
	registerValidator,
	loginValidator,
	googleValidator,
} from "../validators/authValidator.js";

const router = Router();

router.post("/register", registerValidator, register);
router.post("/login", loginValidator, login);
router.post("/google", googleValidator, googleAuth);
router.get("/me", authenticate, getMe);

export default router;
