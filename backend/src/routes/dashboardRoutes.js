import { Router } from "express";

import { getDashboardStats } from "../controllers/dashboardController.js";
import { authenticateStaff } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticateStaff);

router.get("/stats", getDashboardStats);

export default router;
