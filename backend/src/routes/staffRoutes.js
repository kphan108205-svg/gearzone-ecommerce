import { Router } from "express";

import {
	createStaff,
	updateStaff,
	deleteStaff,
	getAllStaffs,
	getStaffById,
	login,
	getMe,
	getRoles,
} from "../controllers/staffController.js";
import {
	createStaffValidator,
	updateStaffValidator,
	staffIdValidator,
	staffLoginValidator,
} from "../validators/staffValidator.js";
import {
	authenticateStaff,
	authorizeRoles,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/login", staffLoginValidator, login);

router.get("/me", authenticateStaff, getMe);
router.get("/roles", authenticateStaff, authorizeRoles("admin"), getRoles);
router.get("/", authenticateStaff, authorizeRoles("admin"), getAllStaffs);
router.get(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	staffIdValidator,
	getStaffById,
);
router.post(
	"/",
	authenticateStaff,
	authorizeRoles("admin"),
	createStaffValidator,
	createStaff,
);
router.put(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	updateStaffValidator,
	updateStaff,
);
router.delete(
	"/:id",
	authenticateStaff,
	authorizeRoles("admin"),
	staffIdValidator,
	deleteStaff,
);

export default router;
