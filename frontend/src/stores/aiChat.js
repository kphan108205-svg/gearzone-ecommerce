import { defineStore } from "pinia";
import { ref } from "vue";

import api from "../services/api.js";

//* Tin nhắn chào mừng
const INITIAL_MESSAGE = {
	id: "welcome",
	role: "model",
	text: "Xin chào! Mình là **GearZone AI Assistant** - Trợ lý tư vấn sản phẩm thông minh của GearZone.\n\nMình có thể giúp bạn tìm kiếm laptop, linh kiện máy tính, gaming gear phù hợp với nhu cầu và ngân sách, hoặc giải đáp các chính sách mua hàng 24/7. Bạn cần mình hỗ trợ gì ạ?",
	suggested_products: [],
	timestamp: new Date().toISOString(),
};

//* Gợi ý câu hỏi nhanh
const SUGGESTED_PROMPTS = [
	"Tư vấn laptop gaming dưới 30 triệu",
	"Chuột gaming không dây pin trâu",
	"Bàn phím cơ gõ êm, đèn LED RGB",
	"Chính sách giao hàng và đổi trả",
];

export const useAiChatStore = defineStore("aiChat", () => {
	const messages = ref([INITIAL_MESSAGE]);
	const isLoading = ref(false);
	const error = ref(null);
	const suggestedPrompts = ref(SUGGESTED_PROMPTS);

	//* Nạp lại lịch sử từ sessionStorage nếu có
	try {
		const saved = sessionStorage.getItem("gz_ai_chat_history");
		if (saved) {
			const parsed = JSON.parse(saved);
			if (Array.isArray(parsed) && parsed.length > 0) {
				messages.value = parsed;
			}
		}
	} catch {}

	//* Lưu lịch sử vào sessionStorage
	const saveToSession = () => {
		try {
			sessionStorage.setItem(
				"gz_ai_chat_history",
				JSON.stringify(messages.value),
			);
		} catch {}
	};

	//* Gửi tin nhắn đến Backend AI
	const sendMessage = async (userText) => {
		const text = userText.trim();
		if (!text || isLoading.value) return;

		const userMsg = {
			id: `user-${Date.now()}`,
			role: "user",
			text,
			timestamp: new Date().toISOString(),
		};
		messages.value.push(userMsg);
		saveToSession();

		isLoading.value = true;
		error.value = null;

		try {
			const recentHistory = messages.value
				.filter((m) => m.id !== "welcome")
				.slice(-6)
				.map((m) => ({
					role: m.role,
					text: m.text,
				}));

			const res = await api.post("/ai/chat", {
				message: text,
				history: recentHistory,
			});

			const replyData = res.data || {};
			const modelMsg = {
				id: `ai-${Date.now()}`,
				role: "model",
				text:
					replyData.reply ||
					"Mình đã ghi nhận thông tin, bạn cần hỗ trợ thêm gì không ạ!",
				suggested_products: replyData.suggested_products || [],
				timestamp: new Date().toISOString(),
			};

			messages.value.push(modelMsg);
			saveToSession();
		} catch (err) {
			console.error("Lỗi AI Chatbot:", err);
			const errMsg =
				err.response?.data?.message ||
				"Hệ thống AI đang bận xử lý hoặc kết nối mạng bị gián đoạn. Bạn vui lòng thử lại sau giây lát hoặc chuyển sang 'Nhân viên hỗ trợ' nhé!";
			error.value = errMsg;

			messages.value.push({
				id: `ai-err-${Date.now()}`,
				role: "model",
				text: `Thông báo: ${errMsg}`,
				suggested_products: [],
				timestamp: new Date().toISOString(),
			});

			saveToSession();
		} finally {
			isLoading.value = false;
		}
	};

	//* Làm mới cuộc trò chuyện
	const clearHistory = () => {
		messages.value = [
			{
				...INITIAL_MESSAGE,
				timestamp: new Date().toISOString(),
			},
		];
		error.value = null;

		try {
			sessionStorage.removeItem("gz_ai_chat_history");
		} catch {}
	};

	return {
		messages,
		isLoading,
		error,
		suggestedPrompts,
		sendMessage,
		clearHistory,
	};
});
