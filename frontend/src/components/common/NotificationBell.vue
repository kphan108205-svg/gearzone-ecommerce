<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { useNotificationStore } from "../../stores/notification.js";
import { useAuthStore } from "../../stores/auth.js";
import {
	Bell,
	CheckCheck,
	ShoppingBag,
	Truck,
	AlertTriangle,
	Inbox,
	Clock,
	ExternalLink,
} from "@lucide/vue";

const props = defineProps({
	target: {
		type: String,
		default: "user", // "user" | "admin"
	},
	variant: {
		type: String,
		default: "client", // "client" | "admin"
	},
});

const router = useRouter();
const notificationStore = useNotificationStore();
const authStore = useAuthStore();

const isOpen = ref(false);
const dropdownRef = ref(null);

const notifications = computed(() => {
	return props.target === "admin"
		? notificationStore.adminNotifications
		: notificationStore.userNotifications;
});

const unreadCount = computed(() => {
	return props.target === "admin"
		? notificationStore.adminUnreadCount
		: notificationStore.userUnreadCount;
});

const isLoading = computed(() => {
	return props.target === "admin"
		? notificationStore.isLoadingAdmin
		: notificationStore.isLoadingUser;
});

const timeAgo = (dateStr) => {
	if (!dateStr) return "";
	const date = new Date(dateStr);
	const now = new Date();
	const diffSec = Math.floor((now - date) / 1000);

	if (diffSec < 60) return "Vừa xong";
	const diffMin = Math.floor(diffSec / 60);
	if (diffMin < 60) return `${diffMin} phút trước`;
	const diffHour = Math.floor(diffMin / 60);
	if (diffHour < 24) return `${diffHour} giờ trước`;

	const startOfToday = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate(),
	);
	const startOfTarget = new Date(
		date.getFullYear(),
		date.getMonth(),
		date.getDate(),
	);
	const calendarDays = Math.round(
		(startOfToday - startOfTarget) / (1000 * 60 * 60 * 24),
	);
	const diffDays = Math.max(Math.floor(diffHour / 24), calendarDays);

	if (diffDays < 7) return `${diffDays} ngày trước`;

	return date.toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const getNotificationIcon = (type) => {
	switch (type) {
		case "order_created":
			return {
				icon: ShoppingBag,
				color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
			};
		case "order_status":
			return {
				icon: Truck,
				color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
			};
		case "low_stock":
			return {
				icon: AlertTriangle,
				color: "text-rose-400 bg-rose-500/10 border-rose-500/20",
			};
		default:
			return {
				icon: Bell,
				color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
			};
	}
};

const toggleDropdown = () => {
	isOpen.value = !isOpen.value;
	if (isOpen.value) {
		if (props.target === "admin") {
			notificationStore.fetchAdminNotifications();
		} else {
			if (authStore.isAuthenticated) {
				notificationStore.fetchUserNotifications();
			}
		}
	}
};

const handleNotificationClick = async (notif) => {
	if (!notif.is_read) {
		if (props.target === "admin") {
			await notificationStore.markAdminAsRead(notif.id);
		} else {
			await notificationStore.markUserAsRead(notif.id);
		}
	}

	isOpen.value = false;

	if (notif.link) {
		router.push(notif.link);
	}
};

const handleMarkAllAsRead = async () => {
	if (props.target === "admin") {
		await notificationStore.markAllAdminAsRead();
	} else {
		await notificationStore.markAllUserAsRead();
	}
};

const handleClickOutside = (e) => {
	if (dropdownRef.value && !dropdownRef.value.contains(e.target)) {
		isOpen.value = false;
	}
};

onMounted(() => {
	document.addEventListener("pointerdown", handleClickOutside);

	if (props.target === "admin") {
		notificationStore.fetchAdminUnreadCount();
	} else {
		if (authStore.isAuthenticated) {
			notificationStore.fetchUserUnreadCount();
		}
	}
});

onUnmounted(() => {
	document.removeEventListener("pointerdown", handleClickOutside);
});
</script>

<template>
	<div class="relative" ref="dropdownRef">
		<button
			v-if="variant === 'client'"
			type="button"
			@click="toggleDropdown"
			class="relative flex flex-col items-center gap-0.5 text-brand-muted hover:text-brand-text transition-colors p-1 cursor-pointer"
			title="Thông báo"
		>
			<div class="relative flex items-center justify-center">
				<Bell :size="22" :class="{ 'text-brand-cyan': isOpen }" />
				<span
					v-if="unreadCount > 0"
					class="absolute -top-1.5 -right-2 bg-brand-red text-white text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold shadow-md shadow-brand-red/40 animate-pulse"
				>
					{{ unreadCount > 99 ? "99+" : unreadCount }}
				</span>
			</div>
			<span class="text-[10px] sm:text-[11px] hidden sm:inline">
				Thông báo
			</span>
		</button>

		<button
			v-else
			type="button"
			@click="toggleDropdown"
			class="relative p-2 rounded-xl bg-brand-border/40 hover:bg-brand-border text-brand-muted hover:text-brand-text transition-colors cursor-pointer"
			:class="{ 'bg-brand-border text-brand-cyan': isOpen }"
			title="Thông báo hệ thống"
		>
			<div class="relative flex items-center justify-center">
				<Bell :size="18" />
				<span
					v-if="unreadCount > 0"
					class="absolute -top-1.5 -right-1.5 bg-brand-red text-white text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold shadow-md shadow-brand-red/40 animate-pulse"
				>
					{{ unreadCount > 99 ? "99+" : unreadCount }}
				</span>
			</div>
		</button>

		<transition
			enter-active-class="transition-all duration-200 ease-out"
			enter-from-class="opacity-0 -translate-y-2 scale-95"
			enter-to-class="opacity-100 translate-y-0 scale-100"
			leave-active-class="transition-all duration-150 ease-in"
			leave-from-class="opacity-100 translate-y-0 scale-100"
			leave-to-class="opacity-0 -translate-y-2 scale-95"
		>
			<div
				v-if="isOpen"
				class="absolute right-0 mt-2.5 w-80 sm:w-96 rounded-2xl bg-[#0d121f] border border-brand-border shadow-2xl z-50 overflow-hidden flex flex-col max-h-130"
			>
				<div
					class="px-4 py-3 bg-[#111726] border-b border-brand-border flex items-center justify-between shrink-0"
				>
					<div class="flex items-center gap-2">
						<h3 class="font-bold text-xs sm:text-sm text-brand-text">
							{{
								target === "admin" ? "Thông báo Quản trị" : "Thông báo của bạn"
							}}
						</h3>
						<span
							v-if="unreadCount > 0"
							class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-brand-red/20 text-brand-red border border-brand-red/30"
						>
							{{ unreadCount }} mới
						</span>
					</div>

					<button
						v-if="unreadCount > 0"
						type="button"
						@click="handleMarkAllAsRead"
						class="text-[11px] text-brand-cyan hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors cursor-pointer"
						title="Đánh dấu tất cả là đã đọc"
					>
						<CheckCheck :size="14" />
						<span>Đọc tất cả</span>
					</button>
				</div>

				<div
					class="flex-1 overflow-y-auto divide-y divide-brand-border/40 no-scrollbar"
				>
					<div v-if="isLoading" class="p-4 space-y-3">
						<div
							v-for="i in 3"
							:key="i"
							class="flex items-start gap-3 animate-pulse"
						>
							<div class="w-8 h-8 rounded-xl bg-brand-border/60 shrink-0"></div>
							<div class="flex-1 space-y-1.5">
								<div class="h-3.5 bg-brand-border/60 rounded w-3/4"></div>
								<div class="h-3 bg-brand-border/40 rounded w-full"></div>
								<div class="h-2.5 bg-brand-border/30 rounded w-1/3"></div>
							</div>
						</div>
					</div>

					<div
						v-else-if="target === 'user' && !authStore.isAuthenticated"
						class="p-8 text-center space-y-3"
					>
						<div
							class="w-12 h-12 rounded-2xl bg-brand-border/40 text-brand-muted flex items-center justify-center mx-auto"
						>
							<Bell :size="24" />
						</div>
						<p class="text-xs text-brand-muted">
							Vui lòng đăng nhập để xem thông báo đơn hàng và tài khoản của bạn!
						</p>
						<router-link
							to="/login"
							@click="isOpen = false"
							class="inline-block px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-colors"
						>
							Đăng nhập ngay
						</router-link>
					</div>

					<div
						v-else-if="notifications.length === 0"
						class="p-8 text-center space-y-2"
					>
						<div
							class="w-12 h-12 rounded-2xl bg-brand-border/40 text-brand-muted flex items-center justify-center mx-auto"
						>
							<Inbox :size="24" />
						</div>
						<h4 class="text-xs font-bold text-brand-text">
							Chưa có thông báo nào
						</h4>
						<p class="text-[11px] text-brand-muted">
							{{
								target === "admin"
									? "Các hoạt động đơn hàng mới và cảnh báo sẽ xuất hiện tại đây."
									: "Bạn sẽ nhận được thông báo khi đơn hàng có thay đổi trạng thái."
							}}
						</p>
					</div>

					<div
						v-for="item in notifications"
						:key="item.id"
						@click="handleNotificationClick(item)"
						class="p-3.5 flex items-start gap-3 transition-colors cursor-pointer group hover:bg-[#151c2e]"
						:class="
							item.is_read ? 'opacity-70 hover:opacity-100' : 'bg-brand-cyan/5'
						"
					>
						<div
							class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border mt-0.5"
							:class="getNotificationIcon(item.type).color"
						>
							<component :is="getNotificationIcon(item.type).icon" :size="16" />
						</div>

						<div class="flex-1 min-w-0">
							<div class="flex items-center justify-between gap-2 mb-0.5">
								<h4
									class="text-xs font-bold text-brand-text truncate group-hover:text-brand-cyan transition-colors"
									:class="{ 'font-black': !item.is_read }"
								>
									{{ item.title }}
								</h4>
								<span
									v-if="!item.is_read"
									class="w-2 h-2 rounded-full bg-brand-red shrink-0 shadow-sm shadow-brand-red"
								></span>
							</div>

							<p
								class="text-[11px] text-brand-muted line-clamp-2 leading-relaxed"
							>
								{{ item.content }}
							</p>

							<div
								class="flex items-center gap-1.5 mt-1.5 text-[10px] text-brand-muted/70"
							>
								<Clock :size="11" />
								<span>{{ timeAgo(item.created_at) }}</span>
							</div>
						</div>
					</div>
				</div>

				<div
					v-if="notifications.length > 0"
					class="p-2.5 bg-[#111726] border-t border-brand-border text-center shrink-0"
				>
					<router-link
						:to="target === 'admin' ? '/admin/orders' : '/orders'"
						@click="isOpen = false"
						class="text-[11px] font-bold text-brand-cyan hover:text-cyan-300 inline-flex items-center gap-1 transition-colors"
					>
						<span>{{
							target === "admin"
								? "Xem tất cả đơn hàng quản trị"
								: "Xem tất cả đơn hàng đã mua"
						}}</span>
						<ExternalLink :size="12" />
					</router-link>
				</div>
			</div>
		</transition>
	</div>
</template>
