import express from "express";
import {
	authenticateUser,
	authenticateStaff,
} from "../middlewares/authMiddleware.js";
import {
	getMyNotifications,
	getMyUnreadCount,
	markAsRead,
	markAllAsRead,
	getAdminNotifications,
	getAdminUnreadCount,
	markAdminAsRead,
	markAllAdminAsRead,
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/unread-count", authenticateUser, getMyUnreadCount);
router.patch("/read-all", authenticateUser, markAllAsRead);
router.patch("/:id/read", authenticateUser, markAsRead);
router.get("/", authenticateUser, getMyNotifications);

router.get("/admin/unread-count", authenticateStaff, getAdminUnreadCount);
router.patch("/admin/read-all", authenticateStaff, markAllAdminAsRead);
router.patch("/admin/:id/read", authenticateStaff, markAdminAsRead);
router.get("/admin", authenticateStaff, getAdminNotifications);

export default router;
