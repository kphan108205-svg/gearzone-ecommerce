<script setup>
import { ref, computed, nextTick, watch, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import {
	MessageSquareText,
	X,
	Send,
	Headphones,
	Sparkles,
	Minus,
	LogIn,
	RotateCcw,
	ExternalLink,
	Bot,
	Zap,
} from "@lucide/vue";
import { marked } from "marked";
import { useChatStore } from "../../stores/chat";
import { useAuthStore } from "../../stores/auth";
import { useAiChatStore } from "../../stores/aiChat";

const router = useRouter();
const chatStore = useChatStore();
const authStore = useAuthStore();
const aiChatStore = useAiChatStore();

const activeTab = ref("ai");
const messageInput = ref("");
const messagesContainer = ref(null);
let typingDebounce = null;

const isAuthenticated = computed(() => authStore.isAuthenticated);

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const getImageUrl = (url) => {
	if (!url) return "https://placehold.co/120x120/162035/white?text=GearZone";
	if (url.startsWith("http://") || url.startsWith("https://")) return url;
	return `http://localhost:5000${url.startsWith("/") ? "" : "/"}${url}`;
};

const renderMarkdown = (text) => {
	if (!text) return "";
	try {
		return marked.parse(text, { breaks: true, gfm: true });
	} catch {
		return text;
	}
};

const handleContentClick = (event) => {
	const target = event.target.closest("a");
	if (!target) return;
	event.preventDefault();
	const href = target.getAttribute("href");
	if (href && href.startsWith("/products/")) {
		router.push(href);
	}
};

const goToProduct = (slug) => {
	if (slug) {
		router.push(`/products/${slug}`);
	}
};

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
	() => [
		aiChatStore.messages.length,
		aiChatStore.isLoading,
		chatStore.messages.length,
		activeTab.value,
	],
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
		if (isTyping && chatStore.isOpen && activeTab.value === "staff") {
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
	if (activeTab.value === "staff") {
		chatStore.sendTyping();
		if (typingDebounce) clearTimeout(typingDebounce);
		typingDebounce = setTimeout(() => {
			chatStore.sendStopTyping();
		}, 1500);
	}
};

const handleSend = async () => {
	const text = messageInput.value.trim();
	if (!text) return;
	messageInput.value = "";
	if (activeTab.value === "ai") {
		if (aiChatStore.isLoading) return;
		await aiChatStore.sendMessage(text);
		scrollToBottom(true);
	} else {
		if (chatStore.isSending) return;
		chatStore.sendStopTyping();
		try {
			await chatStore.sendMessage(text);
			scrollToBottom(true);
		} catch (error) {
			console.error("Gửi tin nhắn thất bại:", error);
		}
	}
};

const selectPrompt = (promptText) => {
	messageInput.value = "";
	aiChatStore.sendMessage(promptText);
	scrollToBottom(true);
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
				class="mb-3 w-95 sm:w-105 max-w-[calc(100vw-2rem)] h-145 max-h-[calc(100vh-6.5rem)] rounded-2xl bg-[#0b0f19] border border-brand-border/90 shadow-2xl flex flex-col overflow-hidden backdrop-blur-2xl"
			>
				<div
					class="p-3.5 bg-linear-to-r from-[#101726] via-[#151f33] to-[#0d1322] border-b border-brand-border/80 flex items-center justify-between shrink-0"
				>
					<div class="flex items-center gap-3">
						<div class="relative">
							<div
								v-if="activeTab === 'ai'"
								class="w-10 h-10 rounded-xl bg-linear-to-br from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20"
							>
								<Sparkles :size="20" class="animate-pulse" />
							</div>
							<div
								v-else
								class="w-10 h-10 rounded-xl bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center text-white shadow-md shadow-brand-red/20"
							>
								<Headphones :size="20" />
							</div>
							<span
								class="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#0c101a] animate-pulse"
								title="Sẵn sàng phản hồi"
							></span>
						</div>
						<div>
							<h3
								class="font-bold text-sm text-white flex items-center gap-1.5 font-display tracking-wide"
							>
								<span v-if="activeTab === 'ai'">Trợ lý ảo GearZone</span>
								<span v-else>Hỗ trợ trực tuyến</span>
							</h3>
							<p class="text-xs text-brand-muted flex items-center gap-1">
								<template v-if="activeTab === 'ai'">
									<span class="text-cyan-400">Tư vấn tự động 24/7</span>
								</template>
								<template v-else>
									<span
										v-if="chatStore.conversation?.agent_name"
										class="text-brand-cyan"
									>
										Tư vấn viên: {{ chatStore.conversation.agent_name }}
									</span>
									<span v-else>Sẵn sàng giải đáp</span>
								</template>
							</p>
						</div>
					</div>
					<div class="flex items-center gap-1">
						<button
							v-if="activeTab === 'ai'"
							type="button"
							@click="aiChatStore.clearHistory"
							class="p-1.5 rounded-lg text-brand-muted hover:text-cyan-400 hover:bg-cyan-500/10 transition cursor-pointer"
							title="Làm mới cuộc trò chuyện AI"
						>
							<RotateCcw :size="15" />
						</button>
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
					class="px-3 py-1.5 bg-[#090d16] border-b border-brand-border/70 flex gap-2 shrink-0"
				>
					<button
						type="button"
						@click="activeTab = 'ai'"
						:class="[
							'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer',
							activeTab === 'ai'
								? 'bg-linear-to-r from-cyan-500/20 via-blue-500/20 to-cyan-500/10 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
								: 'text-brand-muted hover:text-white hover:bg-brand-border/30 border border-transparent',
						]"
					>
						<Sparkles :size="13" />
						<span>Trợ lý AI</span>
					</button>

					<button
						type="button"
						@click="activeTab = 'staff'"
						:class="[
							'flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer relative',
							activeTab === 'staff'
								? 'bg-linear-to-r from-brand-red/20 via-orange-500/20 to-brand-red/10 text-brand-red border border-brand-red/40 shadow-sm shadow-brand-red/10'
								: 'text-brand-muted hover:text-white hover:bg-brand-border/30 border border-transparent',
						]"
					>
						<Headphones :size="13" />
						<span>Tư vấn viên</span>
						<span
							v-if="chatStore.unreadCount > 0 && activeTab !== 'staff'"
							class="w-2 h-2 rounded-full bg-brand-red animate-pulse"
							title="Có tin nhắn mới"
						></span>
					</button>
				</div>
				<div
					ref="messagesContainer"
					class="flex-1 p-3.5 overflow-y-auto space-y-3.5 text-sm custom-scrollbar bg-[#080c14]/90"
					@click="handleContentClick"
				>
					<template v-if="activeTab === 'ai'">
						<div
							v-for="msg in aiChatStore.messages"
							:key="msg.id"
							class="flex flex-col"
						>
							<div
								v-if="msg.role === 'user'"
								class="flex flex-col items-end gap-1 ml-10"
							>
								<div
									class="px-4 py-2.5 rounded-2xl rounded-tr-xs bg-linear-to-r from-cyan-600 to-blue-600 text-white text-xs sm:text-sm font-normal shadow-md leading-relaxed wrap-break-words max-w-full"
								>
									{{ msg.text }}
								</div>
								<span class="text-[10px] text-brand-muted/70 px-1">
									{{ formatTime(msg.timestamp) }}
								</span>
							</div>
							<div v-else class="flex items-start gap-2.5 mr-4">
								<div
									class="w-7 h-7 rounded-lg bg-linear-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm shadow-cyan-500/20"
								>
									<Bot :size="15" />
								</div>
								<div class="flex flex-col gap-2 max-w-[calc(100%-2.25rem)]">
									<div
										class="px-3.5 py-2.5 rounded-2xl rounded-tl-xs bg-[#121929] border border-brand-border/80 text-brand-text text-xs sm:text-sm leading-relaxed wrap-break-words shadow-sm ai-markdown"
										v-html="renderMarkdown(msg.text)"
									></div>
									<div
										v-if="
											msg.suggested_products &&
											msg.suggested_products.length > 0
										"
										class="space-y-1.5 pt-1"
									>
										<div
											class="text-[11px] font-bold text-cyan-400 flex items-center gap-1"
										>
											<Zap :size="12" /> Gợi ý sản phẩm:
										</div>
										<div
											v-for="product in msg.suggested_products"
											:key="product.id"
											@click="goToProduct(product.slug)"
											class="group p-2 rounded-xl bg-[#0f1626] border border-cyan-500/20 hover:border-cyan-400/60 transition-all duration-200 cursor-pointer flex items-center justify-between gap-2.5 shadow-sm"
										>
											<div class="flex items-center gap-2.5 min-w-0">
												<img
													:src="getImageUrl(product.thumbnail)"
													:alt="product.name"
													class="w-12 h-12 rounded-lg object-cover bg-[#090d16] border border-brand-border/60 shrink-0 group-hover:scale-105 transition-transform"
												/>
												<div class="min-w-0">
													<p
														class="text-xs font-semibold text-white truncate group-hover:text-cyan-300 transition-colors"
													>
														{{ product.name }}
													</p>
													<div class="flex items-center gap-2 mt-0.5">
														<span class="text-xs font-bold text-brand-red">
															{{ formatPrice(product.price) }}
														</span>
														<span
															v-if="product.stock_quantity > 0"
															class="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
														>
															Còn hàng
														</span>
														<span
															v-else
															class="text-[10px] px-1.5 py-0.2 rounded bg-zinc-500/20 text-zinc-400"
														>
															Tạm hết
														</span>
													</div>
												</div>
											</div>
											<div
												class="w-7 h-7 rounded-lg bg-cyan-500/10 group-hover:bg-cyan-500 text-cyan-400 group-hover:text-black flex items-center justify-center shrink-0 transition-all"
											>
												<ExternalLink :size="13" />
											</div>
										</div>
									</div>
									<button
										v-if="msg.handover_to_staff"
										type="button"
										@click="activeTab = 'staff'"
										class="mt-0.5 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-brand-red/15 hover:bg-brand-red text-brand-red hover:text-white border border-brand-red/30 text-xs font-bold transition-all cursor-pointer w-fit"
									>
										<Headphones :size="13" />
										<span>Chuyển sang gặp Tư vấn viên</span>
									</button>
									<span class="text-[10px] text-brand-muted px-1">
										{{ formatTime(msg.timestamp) }}
									</span>
								</div>
							</div>
						</div>
						<div
							v-if="aiChatStore.isLoading"
							class="flex items-center gap-2 text-xs text-brand-muted pt-1"
						>
							<div
								class="w-6 h-6 rounded-lg bg-[#121929] border border-brand-border flex items-center justify-center text-cyan-400"
							>
								<Sparkles :size="12" class="animate-spin" />
							</div>
							<div
								class="flex items-center gap-1.5 bg-[#121929] px-3 py-1.5 rounded-full border border-brand-border/70"
							>
								<span
									class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce"
								></span>
								<span
									class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.2s]"
								></span>
								<span
									class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:0.4s]"
								></span>
								<span class="text-[11px] text-cyan-300 ml-1.5 font-medium">
									AI đang soạn câu trả lời...
								</span>
							</div>
						</div>
						<div
							v-if="aiChatStore.messages.length <= 2 && !aiChatStore.isLoading"
							class="pt-2 space-y-1.5"
						>
							<p
								class="text-[11px] text-brand-muted flex items-center gap-1 font-medium"
							>
								<Sparkles :size="11" class="text-cyan-400" /> Gợi ý câu hỏi:
							</p>
							<div class="flex flex-col gap-1.5">
								<button
									v-for="(prompt, idx) in aiChatStore.suggestedPrompts"
									:key="idx"
									type="button"
									@click="selectPrompt(prompt)"
									class="text-left text-xs px-3 py-2 rounded-xl bg-[#111728] hover:bg-[#16213a] text-brand-text/90 hover:text-cyan-300 border border-brand-border/60 hover:border-cyan-500/40 transition-all cursor-pointer truncate"
								>
									{{ prompt }}
								</button>
							</div>
						</div>
					</template>
					<template v-else>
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
									Đăng nhập để gặp nhân viên
								</h4>
								<p class="text-xs text-brand-muted leading-relaxed">
									Vui lòng đăng nhập để nhân viên hỗ trợ tra cứu đơn hàng và
									giải đáp chi tiết cho bạn.
								</p>
							</div>
							<div class="flex flex-col gap-2 w-full max-w-xs">
								<button
									type="button"
									@click="goToLogin"
									class="w-full px-5 py-2.5 rounded-xl bg-linear-to-r from-brand-red to-red-600 hover:from-red-600 hover:to-brand-red text-white text-xs font-bold shadow-lg shadow-brand-red/25 hover:shadow-brand-red/40 transition-all cursor-pointer flex items-center justify-center gap-2"
								>
									<LogIn :size="14" />
									Đăng nhập ngay
								</button>
								<button
									type="button"
									@click="activeTab = 'ai'"
									class="w-full px-4 py-2 rounded-xl bg-brand-border/30 hover:bg-brand-border/60 text-cyan-300 text-xs font-medium transition cursor-pointer flex items-center justify-center gap-1.5"
								>
									<Sparkles :size="13" /> Hỏi nhanh với Trợ lý AI
								</button>
							</div>
						</div>
						<template v-else>
							<div
								class="p-3 rounded-xl bg-[#131b2e] border border-brand-border/60 text-xs text-brand-muted space-y-1"
							>
								<p
									class="font-semibold text-brand-cyan flex items-center gap-1.5"
								>
									<Headphones :size="13" /> Hỗ trợ khách hàng
								</p>
								<p>
									Gửi câu hỏi về đơn hàng hoặc kỹ thuật, nhân viên sẽ phản hồi
									bạn ngay.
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
									<span class="text-[11px] text-brand-muted ml-1.5 not-italic">
										Tư vấn viên đang soạn tin...
									</span>
								</div>
							</div>
						</template>
					</template>
				</div>
				<div
					v-if="activeTab === 'ai' || isAuthenticated"
					class="p-3 bg-[#0d121f] border-t border-brand-border/80 shrink-0"
				>
					<form @submit.prevent="handleSend" class="flex items-center gap-2">
						<input
							type="text"
							v-model="messageInput"
							@input="handleInput"
							@keydown="handleKeydown"
							:placeholder="
								activeTab === 'ai'
									? 'Nhập câu hỏi tư vấn... (Enter để gửi)'
									: 'Nhập tin nhắn... (Enter để gửi)'
							"
							class="flex-1 h-11 bg-[#141b2b] border border-brand-border rounded-xl px-4 text-xs sm:text-sm text-brand-text placeholder-brand-muted focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition"
							maxlength="1000"
							:disabled="
								activeTab === 'ai' ? aiChatStore.isLoading : chatStore.isSending
							"
						/>
						<button
							type="submit"
							:disabled="
								!messageInput.trim() ||
								(activeTab === 'ai'
									? aiChatStore.isLoading
									: chatStore.isSending)
							"
							:class="[
								'w-11 h-11 rounded-xl text-white flex items-center justify-center transition shadow-lg cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed',
								activeTab === 'ai'
									? 'bg-linear-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 shadow-cyan-500/20'
									: 'bg-brand-red hover:bg-red-600 shadow-brand-red/20',
							]"
							:title="activeTab === 'ai' ? 'Gửi cho AI' : 'Gửi cho nhân viên'"
						>
							<div
								v-if="
									activeTab === 'ai'
										? aiChatStore.isLoading
										: chatStore.isSending
								"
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
			class="relative w-14 h-14 rounded-full bg-linear-to-br from-brand-red via-red-600 to-orange-600 text-white flex items-center justify-center shadow-[0_4px_24px_rgba(239,68,68,0.45)] hover:shadow-[0_4px_30px_rgba(239,68,68,0.65)] hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer border border-red-400/30 group"
			:title="chatStore.isOpen ? 'Đóng chat' : 'Tư vấn & Hỗ trợ'"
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
				<span
					class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"
				></span>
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

:deep(.ai-markdown) {
	line-height: 1.6;
}
:deep(.ai-markdown p) {
	margin-bottom: 0.5rem;
}
:deep(.ai-markdown p:last-child) {
	margin-bottom: 0;
}
:deep(.ai-markdown strong) {
	color: #ffffff;
	font-weight: 700;
}
:deep(.ai-markdown ul) {
	list-style-type: disc;
	padding-left: 1.25rem;
	margin: 0.35rem 0;
}
:deep(.ai-markdown ol) {
	list-style-type: decimal;
	padding-left: 1.25rem;
	margin: 0.35rem 0;
}
:deep(.ai-markdown li) {
	margin-bottom: 0.25rem;
}
:deep(.ai-markdown a) {
	color: #38bdf8;
	font-weight: 600;
	text-decoration: underline;
	text-underline-offset: 2px;
	transition: color 0.15s ease;
}
:deep(.ai-markdown a:hover) {
	color: #7dd3fc;
}
:deep(.ai-markdown code) {
	background-color: #1e293b;
	color: #f1f5f9;
	padding: 0.15rem 0.35rem;
	border-radius: 0.25rem;
	font-size: 0.85em;
}
</style>
