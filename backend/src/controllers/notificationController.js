import NotificationService from "../services/notificationService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const getMyNotifications = async (req, res) => {
	const userId = req.user.id;
	const { page, limit } = req.query;

	const result = await NotificationService.getUserNotifications(userId, {
		page,
		limit,
	});

	return ApiResponse.send(
		res,
		"Lấy danh sách thông báo thành công!",
		200,
		result,
	);
};

export const getMyUnreadCount = async (req, res) => {
	const userId = req.user.id;
	const unreadCount = await NotificationService.getUnreadCount(userId, "user");

	return ApiResponse.send(
		res,
		"Lấy số lượng thông báo chưa đọc thành công!",
		200,
		{ unreadCount },
	);
};

export const markAsRead = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;

	await NotificationService.markAsRead(id, userId, "user");

	return ApiResponse.send(res, "Đã đánh dấu thông báo là đã đọc!", 200);
};

export const markAllAsRead = async (req, res) => {
	const userId = req.user.id;

	await NotificationService.markAllAsRead(userId, "user");

	return ApiResponse.send(res, "Đã đánh dấu tất cả thông báo là đã đọc!", 200);
};

export const getAdminNotifications = async (req, res) => {
	const { page, limit } = req.query;

	const result = await NotificationService.getAdminNotifications({
		page,
		limit,
	});

	return ApiResponse.send(
		res,
		"Lấy danh sách thông báo quản trị thành công!",
		200,
		result,
	);
};

export const getAdminUnreadCount = async (req, res) => {
	const unreadCount = await NotificationService.getUnreadCount(null, "admin");

	return ApiResponse.send(
		res,
		"Lấy số lượng thông báo quản trị chưa đọc thành công!",
		200,
		{ unreadCount },
	);
};

export const markAdminAsRead = async (req, res) => {
	const { id } = req.params;

	await NotificationService.markAsRead(id, null, "admin");

	return ApiResponse.send(res, "Đã đánh dấu thông báo là đã đọc!", 200);
};

export const markAllAdminAsRead = async (req, res) => {
	await NotificationService.markAllAsRead(null, "admin");

	return ApiResponse.send(res, "Đã đánh dấu tất cả thông báo là đã đọc!", 200);
};
