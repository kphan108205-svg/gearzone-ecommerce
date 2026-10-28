import pool from "../config/database.js";
import { getIO } from "../socket/index.js";

class NotificationService {
	async createNotification({
		userId = null,
		staffId = null,
		targetType = "user",
		title,
		content,
		type = "system",
		link = null,
	}) {
		const [result] = await pool.execute(
			`
				INSERT INTO notifications (user_id, staff_id, target_type, title, content, type, link, is_read, created_at, updated_at)
				VALUES (?, ?, ?, ?, ?, ?, ?, 0, NOW(), NOW())
			`,
			[userId, staffId, targetType, title, content, type, link],
		);

		const notificationId = result.insertId;

		const [[notification]] = await pool.execute(
			"SELECT id, user_id, staff_id, target_type, title, content, type, link, is_read, created_at, updated_at FROM notifications WHERE id = ?",
			[notificationId],
		);

		try {
			const io = getIO();
			if (targetType === "admin") {
				io.to("staff_room").emit("new_notification", notification);
			} else if (targetType === "user" && userId) {
				io.to(`user_${userId}`).emit("new_notification", notification);
			}
		} catch (error) {
			console.warn("[NotificationService] Socket emit warning:", error.message);
		}

		return notification;
	}

	async getUserNotifications(userId, { page = 1, limit = 20 } = {}) {
		const p = Math.max(1, Number(page) || 1);
		const l = Math.max(1, Math.min(100, Number(limit) || 20));
		const offset = (p - 1) * l;

		const [notifications] = await pool.execute(
			`
				SELECT id, user_id, title, content, type, link, is_read, created_at
				FROM notifications
				WHERE user_id = ?
				ORDER BY created_at DESC
				LIMIT ? OFFSET ?
			`,
			[userId, l, offset],
		);

		const [[{ total }]] = await pool.execute(
			"SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?",
			[userId],
		);

		const [[{ unreadCount }]] = await pool.execute(
			"SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND is_read = 0",
			[userId],
		);

		return {
			notifications,
			total,
			unreadCount,
			page: p,
			limit: l,
			totalPages: Math.ceil(total / l),
		};
	}

	async getAdminNotifications({ page = 1, limit = 20 } = {}) {
		const p = Math.max(1, Number(page) || 1);
		const l = Math.max(1, Math.min(100, Number(limit) || 20));
		const offset = (p - 1) * l;

		const [notifications] = await pool.execute(
			`
				SELECT id, staff_id, target_type, title, content, type, link, is_read, created_at
				FROM notifications
				WHERE target_type = 'admin'
				ORDER BY created_at DESC
				LIMIT ? OFFSET ?
			`,
			[l, offset],
		);

		const [[{ total }]] = await pool.execute(
			"SELECT COUNT(*) AS total FROM notifications WHERE target_type = 'admin'",
		);

		const [[{ unreadCount }]] = await pool.execute(
			"SELECT COUNT(*) AS unreadCount FROM notifications WHERE target_type = 'admin' AND is_read = 0",
		);

		return {
			notifications,
			total,
			unreadCount,
			page: p,
			limit: l,
			totalPages: Math.ceil(total / l),
		};
	}

	async getUnreadCount(userId, targetType = "user") {
		if (targetType === "admin") {
			const [[{ count }]] = await pool.execute(
				"SELECT COUNT(*) AS count FROM notifications WHERE target_type = 'admin' AND is_read = 0",
			);
			return count;
		}

		const [[{ count }]] = await pool.execute(
			"SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0",
			[userId],
		);
		return count;
	}

	async markAsRead(id, userId, targetType = "user") {
		if (targetType === "admin") {
			const [result] = await pool.execute(
				"UPDATE notifications SET is_read = 1 WHERE id = ? AND target_type = 'admin'",
				[id],
			);
			return result.affectedRows > 0;
		}

		const [result] = await pool.execute(
			"UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
			[id, userId],
		);
		return result.affectedRows > 0;
	}

	async markAllAsRead(userId, targetType = "user") {
		if (targetType === "admin") {
			const [result] = await pool.execute(
				"UPDATE notifications SET is_read = 1 WHERE target_type = 'admin' AND is_read = 0",
			);
			return result.affectedRows;
		}

		const [result] = await pool.execute(
			"UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0",
			[userId],
		);
		return result.affectedRows;
	}
}

export default new NotificationService();
