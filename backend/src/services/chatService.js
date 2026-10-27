import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class ChatService {
	//* Khách hàng
	async getOrCreateUserConversation(userId) {
		const [[conversation]] = await pool.execute(
			`
				SELECT id, user_id, agent_id, status, created_at, updated_at
        FROM conversations
        WHERE user_id = ? AND status IN ('open', 'in_progress')
        ORDER BY created_at DESC LIMIT 1
			`,
			[userId],
		);

		if (conversation) return conversation;

		const [result] = await pool.execute(
			"INSERT INTO conversations (user_id, status) VALUES (?, 'open')",
			[userId],
		);

		return {
			id: result.insertId,
			user_id: userId,
			agent_id: null,
			status: "open",
		};
	}

	async getUserMessages(userId) {
		const [[conversation]] = await pool.execute(
			`
				SELECT c.id, c.status, c.agent_id, s.full_name AS agent_name
				FROM conversations c
				LEFT JOIN staffs s ON c.agent_id = s.id
				WHERE c.user_id = ? AND c.status IN ('open', 'in_progress') 
				ORDER BY c.created_at DESC LIMIT 1
			`,
			[userId],
		);

		if (!conversation) {
			return {
				conversation: null,
				messages: [],
			};
		}

		const [messages] = await pool.execute(
			`
				SELECT id, conversation_id, sender_type, sender_id, message, created_at
        FROM messages
        WHERE conversation_id = ?
        ORDER BY created_at ASC
			`,
			[conversation.id],
		);

		return {
			conversation,
			messages,
		};
	}

	async sendMessagesFromUser(userId, message) {
		const conversation = await this.getOrCreateUserConversation(userId);

		const [result] = await pool.execute(
			`
				INSERT INTO messages (conversation_id, sender_type, sender_id, message)
        VALUES (?, 'user', ?, ?)
			`,
			[conversation.id, userId, message],
		);

		await pool.execute(
			"UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
			[conversation.id],
		);

		return {
			id: result.insertId,
			conversation_id: conversation.id,
			sender_type: "user",
			sender_id: userId,
			message,
			created_at: new Date().toISOString(),
		};
	}

	//* Nhân viên hỗ trợ
	async getAllConversations(status = null) {
		let query = `
			SELECT 
				c.id, c.user_id, u.name AS user_name, u.email AS user_email,
				c.agent_id, s.full_name AS agent_name,
				c.status, c.created_at, c.updated_at,
				(SELECT message FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message,
				(SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message_time
			FROM conversations c
			JOIN users u ON c.user_id = u.id
			LEFT JOIN staffs s ON c.agent_id = s.id
		`;

		const params = [];

		if (status) {
			query += " WHERE c.status = ?";
			params.push(status);
		}

		query += " ORDER BY c.updated_at DESC";

		const [conversation] = await pool.execute(query, params);

		return conversation;
	}

	async getConversationMessagesForStaff(conversationId) {
		const [[conversation]] = await pool.execute(
			`
				SELECT c.id, c.user_id, u.name AS user_name, u.email AS user_email,
					c.agent_id, s.full_name AS agent_name, c.status, c.created_at, c.updated_at
				FROM conversations c
				JOIN users u ON c.user_id = u.id
				LEFT JOIN staffs s ON c.agent_id = s.id
				WHERE c.id = ?
			`,
			[conversationId],
		);

		if (!conversation) {
			throw new AppError("Không tìm thấy cuộc hội thoại!", 404);
		}

		const [messages] = await pool.execute(
			`
				SELECT id, conversation_id, sender_type, sender_id, message, created_at
        FROM messages
        WHERE conversation_id = ?
        ORDER BY created_at ASC
			`,
			[conversationId],
		);

		return {
			conversation,
			messages,
		};
	}

	async assignAgent(conversationId, staffId) {
		const [[conversation]] = await pool.execute(
			"SELECT * FROM conversations WHERE id = ?",
			[conversationId],
		);

		if (!conversation) {
			throw new AppError("Không tìm thấy cuộc hội thoại!", 404);
		}

		if (conversation.status === "closed") {
			throw new AppError("Không thể tiếp nhận cuộc hội thoại đã đóng!", 400);
		}

		await pool.execute(
			"UPDATE conversations SET agent_id = ?, status = 'in_progress', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
			[staffId, conversationId],
		);

		await pool.execute(
			`
				INSERT INTO messages (conversation_id, sender_type, sender_id, message)
        VALUES (?, 'system', 0, 'Tư vấn viên đã tham gia cuộc hội thoại và sẵn sàng hỗ trợ bạn!')
			`,
			[conversationId],
		);

		return true;
	}

	async replyMessageFromStaff(conversationId, staffId, message) {
		const [[conversation]] = await pool.execute(
			"SELECT * FROM conversations WHERE id = ?",
			[conversationId],
		);

		if (!conversation) {
			throw new AppError("Không tìm thấy cuộc hội thoại!", 404);
		}

		if (conversation.status === "closed") {
			throw new AppError("Cuộc hội thoại này đã kết thúc!", 400);
		}

		await pool.execute(
			`
				UPDATE conversations 
        SET agent_id = COALESCE(agent_id, ?), status = 'in_progress', updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
			`,
			[staffId, conversationId],
		);

		const [result] = await pool.execute(
			`
				INSERT INTO messages (conversation_id, sender_type, sender_id, message)
        VALUES (?, 'staff', ?, ?)
			`,
			[conversationId, staffId, message],
		);

		return {
			id: result.insertId,
			conversation_id: conversationId,
			sender_type: "staff",
			sender_id: staffId,
			message,
			created_at: new Date().toISOString(),
		};
	}

	async closeConversation(conversationId) {
		const [[conversation]] = await pool.execute(
			"SELECT * FROM conversations WHERE id = ?",
			[conversationId],
		);

		if (!conversation) {
			throw new AppError("Không tìm thấy cuộc hội thoại!", 404);
		}

		if (conversation.status === "closed") {
			throw new AppError("Cuộc hội thoại này đã được đóng trước đó!", 400);
		}

		await pool.execute(
			"UPDATE conversations SET status = 'closed', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
			[conversationId],
		);

		await pool.execute(
			`INSERT INTO messages (conversation_id, sender_type, sender_id, message)
        VALUES (?, 'system', 0, 'Cuộc hội thoại hỗ trợ đã kết thúc. Cảm ơn bạn đã liên hệ GearZone!')`,
			[conversationId],
		);

		return true;
	}
}

export default new ChatService();
