import { defineStore } from "pinia";
import { ref, watch } from "vue";

import api from "../services/api.js";
import { useAuthStore } from "./auth.js";

//* Tin nhắn chào mừng
const INITIAL_MESSAGE = {
	id: "welcome",
	role: "model",
	text: "Xin chào! Mình là **GearZone AI Assistant** - Trợ lý tư vấn sản phẩm thông minh của GearZone.\n\nMình có thể giúp bạn tìm kiếm laptop, linh kiện máy tính, gaming gear phù hợp với nhu cầu và ngân sách, hoặc giải đáp các chính sách mua hàng 24/7. Bạn cần mình hỗ trợ gì ạ?",
	suggested_products: [],
	handover_to_staff: false,
	timestamp: new Date().toISOString(),
};

//* Gợi ý câu hỏi nhanh
const SUGGESTED_PROMPTS = [
	"Tư vấn laptop gaming dưới 30 triệu",
	"Chuột gaming không dây dưới 1 triệu",
	"Shop đang có mã giảm giá nào?",
	"Chính sách giao hàng và bảo hành",
];

const MAX_STORED_MESSAGES = 40;

export const useAiChatStore = defineStore("aiChat", () => {
	const authStore = useAuthStore();
	const messages = ref([INITIAL_MESSAGE]);
	const isLoading = ref(false);
	const error = ref(null);
	const suggestedPrompts = ref(SUGGESTED_PROMPTS);

	//* Xác định khóa lưu trữ riêng cho từng user hoặc khách vãng lai (Guest)
	const getStorageKey = () => {
		const userId = authStore.user?.id;
		return userId
			? `gz_ai_chat_history_user_${userId}`
			: "gz_ai_chat_history_guest";
	};

	//* Xóa cache sessionStorage cũ và nạp lịch sử từ localStorage
	const loadHistory = () => {
		try {
			sessionStorage.removeItem("gz_ai_chat_history");
			const saved = localStorage.getItem(getStorageKey());
			if (saved) {
				const parsed = JSON.parse(saved);
				if (Array.isArray(parsed) && parsed.length > 0) {
					messages.value = parsed;
					return;
				}
			}
		} catch {}

		messages.value = [
			{
				...INITIAL_MESSAGE,
				timestamp: new Date().toISOString(),
			},
		];
	};

	//* Lưu lịch sử vào localStorage (giới hạn tối đa 40 tin nhắn gần nhất)
	const saveToStorage = () => {
		try {
			const trimmed =
				messages.value.length > MAX_STORED_MESSAGES
					? [
							messages.value[0],
							...messages.value.slice(-(MAX_STORED_MESSAGES - 1)),
						]
					: messages.value;
			localStorage.setItem(getStorageKey(), JSON.stringify(trimmed));
		} catch {}
	};

	//* Khởi tạo lịch sử lần đầu và tự động chuyển đổi khi đăng nhập/đăng xuất
	loadHistory();

	watch(
		() => authStore.user?.id,
		() => {
			loadHistory();
		},
	);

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
		saveToStorage();

		isLoading.value = true;
		error.value = null;

		try {
			const recentHistory = messages.value
				.filter((m) => m.id !== "welcome" && !String(m.id).startsWith("ai-err-"))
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
					"Dạ mình đã ghi nhận thông tin. Nếu cần hỗ trợ chi tiết hơn, bạn có thể chuyển sang tab **Tư vấn viên** nhé!",
				suggested_products: replyData.suggested_products || [],
				handover_to_staff: Boolean(replyData.handover_to_staff),
				timestamp: new Date().toISOString(),
			};

			messages.value.push(modelMsg);
			saveToStorage();
		} catch (err) {
			console.error("Lỗi AI Chatbot:", err);
			const errMsg =
				err.response?.data?.message ||
				"Hệ thống AI đang bận xử lý hoặc kết nối mạng bị gián đoạn. Bạn vui lòng thử lại sau giây lát hoặc chuyển sang tab 'Tư vấn viên' nhé!";
			error.value = errMsg;

			messages.value.push({
				id: `ai-err-${Date.now()}`,
				role: "model",
				text: `Thông báo: ${errMsg}`,
				suggested_products: [],
				handover_to_staff: true,
				timestamp: new Date().toISOString(),
			});

			saveToStorage();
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
			localStorage.removeItem(getStorageKey());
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
