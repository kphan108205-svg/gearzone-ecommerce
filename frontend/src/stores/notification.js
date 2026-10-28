import { defineStore } from "pinia";
import { ref } from "vue";
import api from "../services/api";
import { initSocket, getSocket } from "../services/socket";

export const useNotificationStore = defineStore("notification", () => {
	const userNotifications = ref([]);
	const userUnreadCount = ref(0);
	const isLoadingUser = ref(false);

	const adminNotifications = ref([]);
	const adminUnreadCount = ref(0);
	const isLoadingAdmin = ref(false);

	let isSocketListenerAttached = false;

	const playNotificationSound = () => {
		try {
			const AudioContextClass =
				window.AudioContext || window.webkitAudioContext;
			if (!AudioContextClass) return;

			const ctx = new AudioContextClass();
			const now = ctx.currentTime;

			const osc1 = ctx.createOscillator();
			const gain1 = ctx.createGain();
			osc1.type = "sine";
			osc1.frequency.setValueAtTime(587.33, now);
			gain1.gain.setValueAtTime(0.08, now);
			gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
			osc1.connect(gain1);
			gain1.connect(ctx.destination);
			osc1.start(now);
			osc1.stop(now + 0.18);

			const osc2 = ctx.createOscillator();
			const gain2 = ctx.createGain();
			osc2.type = "sine";
			osc2.frequency.setValueAtTime(880, now + 0.09);
			gain2.gain.setValueAtTime(0.08, now + 0.09);
			gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
			osc2.connect(gain2);
			gain2.connect(ctx.destination);
			osc2.start(now + 0.09);
			osc2.stop(now + 0.32);
		} catch (error) {}
	};

	const initSocketListeners = () => {
		const s = initSocket();
		if (!s) return;

		if (isSocketListenerAttached) return;

		s.off("new_notification");
		s.on("new_notification", (notif) => {
			if (!notif) return;

			playNotificationSound();

			if (notif.target_type === "admin") {
				const exists = adminNotifications.value.some((n) => n.id === notif.id);
				if (!exists) {
					adminNotifications.value.unshift(notif);
					adminUnreadCount.value++;
				}
			} else {
				const exists = userNotifications.value.some((n) => n.id === notif.id);
				if (!exists) {
					userNotifications.value.unshift(notif);
					userUnreadCount.value++;
				}
			}
		});

		isSocketListenerAttached = true;
	};

	const fetchUserNotifications = async ({ page = 1, limit = 20 } = {}) => {
		isLoadingUser.value = true;
		try {
			const res = await api.get(`/notifications?page=${page}&limit=${limit}`);
			userNotifications.value = res.data?.notifications || [];
			userUnreadCount.value = res.data?.unreadCount || 0;
			initSocketListeners();
		} catch (error) {
			console.error("[Notification] Lỗi tải thông báo khách hàng:", error);
		} finally {
			isLoadingUser.value = false;
		}
	};

	const fetchUserUnreadCount = async () => {
		try {
			const res = await api.get("/notifications/unread-count");
			userUnreadCount.value = res.data?.unreadCount || 0;
			initSocketListeners();
		} catch (error) {
			console.error("[Notification] Lỗi lấy số lượng chưa đọc:", error);
		}
	};

	const markUserAsRead = async (id) => {
		try {
			await api.patch(`/notifications/${id}/read`);
			const notif = userNotifications.value.find((n) => n.id === id);
			if (notif && !notif.is_read) {
				notif.is_read = 1;
				userUnreadCount.value = Math.max(0, userUnreadCount.value - 1);
			}
		} catch (error) {
			console.error("[Notification] Lỗi đánh dấu đã đọc:", error);
		}
	};

	const markAllUserAsRead = async () => {
		try {
			await api.patch("/notifications/read-all");
			userNotifications.value.forEach((n) => {
				n.is_read = 1;
			});
			userUnreadCount.value = 0;
		} catch (error) {
			console.error("[Notification] Lỗi đánh dấu tất cả đã đọc:", error);
		}
	};

	const fetchAdminNotifications = async ({ page = 1, limit = 20 } = {}) => {
		isLoadingAdmin.value = true;
		try {
			const res = await api.get(
				`/notifications/admin?page=${page}&limit=${limit}`,
			);
			adminNotifications.value = res.data?.notifications || [];
			adminUnreadCount.value = res.data?.unreadCount || 0;
			initSocketListeners();
		} catch (error) {
			console.error("[Notification] Lỗi tải thông báo admin:", error);
		} finally {
			isLoadingAdmin.value = false;
		}
	};

	const fetchAdminUnreadCount = async () => {
		try {
			const res = await api.get("/notifications/admin/unread-count");
			adminUnreadCount.value = res.data?.unreadCount || 0;
			initSocketListeners();
		} catch (error) {
			console.error("[Notification] Lỗi lấy số lượng admin chưa đọc:", error);
		}
	};

	const markAdminAsRead = async (id) => {
		try {
			await api.patch(`/notifications/admin/${id}/read`);
			const notif = adminNotifications.value.find((n) => n.id === id);
			if (notif && !notif.is_read) {
				notif.is_read = 1;
				adminUnreadCount.value = Math.max(0, adminUnreadCount.value - 1);
			}
		} catch (error) {
			console.error("[Notification] Lỗi đánh dấu đã đọc admin:", error);
		}
	};

	const markAllAdminAsRead = async () => {
		try {
			await api.patch("/notifications/admin/read-all");
			adminNotifications.value.forEach((n) => {
				n.is_read = 1;
			});
			adminUnreadCount.value = 0;
		} catch (error) {
			console.error("[Notification] Lỗi đánh dấu tất cả đã đọc admin:", error);
		}
	};

	const resetUser = () => {
		userNotifications.value = [];
		userUnreadCount.value = 0;
		isSocketListenerAttached = false;
	};

	const resetAdmin = () => {
		adminNotifications.value = [];
		adminUnreadCount.value = 0;
		isSocketListenerAttached = false;
	};

	return {
		userNotifications,
		userUnreadCount,
		isLoadingUser,
		adminNotifications,
		adminUnreadCount,
		isLoadingAdmin,
		playNotificationSound,
		initSocketListeners,
		fetchUserNotifications,
		fetchUserUnreadCount,
		markUserAsRead,
		markAllUserAsRead,
		fetchAdminNotifications,
		fetchAdminUnreadCount,
		markAdminAsRead,
		markAllAdminAsRead,
		resetUser,
		resetAdmin,
	};
});
