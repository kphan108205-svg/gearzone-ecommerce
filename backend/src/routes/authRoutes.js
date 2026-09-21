import { Router } from "express";

import { register, login, googleAuth } from "../controllers/authController.js";
import {
	registerValidator,
	loginValidator,
	googleValidator,
} from "../validators/authValidator.js";

const router = Router();

router.post("/register", registerValidator, register);
router.post("/login", loginValidator, login);
router.post("/google", googleValidator, googleAuth);

export default router;
