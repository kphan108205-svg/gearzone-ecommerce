import { getIO } from "../socket/index.js";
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

	try {
		const io = getIO();
		io.to(`conversation_${result.conversation_id}`).emit(
			"receive_message",
			result,
		);
		io.to("staff_room").emit("staff_conversation_updated", {
			conversationId: result.conversation_id,
			message: result,
		});
	} catch (error) {}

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

	try {
		const io = getIO();
		io.to(`conversation_${id}`).emit("receive_message", {
			id: Date.now(),
			conversation_id: Number(id),
			sender_type: "system",
			sender_id: 0,
			message: "Tư vấn viên đã tham gia cuộc hội thoại và sẵn sàng hỗ trợ bạn!",
			created_at: new Date().toISOString(),
		});
		io.to(`conversation_${id}`).emit("conversation_status_changed", {
			conversationId: Number(id),
			status: "in_progress",
			agentId: staffId,
		});
		io.to("staff_room").emit("staff_conversation_updated", {
			conversationId: Number(id),
		});
	} catch (error) {}

	return ApiResponse.send(res, "Tiếp nhận cuộc hội thoại thành công!", 200);
};

export const replyMessageFromStaff = async (req, res) => {
	const { id } = req.params;
	const staffId = req.staff.id;
	const { message } = req.body;

	const result = await ChatService.replyMessageFromStaff(id, staffId, message);

	try {
		const io = getIO();
		io.to(`conversation_${id}`).emit("receive_message", result);
		io.to("staff_room").emit("staff_conversation_updated", {
			conversationId: Number(id),
			message: result,
		});
	} catch (error) {}

	return ApiResponse.send(res, "Gửi tin nhắn trả lời thành công!", 201, {
		message: result,
	});
};

export const closeConversation = async (req, res) => {
	const { id } = req.params;

	await ChatService.closeConversation(id);

	try {
		const io = getIO();
		io.to(`conversation_${id}`).emit("receive_message", {
			id: Date.now(),
			conversation_id: Number(id),
			sender_type: "system",
			sender_id: 0,
			message:
				"Cuộc hội thoại hỗ trợ đã kết thúc. Cảm ơn bạn đã liên hệ GearZone!",
			created_at: new Date().toISOString(),
		});
		io.to(`conversation_${id}`).emit("conversation_status_changed", {
			conversationId: Number(id),
			status: "closed",
		});
		io.to("staff_room").emit("staff_conversation_updated", {
			conversationId: Number(id),
		});
	} catch (error) {}

	return ApiResponse.send(res, "Đóng cuộc hội thoại thành công!", 200);
};
