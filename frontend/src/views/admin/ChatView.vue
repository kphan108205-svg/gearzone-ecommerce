<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from "vue";
import { io } from "socket.io-client";
import {
	MessageSquare,
	Search,
	Headphones,
	Send,
	User,
	Clock,
	CheckCircle2,
	AlertCircle,
	XCircle,
	RefreshCw,
	Sparkles,
	ShieldCheck,
	UserCheck,
} from "@lucide/vue";
import api from "../../services/api";
import { useToastStore } from "../../stores/toast";

const toast = useToastStore();
const SOCKET_URL = "http://localhost:5000";

const currentStaff = ref(JSON.parse(localStorage.getItem("gz_staff") || "{}"));
const conversations = ref([]);
const activeConversationId = ref(null);
const activeConversation = ref(null);
const messages = ref([]);
const replyInput = ref("");
const searchQuery = ref("");
const selectedFilter = ref("all"); // 'all', 'open', 'in_progress', 'closed'

const isLoadingList = ref(false);
const isLoadingMessages = ref(false);
const isSending = ref(false);
const isAssigning = ref(false);
const isClosing = ref(false);
const isCustomerTyping = ref(false);

const messagesContainer = ref(null);
let socket = null;
let typingDebounce = null;
let customerTypingTimer = null;

const filteredConversations = computed(() => {
	let list = conversations.value;

	if (selectedFilter.value !== "all") {
		list = list.filter((c) => c.status === selectedFilter.value);
	}

	if (searchQuery.value.trim()) {
		const q = searchQuery.value.toLowerCase().trim();
		list = list.filter(
			(c) =>
				(c.user_name && c.user_name.toLowerCase().includes(q)) ||
				(c.user_email && c.user_email.toLowerCase().includes(q)) ||
				String(c.id).includes(q),
		);
	}

	return list;
});

const counts = computed(() => {
	const all = conversations.value.length;
	const open = conversations.value.filter((c) => c.status === "open").length;
	const in_progress = conversations.value.filter(
		(c) => c.status === "in_progress",
	).length;
	const closed = conversations.value.filter(
		(c) => c.status === "closed",
	).length;
	return { all, open, in_progress, closed };
});

const scrollToBottom = async (smooth = true) => {
	await nextTick();
	if (messagesContainer.value) {
		messagesContainer.value.scrollTo({
			top: messagesContainer.value.scrollHeight,
			behavior: smooth ? "smooth" : "auto",
		});
	}
};

const initSocket = () => {
	const token =
		localStorage.getItem("gz_admin_token") || localStorage.getItem("gz_token");
	if (!token) return;

	socket = io(SOCKET_URL, {
		auth: { token },
		transports: ["websocket", "polling"],
	});

	socket.on("connect", () => {
		if (activeConversationId.value) {
			socket.emit("join_conversation", activeConversationId.value);
		}
	});

	socket.on("receive_message", (msg) => {
		if (
			activeConversationId.value &&
			Number(msg.conversation_id) === Number(activeConversationId.value)
		) {
			const exists = messages.value.some((m) => m.id === msg.id);
			if (!exists) {
				messages.value.push(msg);
				scrollToBottom(true);
			}
		}

		const conv = conversations.value.find(
			(c) => c.id === Number(msg.conversation_id),
		);
		if (conv) {
			conv.last_message = msg.message;
			conv.last_message_time = msg.created_at || new Date().toISOString();
			conv.updated_at = conv.last_message_time;

			conversations.value.sort(
				(a, b) =>
					new Date(b.updated_at || b.created_at) -
					new Date(a.updated_at || a.created_at),
			);
		} else {
			fetchConversations(false);
		}
	});

	socket.on("staff_conversation_updated", () => {
		fetchConversations(false);
	});

	socket.on("user_typing", (data) => {
		if (data.senderType === "user") {
			isCustomerTyping.value = true;
			clearTimeout(customerTypingTimer);
			customerTypingTimer = setTimeout(() => {
				isCustomerTyping.value = false;
			}, 3000);
			scrollToBottom(true);
		}
	});

	socket.on("user_stop_typing", () => {
		isCustomerTyping.value = false;
	});

	socket.on("conversation_status_changed", (data) => {
		if (
			activeConversation.value &&
			activeConversation.value.id === data.conversationId
		) {
			activeConversation.value.status = data.status;
			if (data.agentId) {
				activeConversation.value.agent_id = data.agentId;
			}
		}
		const conv = conversations.value.find((c) => c.id === data.conversationId);
		if (conv) {
			conv.status = data.status;
			if (data.agentId) conv.agent_id = data.agentId;
		}
	});
};

const fetchConversations = async (showLoading = true) => {
	if (showLoading) isLoadingList.value = true;
	try {
		const res = await api.get("/chat/admin/conversations");
		conversations.value = res.data?.conversations || [];
	} catch (error) {
		console.error("Lỗi lấy danh sách hội thoại:", error);
	} finally {
		if (showLoading) isLoadingList.value = false;
	}
};

const selectConversation = async (conv) => {
	if (activeConversationId.value === conv.id) return;

	if (socket && activeConversationId.value) {
		socket.emit("leave_conversation", activeConversationId.value);
	}

	activeConversationId.value = conv.id;
	activeConversation.value = conv;
	replyInput.value = "";
	isCustomerTyping.value = false;

	if (socket) {
		socket.emit("join_conversation", conv.id);
	}

	isLoadingMessages.value = true;
	try {
		const res = await api.get(`/chat/admin/conversations/${conv.id}/messages`);
		messages.value = res.data?.messages || [];
		if (res.data?.conversation) {
			activeConversation.value = res.data.conversation;
		}
		scrollToBottom(false);
	} catch (error) {
		toast.error("Không thể tải tin nhắn cuộc hội thoại!");
	} finally {
		isLoadingMessages.value = false;
	}
};

const handleInput = () => {
	if (socket && activeConversationId.value) {
		socket.emit("typing", activeConversationId.value);
		if (typingDebounce) clearTimeout(typingDebounce);
		typingDebounce = setTimeout(() => {
			if (socket && activeConversationId.value) {
				socket.emit("stop_typing", activeConversationId.value);
			}
		}, 1500);
	}
};

const sendReply = async () => {
	const text = replyInput.value.trim();
	if (!text || !activeConversationId.value || isSending.value) return;

	isSending.value = true;
	if (socket && activeConversationId.value) {
		socket.emit("stop_typing", activeConversationId.value);
	}

	try {
		const res = await api.post(
			`/chat/admin/conversations/${activeConversationId.value}/reply`,
			{ message: text },
		);

		replyInput.value = "";

		if (activeConversation.value) {
			activeConversation.value.status = "in_progress";
			activeConversation.value.agent_id = currentStaff.value?.id;
			activeConversation.value.agent_name =
				currentStaff.value?.full_name || "Bạn";
		}
		const convInList = conversations.value.find(
			(c) => c.id === activeConversationId.value,
		);
		if (convInList) {
			convInList.status = "in_progress";
			convInList.agent_id = currentStaff.value?.id;
			convInList.agent_name = currentStaff.value?.full_name || "Bạn";
		}

		if (res.data?.message) {
			const exists = messages.value.some((m) => m.id === res.data.message.id);
			if (!exists) {
				messages.value.push(res.data.message);
			}
		}

		scrollToBottom(true);
	} catch (error) {
		toast.error(error.message || "Không thể gửi tin nhắn phản hồi!");
	} finally {
		isSending.value = false;
	}
};

const handleKeydown = (e) => {
	if (e.key === "Enter" && !e.shiftKey) {
		e.preventDefault();
		sendReply();
	}
};

const handleAssignMe = async () => {
	if (!activeConversationId.value || isAssigning.value) return;

	isAssigning.value = true;
	try {
		await api.patch(
			`/chat/admin/conversations/${activeConversationId.value}/assign`,
		);
		toast.success("Đã tiếp nhận cuộc hội thoại thành công!");

		if (activeConversation.value) {
			activeConversation.value.status = "in_progress";
			activeConversation.value.agent_id = currentStaff.value?.id;
			activeConversation.value.agent_name =
				currentStaff.value?.full_name || "Bạn";
		}
		const convInList = conversations.value.find(
			(c) => c.id === activeConversationId.value,
		);
		if (convInList) {
			convInList.status = "in_progress";
			convInList.agent_id = currentStaff.value?.id;
			convInList.agent_name = currentStaff.value?.full_name || "Bạn";
		}
	} catch (error) {
		toast.error(error.message || "Không thể tiếp nhận cuộc hội thoại!");
	} finally {
		isAssigning.value = false;
	}
};

const handleCloseConversation = async () => {
	if (!activeConversationId.value || isClosing.value) return;

	if (
		!confirm(
			"Bạn có chắc chắn muốn đóng cuộc hội thoại này? Khách hàng sẽ nhận được thông báo kết thúc phiên hỗ trợ.",
		)
	) {
		return;
	}

	isClosing.value = true;
	try {
		await api.patch(
			`/chat/admin/conversations/${activeConversationId.value}/close`,
		);
		toast.success("Đã đóng cuộc hội thoại!");

		if (activeConversation.value) {
			activeConversation.value.status = "closed";
		}
		const convInList = conversations.value.find(
			(c) => c.id === activeConversationId.value,
		);
		if (convInList) {
			convInList.status = "closed";
		}
	} catch (error) {
		toast.error(error.message || "Không thể đóng cuộc hội thoại!");
	} finally {
		isClosing.value = false;
	}
};

const formatTime = (timeStr) => {
	if (!timeStr) return "";
	try {
		const d = new Date(timeStr);
		return d.toLocaleTimeString("vi-VN", {
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch {
		return "";
	}
};

const formatDate = (timeStr) => {
	if (!timeStr) return "";
	try {
		const d = new Date(timeStr);
		return d.toLocaleDateString("vi-VN", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch {
		return "";
	}
};

onMounted(() => {
	fetchConversations();
	initSocket();
});

onUnmounted(() => {
	if (socket) {
		if (activeConversationId.value) {
			socket.emit("leave_conversation", activeConversationId.value);
		}
		socket.disconnect();
	}
	if (typingDebounce) clearTimeout(typingDebounce);
	if (customerTypingTimer) clearTimeout(customerTypingTimer);
});
</script>

<template>
	<div class="h-[calc(100vh-8rem)] flex gap-4 overflow-hidden">
		<div
			class="w-80 md:w-96 shrink-0 bg-brand-card border border-brand-border rounded-2xl flex flex-col overflow-hidden"
		>
			<div class="p-4 border-b border-brand-border/80 space-y-3 shrink-0">
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<div
							class="w-8 h-8 rounded-lg bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red font-bold"
						>
							<MessageSquare :size="16" />
						</div>
						<h2 class="font-bold text-white text-base font-display">
							Hỗ trợ trực tuyến
						</h2>
					</div>
					<button
						type="button"
						@click="fetchConversations"
						:disabled="isLoadingList"
						class="p-2 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/50 transition cursor-pointer"
						title="Làm mới danh sách"
					>
						<RefreshCw :size="15" :class="{ 'animate-spin': isLoadingList }" />
					</button>
				</div>

				<div class="relative">
					<Search
						:size="15"
						class="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted"
					/>
					<input
						type="text"
						v-model="searchQuery"
						placeholder="Tìm khách hàng, email, ID..."
						class="w-full bg-[#0a0e17] border border-brand-border rounded-xl pl-9 pr-3 py-2 text-xs text-brand-text placeholder-brand-muted focus:outline-none focus:border-brand-red transition"
					/>
				</div>

				<div
					class="flex items-center gap-1 p-1 bg-[#0a0e17] rounded-xl border border-brand-border/60 text-xs"
				>
					<button
						type="button"
						@click="selectedFilter = 'all'"
						class="flex-1 py-1.5 rounded-lg font-medium transition cursor-pointer text-center"
						:class="
							selectedFilter === 'all'
								? 'bg-brand-card text-white font-bold shadow-sm'
								: 'text-brand-muted hover:text-white'
						"
					>
						Tất cả ({{ counts.all }})
					</button>
					<button
						type="button"
						@click="selectedFilter = 'open'"
						class="flex-1 py-1.5 rounded-lg font-medium transition cursor-pointer text-center flex items-center justify-center gap-1"
						:class="
							selectedFilter === 'open'
								? 'bg-amber-500/20 text-amber-400 font-bold border border-amber-500/40 shadow-sm'
								: 'text-brand-muted hover:text-white'
						"
					>
						Chờ ({{ counts.open }})
						<span
							v-if="counts.open > 0"
							class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"
						></span>
					</button>
					<button
						type="button"
						@click="selectedFilter = 'in_progress'"
						class="flex-1 py-1.5 rounded-lg font-medium transition cursor-pointer text-center"
						:class="
							selectedFilter === 'in_progress'
								? 'bg-brand-cyan/20 text-brand-cyan font-bold border border-brand-cyan/40 shadow-sm'
								: 'text-brand-muted hover:text-white'
						"
					>
						Xử lý ({{ counts.in_progress }})
					</button>
					<button
						type="button"
						@click="selectedFilter = 'closed'"
						class="flex-1 py-1.5 rounded-lg font-medium transition cursor-pointer text-center"
						:class="
							selectedFilter === 'closed'
								? 'bg-gray-700/40 text-gray-300 font-bold shadow-sm'
								: 'text-brand-muted hover:text-white'
						"
					>
						Đóng ({{ counts.closed }})
					</button>
				</div>
			</div>

			<div
				class="flex-1 overflow-y-auto divide-y divide-brand-border/40 custom-scrollbar"
			>
				<div
					v-if="isLoadingList"
					class="p-8 text-center text-xs text-brand-muted flex flex-col items-center gap-2"
				>
					<div
						class="w-5 h-5 border-2 border-brand-red border-t-transparent rounded-full animate-spin"
					></div>
					Đang tải danh sách hội thoại...
				</div>

				<div
					v-else-if="filteredConversations.length === 0"
					class="p-8 text-center text-xs text-brand-muted space-y-1"
				>
					<p class="font-medium text-white">Không có cuộc hội thoại nào</p>
					<p class="text-[11px]">Không tìm thấy dữ liệu phù hợp với bộ lọc.</p>
				</div>

				<div
					v-else
					v-for="conv in filteredConversations"
					:key="conv.id"
					@click="selectConversation(conv)"
					class="p-3.5 hover:bg-[#121929] transition cursor-pointer flex items-start gap-3 relative"
					:class="{
						'bg-[#121929] border-l-4 border-l-brand-red':
							activeConversationId === conv.id,
					}"
				>
					<div
						class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm"
						:class="
							conv.status === 'open'
								? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
								: conv.status === 'in_progress'
									? 'bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30'
									: 'bg-gray-800 text-gray-400 border border-gray-700'
						"
					>
						{{ conv.user_name?.charAt(0).toUpperCase() || "U" }}
					</div>

					<div class="flex-1 min-w-0">
						<div class="flex items-center justify-between gap-1 mb-1">
							<span class="font-semibold text-xs text-white truncate">
								{{ conv.user_name || "Khách hàng #" + conv.user_id }}
							</span>
							<span class="text-[10px] text-brand-muted shrink-0">
								{{ formatTime(conv.last_message_time || conv.updated_at) }}
							</span>
						</div>

						<p class="text-[11px] text-brand-muted truncate mb-1.5">
							{{ conv.last_message || "Phiên hỗ trợ mới được tạo" }}
						</p>

						<div class="flex items-center justify-between gap-2">
							<span
								v-if="conv.status === 'open'"
								class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1"
							>
								<span
									class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"
								></span>
								Chờ tiếp nhận
							</span>
							<span
								v-else-if="conv.status === 'in_progress'"
								class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 flex items-center gap-1"
							>
								<span class="w-1.5 h-1.5 rounded-full bg-brand-cyan"></span>
								Đang xử lý
							</span>
							<span
								v-else
								class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-800 text-gray-400 border border-gray-700"
							>
								Đã đóng
							</span>

							<span class="text-[10px] text-brand-muted truncate max-w-27.5">
								{{ conv.agent_name ? conv.agent_name : "Chưa nhận" }}
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>

		<div
			class="flex-1 bg-brand-card border border-brand-border rounded-2xl flex flex-col overflow-hidden"
		>
			<div
				v-if="!activeConversationId"
				class="h-full flex flex-col items-center justify-center p-8 text-center space-y-3"
			>
				<div
					class="w-16 h-16 rounded-2xl bg-[#0a0e17] border border-brand-border flex items-center justify-center text-brand-muted shadow-inner"
				>
					<MessageSquare :size="32" />
				</div>
				<div>
					<h3 class="font-bold text-white text-base font-display">
						Chọn cuộc hội thoại để tiếp nhận
					</h3>
					<p class="text-xs text-brand-muted max-w-sm mt-1">
						Chọn một khách hàng từ danh sách bên trái để xem lịch sử trò chuyện
						và phản hồi giải đáp thắc mắc.
					</p>
				</div>
			</div>

			<template v-else>
				<div
					class="p-4 bg-[#0a0e17] border-b border-brand-border/80 flex items-center justify-between shrink-0"
				>
					<div class="flex items-center gap-3">
						<div
							class="w-11 h-11 rounded-xl bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center text-white font-bold text-base shadow-md"
						>
							{{
								activeConversation?.user_name?.charAt(0).toUpperCase() || "U"
							}}
						</div>
						<div>
							<div class="flex items-center gap-2">
								<h3 class="font-bold text-sm text-white font-display">
									{{ activeConversation?.user_name || "Khách hàng" }}
								</h3>
								<span class="text-xs text-brand-muted font-normal">
									({{ activeConversation?.user_email }})
								</span>
								<span
									v-if="activeConversation?.status === 'open'"
									class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30"
								>
									Chờ tiếp nhận
								</span>
								<span
									v-else-if="activeConversation?.status === 'in_progress'"
									class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30"
								>
									Đang xử lý
								</span>
								<span
									v-else
									class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-800 text-gray-400 border border-gray-700"
								>
									Đã kết thúc
								</span>
							</div>
							<p
								class="text-[11px] text-brand-muted flex items-center gap-2 mt-0.5"
							>
								<span>Mã hội thoại: #{{ activeConversation?.id }}</span>
								<span>•</span>
								<span
									v-if="activeConversation?.agent_name"
									class="text-brand-cyan flex items-center gap-1"
								>
									<UserCheck :size="12" /> Phụ trách:
									{{ activeConversation.agent_name }}
								</span>
								<span v-else class="text-amber-400">
									Chưa có nhân viên phụ trách
								</span>
							</p>
						</div>
					</div>

					<div class="flex items-center gap-2">
						<button
							v-if="
								activeConversation?.status !== 'closed' &&
								activeConversation?.agent_id !== currentStaff?.id
							"
							type="button"
							@click="handleAssignMe"
							:disabled="isAssigning"
							class="px-3 py-1.5 rounded-xl bg-brand-cyan/10 hover:bg-brand-cyan/20 border border-brand-cyan/40 text-brand-cyan text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
						>
							<ShieldCheck :size="14" />
							{{ isAssigning ? "Đang nhận..." : "Tiếp nhận hỗ trợ" }}
						</button>

						<button
							v-if="activeConversation?.status !== 'closed'"
							type="button"
							@click="handleCloseConversation"
							:disabled="isClosing"
							class="px-3 py-1.5 rounded-xl bg-brand-red/10 hover:bg-brand-red/20 border border-brand-red/30 text-brand-red text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
						>
							<XCircle :size="14" />
							{{ isClosing ? "Đang đóng..." : "Đóng cuộc trò chuyện" }}
						</button>
					</div>
				</div>

				<div
					ref="messagesContainer"
					class="flex-1 p-5 overflow-y-auto space-y-4 text-sm bg-[#070a11]/90 custom-scrollbar"
				>
					<div
						v-if="isLoadingMessages"
						class="py-12 flex justify-center items-center text-xs text-brand-muted gap-2"
					>
						<div
							class="w-5 h-5 border-2 border-brand-red border-t-transparent rounded-full animate-spin"
						></div>
						Đang tải tin nhắn...
					</div>

					<template v-else>
						<div class="text-center my-3">
							<span
								class="px-3 py-1 rounded-full bg-[#111726] border border-brand-border/60 text-brand-muted text-[11px]"
							>
								Bắt đầu cuộc hội thoại:
								{{ formatDate(activeConversation?.created_at) }}
							</span>
						</div>

						<div
							v-for="msg in messages"
							:key="msg.id || msg.created_at"
							class="flex flex-col"
						>
							<div
								v-if="msg.sender_type === 'system'"
								class="my-2 flex justify-center"
							>
								<span
									class="px-3.5 py-1.5 rounded-full bg-brand-border/40 border border-brand-border/60 text-brand-muted text-xs text-center max-w-[80%]"
								>
									{{ msg.message }}
								</span>
							</div>

							<div
								v-else-if="msg.sender_type === 'user'"
								class="flex items-start gap-3 mr-16"
							>
								<div
									class="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
								>
									{{
										activeConversation?.user_name?.charAt(0).toUpperCase() ||
										"U"
									}}
								</div>
								<div class="flex flex-col gap-1 max-w-[calc(100%-3rem)]">
									<div class="flex items-center gap-2">
										<span class="text-xs font-semibold text-white">
											{{ activeConversation?.user_name || "Khách hàng" }}
										</span>
										<span class="text-[10px] text-brand-muted">
											{{ formatTime(msg.created_at) }}
										</span>
									</div>
									<div
										class="px-4 py-2.5 rounded-2xl rounded-tl-xs bg-[#121a2e] border border-brand-border/80 text-brand-text text-sm leading-relaxed wrap-break-words shadow-sm"
									>
										{{ msg.message }}
									</div>
								</div>
							</div>

							<div
								v-else-if="msg.sender_type === 'staff'"
								class="flex flex-col items-end gap-1 ml-16"
							>
								<div class="flex items-center gap-2">
									<span class="text-[10px] text-brand-muted">
										{{ formatTime(msg.created_at) }}
									</span>
									<span
										class="text-xs font-semibold text-brand-cyan flex items-center gap-1"
									>
										<Headphones :size="12" /> Nhân viên hỗ trợ
									</span>
								</div>
								<div
									class="px-4 py-2.5 rounded-2xl rounded-tr-xs bg-linear-to-r from-red-600 to-brand-red text-white text-sm font-normal shadow-md leading-relaxed wrap-break-words max-w-full"
								>
									{{ msg.message }}
								</div>
							</div>
						</div>

						<div
							v-if="isCustomerTyping"
							class="flex items-center gap-2 text-xs text-brand-muted italic pt-1"
						>
							<div
								class="w-7 h-7 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center"
							>
								{{
									activeConversation?.user_name?.charAt(0).toUpperCase() || "U"
								}}
							</div>
							<div
								class="flex items-center gap-1 bg-[#121a2e] px-3.5 py-1.5 rounded-full border border-brand-border/60"
							>
								<span
									class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce"
								></span>
								<span
									class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:0.2s]"
								></span>
								<span
									class="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:0.4s]"
								></span>
								<span class="text-xs text-brand-muted ml-1.5 not-italic">
									Khách hàng đang soạn tin...
								</span>
							</div>
						</div>
					</template>
				</div>

				<div class="p-4 bg-[#0a0e17] border-t border-brand-border/80 shrink-0">
					<div
						v-if="activeConversation?.status === 'closed'"
						class="p-3 rounded-xl bg-gray-800/60 border border-gray-700 text-xs text-brand-muted text-center flex items-center justify-center gap-2"
					>
						<XCircle :size="16" class="text-brand-muted" />
						Cuộc hội thoại này đã kết thúc. Khách hàng cần mở phiên hỗ trợ mới
						để tiếp tục trò chuyện.
					</div>

					<form
						v-else
						@submit.prevent="sendReply"
						class="flex items-center gap-3"
					>
						<div class="flex-1 relative">
							<textarea
								v-model="replyInput"
								@input="handleInput"
								@keydown="handleKeydown"
								rows="1"
								placeholder="Nhập tin nhắn phản hồi... (Enter để gửi, Shift+Enter xuống dòng)"
								class="block w-full h-12 bg-[#111726] border border-brand-border rounded-xl px-4 py-3 text-sm text-brand-text placeholder-brand-muted focus:outline-none focus:border-brand-red focus:ring-1 focus:ring-brand-red transition resize-none custom-scrollbar"
								:disabled="isSending"
							></textarea>
						</div>

						<button
							type="submit"
							:disabled="!replyInput.trim() || isSending"
							class="h-12 px-5 rounded-xl bg-brand-red hover:bg-brand-red/90 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg hover:shadow-brand-red/30 cursor-pointer shrink-0"
						>
							<div
								v-if="isSending"
								class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
							></div>
							<template v-else>
								<Send :size="16" />
								<span>Gửi</span>
							</template>
						</button>
					</form>
				</div>
			</template>
		</div>
	</div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
	width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
	background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
	background: #1f293d;
	border-radius: 9999px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
	background: #374151;
}
</style>
