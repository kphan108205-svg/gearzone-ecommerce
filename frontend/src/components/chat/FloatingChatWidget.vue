<script setup>
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import {
	MessageSquareText,
	X,
	Send,
	Headphones,
	User,
	Sparkles,
	Minus,
	LogIn,
} from "@lucide/vue";
import { useChatStore } from "../../stores/chat";
import { useAuthStore } from "../../stores/auth";

const router = useRouter();
const chatStore = useChatStore();
const authStore = useAuthStore();

const messageInput = ref("");
const messagesContainer = ref(null);
let typingDebounce = null;

const isAuthenticated = computed(() => authStore.isAuthenticated);

const scrollToBottom = async (smooth = true) => {
	await nextTick();
	if (messagesContainer.value) {
		messagesContainer.value.scrollTo({
			top: messagesContainer.value.scrollHeight,
			behavior: smooth ? "smooth" : "auto",
		});
	}
};

watch(
	() => chatStore.messages.length,
	() => {
		if (chatStore.isOpen) {
			scrollToBottom(true);
		}
	},
);

watch(
	() => chatStore.isOpen,
	(isOpen) => {
		if (isOpen) {
			scrollToBottom(false);
		}
	},
);

watch(
	() => chatStore.isAgentTyping,
	(isTyping) => {
		if (isTyping && chatStore.isOpen) {
			scrollToBottom(true);
		}
	},
);

watch(
	() => authStore.token,
	(newToken) => {
		if (newToken) {
			chatStore.initSocket();
			chatStore.fetchMyMessages();
		} else {
			chatStore.disconnectSocket();
		}
	},
	{ immediate: true },
);

onUnmounted(() => {
	if (typingDebounce) clearTimeout(typingDebounce);
});

const handleInput = () => {
	chatStore.sendTyping();
	if (typingDebounce) clearTimeout(typingDebounce);
	typingDebounce = setTimeout(() => {
		chatStore.sendStopTyping();
	}, 1500);
};

const handleSend = async () => {
	const text = messageInput.value.trim();
	if (!text || chatStore.isSending) return;

	messageInput.value = "";
	chatStore.sendStopTyping();

	try {
		await chatStore.sendMessage(text);
		scrollToBottom(true);
	} catch (error) {
		console.error("Gửi tin nhắn thất bại:", error);
	}
};

const handleKeydown = (e) => {
	if (e.key === "Enter" && !e.shiftKey) {
		e.preventDefault();
		handleSend();
	}
};

const goToLogin = () => {
	chatStore.closeChat();
	router.push("/login");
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
</script>

<template>
	<div class="fixed bottom-6 right-6 z-50 flex flex-col items-end">
		<transition
			enter-active-class="transition duration-300 ease-out transform"
			enter-from-class="opacity-0 translate-y-6 scale-95"
			enter-to-class="opacity-100 translate-y-0 scale-100"
			leave-active-class="transition duration-200 ease-in transform"
			leave-from-class="opacity-100 translate-y-0 scale-100"
			leave-to-class="opacity-0 translate-y-6 scale-95"
		>
			<div
				v-if="chatStore.isOpen"
				class="mb-3 w-92.5 sm:w-102.5 max-w-[calc(100vw-2rem)] h-135 max-h-[calc(100vh-7rem)] rounded-2xl bg-[#0c101a] border border-brand-border shadow-2xl flex flex-col overflow-hidden backdrop-blur-xl"
			>
				<div
					class="p-4 bg-linear-to-r from-[#111827] via-[#161f33] to-[#0c101a] border-b border-brand-border/80 flex items-center justify-between shrink-0"
				>
					<div class="flex items-center gap-3">
						<div class="relative">
							<div
								class="w-10 h-10 rounded-xl bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center text-white shadow-md shadow-brand-red/20"
							>
								<Headphones :size="20" />
							</div>
							<span
								class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#0c101a] animate-pulse"
								title="Đang hoạt động"
							></span>
						</div>
						<div>
							<h3
								class="font-bold text-sm text-white flex items-center gap-1.5 font-display tracking-wide"
							>
								GearZone CSKH
								<Sparkles :size="13" class="text-brand-cyan" />
							</h3>
							<p class="text-xs text-brand-muted">
								<span
									v-if="chatStore.conversation?.agent_name"
									class="text-brand-cyan"
								>
									Tư vấn viên: {{ chatStore.conversation.agent_name }}
								</span>
								<span v-else>Hỗ trợ trực tuyến 24/7</span>
							</p>
						</div>
					</div>

					<div class="flex items-center gap-1">
						<button
							type="button"
							@click="chatStore.closeChat()"
							class="p-1.5 rounded-lg text-brand-muted hover:text-white hover:bg-brand-border/50 transition cursor-pointer"
							title="Thu nhỏ"
						>
							<Minus :size="16" />
						</button>
						<button
							type="button"
							@click="chatStore.closeChat()"
							class="p-1.5 rounded-lg text-brand-muted hover:text-brand-red hover:bg-brand-red/10 transition cursor-pointer"
							title="Đóng"
						>
							<X :size="16" />
						</button>
					</div>
				</div>

				<div
					ref="messagesContainer"
					class="flex-1 p-4 overflow-y-auto space-y-3.5 text-sm custom-scrollbar bg-[#090d16]/80"
				>
					<div
						v-if="!isAuthenticated"
						class="h-full flex flex-col items-center justify-center text-center p-6 space-y-4"
					>
						<div
							class="w-14 h-14 rounded-2xl bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red shadow-lg shadow-brand-red/10"
						>
							<LogIn :size="28" />
						</div>
						<div>
							<h4 class="font-bold text-white mb-1 font-display">
								Đăng nhập để trò chuyện
							</h4>
							<p class="text-xs text-brand-muted leading-relaxed">
								Vui lòng đăng nhập vào tài khoản của bạn để kết nối với tư vấn
								viên hỗ trợ đơn hàng và sản phẩm.
							</p>
						</div>
						<button
							type="button"
							@click="goToLogin"
							class="px-5 py-2.5 rounded-xl bg-linear-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-brand-red text-white text-xs font-bold shadow-lg shadow-brand-red/25 hover:shadow-brand-red/40 transition-all cursor-pointer flex items-center gap-2"
						>
							<LogIn :size="14" />
							Đăng nhập ngay
						</button>
					</div>

					<template v-else>
						<div
							class="p-3.5 rounded-xl bg-[#131b2e] border border-brand-border/60 text-xs text-brand-muted space-y-1.5"
						>
							<p
								class="font-semibold text-brand-cyan flex items-center gap-1.5"
							>
								<Sparkles :size="13" /> Chào mừng bạn đến với Live Chat
								GearZone!
							</p>
							<p>
								Hãy gửi câu hỏi về sản phẩm, đơn hàng hoặc kỹ thuật, chuyên viên
								hỗ trợ sẽ phản hồi trong giây lát.
							</p>
						</div>

						<div
							v-if="chatStore.isLoading"
							class="py-6 flex justify-center items-center text-xs text-brand-muted gap-2"
						>
							<div
								class="w-4 h-4 border-2 border-brand-red border-t-transparent rounded-full animate-spin"
							></div>
							Đang tải tin nhắn...
						</div>

						<div
							v-for="msg in chatStore.messages"
							:key="msg.id || msg.created_at"
							class="flex flex-col"
						>
							<div
								v-if="msg.sender_type === 'system'"
								class="my-2 flex justify-center"
							>
								<span
									class="px-3 py-1 rounded-full bg-brand-border/40 border border-brand-border/60 text-brand-muted text-[11px] text-center max-w-[85%]"
								>
									{{ msg.message }}
								</span>
							</div>

							<div
								v-else-if="msg.sender_type === 'user'"
								class="flex flex-col items-end gap-1 ml-10"
							>
								<div
									class="px-4 py-2.5 rounded-2xl rounded-tr-xs bg-linear-to-r from-red-600 to-brand-red text-white text-xs sm:text-sm font-normal shadow-md leading-relaxed wrap-break-words max-w-full"
								>
									{{ msg.message }}
								</div>
								<span class="text-[10px] text-brand-muted/70 px-1">
									{{ formatTime(msg.created_at) }}
								</span>
							</div>

							<div
								v-else-if="msg.sender_type === 'staff'"
								class="flex items-start gap-2.5 mr-10"
							>
								<div
									class="w-7 h-7 rounded-lg bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center text-white shrink-0 mt-0.5 text-xs font-bold"
								>
									<Headphones :size="14" />
								</div>
								<div class="flex flex-col gap-1 max-w-[calc(100%-2.5rem)]">
									<div
										class="px-4 py-2.5 rounded-2xl rounded-tl-xs bg-[#162035] border border-brand-border/80 text-brand-text text-xs sm:text-sm leading-relaxed wrap-break-words shadow-sm"
									>
										{{ msg.message }}
									</div>
									<span class="text-[10px] text-brand-muted px-1">
										{{ formatTime(msg.created_at) }}
									</span>
								</div>
							</div>
						</div>

						<div
							v-if="chatStore.isAgentTyping"
							class="flex items-center gap-2 text-xs text-brand-muted italic pt-1"
						>
							<div
								class="w-6 h-6 rounded-lg bg-[#162035] border border-brand-border flex items-center justify-center text-brand-cyan text-[10px]"
							>
								<Headphones :size="12" />
							</div>
							<div
								class="flex items-center gap-1 bg-[#162035] px-3 py-1.5 rounded-full border border-brand-border/60"
							>
								<span
									class="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-bounce"
								></span>
								<span
									class="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-bounce [animation-delay:0.2s]"
								></span>
								<span
									class="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-bounce [animation-delay:0.4s]"
								></span>
								<span class="text-[11px] text-brand-muted ml-1.5 not-italic"
									>Tư vấn viên đang soạn tin...</span
								>
							</div>
						</div>
					</template>
				</div>

				<div
					v-if="isAuthenticated"
					class="p-3 bg-[#0d121f] border-t border-brand-border/80 shrink-0"
				>
					<form @submit.prevent="handleSend" class="flex items-center gap-2">
						<input
							type="text"
							v-model="messageInput"
							@input="handleInput"
							@keydown="handleKeydown"
							placeholder="Nhập tin nhắn... (Enter để gửi)"
							class="flex-1 h-11 bg-[#141b2b] border border-brand-border rounded-xl px-4 text-xs sm:text-sm text-brand-text placeholder-brand-muted focus:outline-none focus:border-brand-red focus:ring-1 focus:ring-brand-red transition"
							maxlength="1000"
							:disabled="chatStore.isSending"
						/>
						<button
							type="submit"
							:disabled="!messageInput.trim() || chatStore.isSending"
							class="w-11 h-11 rounded-xl bg-brand-red hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition shadow-lg shadow-brand-red/20 cursor-pointer shrink-0"
							title="Gửi tin nhắn"
						>
							<div
								v-if="chatStore.isSending"
								class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
							></div>
							<Send v-else :size="16" />
						</button>
					</form>
				</div>
			</div>
		</transition>

		<button
			type="button"
			@click="chatStore.toggleChat()"
			class="relative w-14 h-14 rounded-full bg-linear-to-br from-brand-red to-red-600 text-white flex items-center justify-center shadow-[0_4px_24px_rgba(239,68,68,0.45)] hover:shadow-[0_4px_30px_rgba(239,68,68,0.65)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-red-400/30 group"
			:title="chatStore.isOpen ? 'Đóng chat' : 'Hỗ trợ trực tuyến'"
		>
			<X
				v-if="chatStore.isOpen"
				:size="24"
				class="transition-transform duration-300 rotate-0 group-hover:rotate-90"
			/>
			<div v-else class="relative">
				<MessageSquareText
					:size="24"
					class="group-hover:scale-110 transition-transform"
				/>
			</div>

			<span
				v-if="chatStore.unreadCount > 0 && !chatStore.isOpen"
				class="absolute -top-1 -right-1 px-2 py-0.5 min-w-5 h-5 rounded-full bg-brand-cyan text-[#070a11] font-black text-[11px] flex items-center justify-center shadow-lg border-2 border-[#070a11] animate-bounce"
			>
				{{ chatStore.unreadCount > 9 ? "9+" : chatStore.unreadCount }}
			</span>
		</button>
	</div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
	width: 5px;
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
