import { defineStore } from "pinia";
import { ref, shallowRef } from "vue";
import { io } from "socket.io-client";
import api from "../services/api";

const SOCKET_URL = "http://localhost:5000";

export const useChatStore = defineStore("chat", () => {
	const socket = shallowRef(null);
	const isConnected = ref(false);
	const isOpen = ref(false);
	const conversation = ref(null);
	const messages = ref([]);
	const isLoading = ref(false);
	const isSending = ref(false);
	const unreadCount = ref(0);
	const isAgentTyping = ref(false);

	let activeToken = null;
	let typingTimer = null;

	const initSocket = () => {
		const token =
			localStorage.getItem("gz_client_token") ||
			localStorage.getItem("gz_token");
		if (!token) {
			disconnectSocket();
			return;
		}

		if (socket.value && socket.value.connected && activeToken === token) {
			return;
		}

		if (socket.value) {
			socket.value.disconnect();
			socket.value = null;
		}

		activeToken = token;
		conversation.value = null;
		messages.value = [];
		unreadCount.value = 0;
		isAgentTyping.value = false;

		const s = io(SOCKET_URL, {
			auth: { token },
			transports: ["websocket", "polling"],
		});

		s.on("connect", () => {
			isConnected.value = true;
			if (conversation.value?.id) {
				s.emit("join_conversation", conversation.value.id);
			}
		});

		s.on("disconnect", () => {
			isConnected.value = false;
		});

		s.on("receive_message", (msg) => {
			const exists = messages.value.some((m) => m.id === msg.id);
			if (!exists) {
				messages.value.push(msg);
			}

			if (!isOpen.value && msg.sender_type !== "user") {
				unreadCount.value++;
			}
		});

		s.on("user_typing", (data) => {
			if (data.senderType === "staff") {
				isAgentTyping.value = true;
				clearTimeout(typingTimer);
				typingTimer = setTimeout(() => {
					isAgentTyping.value = false;
				}, 3000);
			}
		});

		s.on("user_stop_typing", () => {
			isAgentTyping.value = false;
		});

		s.on("conversation_status_changed", (data) => {
			if (conversation.value && conversation.value.id === data.conversationId) {
				conversation.value.status = data.status;
				if (data.agentId) {
					conversation.value.agent_id = data.agentId;
				}
			}
		});

		s.on("chat_error", (err) => {
			console.error("[Chat Socket Error]", err);
		});

		socket.value = s;
	};

	const disconnectSocket = () => {
		if (socket.value) {
			socket.value.disconnect();
			socket.value = null;
		}
		activeToken = null;
		isConnected.value = false;
		conversation.value = null;
		messages.value = [];
		unreadCount.value = 0;
		isAgentTyping.value = false;
	};

	const fetchMyMessages = async () => {
		const token =
			localStorage.getItem("gz_client_token") ||
			localStorage.getItem("gz_token");
		if (!token) {
			conversation.value = null;
			messages.value = [];
			return;
		}

		isLoading.value = true;
		try {
			const res = await api.get("/chat/my-messages");
			if (res.data) {
				conversation.value = res.data.conversation || null;
				messages.value = res.data.messages || [];

				if (conversation.value?.id && socket.value?.connected) {
					socket.value.emit("join_conversation", conversation.value.id);
				}
			}
		} catch (error) {
			console.error("Lỗi tải tin nhắn:", error);
		} finally {
			isLoading.value = false;
		}
	};

	const sendMessage = async (text) => {
		const trimmed = text.trim();
		if (!trimmed || isSending.value) return;

		isSending.value = true;
		try {
			if (socket.value && socket.value.connected) {
				socket.value.emit("send_message", {
					conversationId: conversation.value?.id,
					message: trimmed,
				});
			} else {
				const res = await api.post("/chat/send", { message: trimmed });
				if (res.data?.message) {
					const exists = messages.value.some(
						(m) => m.id === res.data.message.id,
					);
					if (!exists) {
						messages.value.push(res.data.message);
					}
				}
			}
		} catch (error) {
			console.error("Lỗi gửi tin nhắn:", error);
			throw error;
		} finally {
			isSending.value = false;
		}
	};

	const sendTyping = () => {
		if (socket.value?.connected && conversation.value?.id) {
			socket.value.emit("typing", conversation.value.id);
		}
	};

	const sendStopTyping = () => {
		if (socket.value?.connected && conversation.value?.id) {
			socket.value.emit("stop_typing", conversation.value.id);
		}
	};

	const toggleChat = () => {
		isOpen.value = !isOpen.value;
		if (isOpen.value) {
			unreadCount.value = 0;
			const token =
				localStorage.getItem("gz_client_token") ||
				localStorage.getItem("gz_token");
			if (token) {
				initSocket();
				fetchMyMessages();
			}
		}
	};

	const openChat = () => {
		isOpen.value = true;
		unreadCount.value = 0;
		const token =
			localStorage.getItem("gz_client_token") ||
			localStorage.getItem("gz_token");
		if (token) {
			initSocket();
			fetchMyMessages();
		}
	};

	const closeChat = () => {
		isOpen.value = false;
	};

	return {
		socket,
		isConnected,
		isOpen,
		conversation,
		messages,
		isLoading,
		isSending,
		unreadCount,
		isAgentTyping,
		initSocket,
		disconnectSocket,
		fetchMyMessages,
		sendMessage,
		sendTyping,
		sendStopTyping,
		toggleChat,
		openChat,
		closeChat,
	};
});
