import { Router } from "express";

import {
	getMyConversation,
	getMyMessages,
	sendMessage,
	getAllConversations,
	getConversationMessagesForStaff,
	assignAgent,
	replyMessageFromStaff,
	closeConversation,
} from "../controllers/chatController.js";
import {
	sendMessageValidator,
	replyMessageValidator,
	conversationIdValidator,
} from "../validators/chatValidator.js";
import {
	authenticateUser,
	authenticateStaff,
} from "../middlewares/authMiddleware.js";

const router = Router();

//* Khách hàng
router.get("/my-conversation", authenticateUser, getMyConversation);
router.get("/my-messages", authenticateUser, getMyMessages);
router.post("/send", authenticateUser, sendMessageValidator, sendMessage);

//* Nhân viên hỗ trợ
router.get("/admin/conversations", authenticateStaff, getAllConversations);
router.get(
	"/admin/conversations/:id/messages",
	authenticateStaff,
	conversationIdValidator,
	getConversationMessagesForStaff,
);
router.patch(
	"/admin/conversations/:id/assign",
	authenticateStaff,
	conversationIdValidator,
	assignAgent,
);
router.post(
	"/admin/conversations/:id/reply",
	authenticateStaff,
	replyMessageValidator,
	replyMessageFromStaff,
);
router.patch(
	"/admin/conversations/:id/close",
	authenticateStaff,
	conversationIdValidator,
	closeConversation,
);

export default router;
