import ChatService from "../services/chatService.js";
import ApiResponse from "../utils/ApiResponse.js";

//* Khách hàng
export const getMyConversation = async (req, res) => {
	const userId = req.user.id;

	const result = await ChatService.getOrCreateUserConversation(userId);

	return ApiResponse.send(
		res,
		"Lấy thông tin cuộc hội thoại thành công!",
		200,
		{
			conversation: result,
		},
	);
};

export const getMyMessages = async (req, res) => {
	const userId = req.user.id;

	const result = await ChatService.getUserMessages(userId);

	return ApiResponse.send(
		res,
		"Lấy danh sách tin nhắn thành công!",
		200,
		result,
	);
};

export const sendMessage = async (req, res) => {
	const userId = req.user.id;
	const { message } = req.body;

	const result = await ChatService.sendMessagesFromUser(userId, message);

	return ApiResponse.send(res, "Gửi tin nhắn thành công!", 201, {
		message: result,
	});
};

//* Nhân viên hỗ trợ
export const getAllConversations = async (req, res) => {
	const { status } = req.query;

	const result = await ChatService.getAllConversations(status);

	return ApiResponse.send(
		res,
		"Lấy danh sách cuộc hội thoại thành công!",
		200,
		{
			conversations: result,
		},
	);
};

export const getConversationMessagesForStaff = async (req, res) => {
	const { id } = req.params;

	const result = await ChatService.getConversationMessagesForStaff(id);

	return ApiResponse.send(
		res,
		"Lấy danh sách tin nhắn thành công!",
		200,
		result,
	);
};

export const assignAgent = async (req, res) => {
	const { id } = req.params;
	const staffId = req.staff.id;

	await ChatService.assignAgent(id, staffId);

	return ApiResponse.send(res, "Tiếp nhận cuộc hội thoại thành công!", 200);
};

export const replyMessageFromStaff = async (req, res) => {
	const { id } = req.params;
	const staffId = req.staff.id;
	const { message } = req.body;

	const result = await ChatService.replyMessageFromStaff(id, staffId, message);

	return ApiResponse.send(res, "Gửi tin nhắn trả lời thành công!", 201, {
		message: result,
	});
};

export const closeConversation = async (req, res) => {
	const { id } = req.params;

	await ChatService.closeConversation(id);

	return ApiResponse.send(res, "Đóng cuộc hội thoại thành công!", 200);
};
