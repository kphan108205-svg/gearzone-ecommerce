import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useChatStore } from "./chat";
import { useNotificationStore } from "./notification";

export const useAuthStore = defineStore("auth", () => {
	const token = ref(
		localStorage.getItem("gz_client_token") ||
			localStorage.getItem("gz_token") ||
			null,
	);

	const savedUser = localStorage.getItem("gz_user");
	const user = ref(savedUser ? JSON.parse(savedUser) : null);

	const isAuthenticated = computed(() => !!token.value && !!user.value);

	const setAuth = (userData, userToken) => {
		token.value = userToken;
		user.value = userData;

		localStorage.setItem("gz_client_token", userToken);
		localStorage.setItem("gz_token", userToken);
		localStorage.setItem("gz_user", JSON.stringify(userData));

		localStorage.removeItem("gz_admin_token");
		localStorage.removeItem("gz_staff");

		try {
			const chatStore = useChatStore();
			chatStore.disconnectSocket();
			chatStore.initSocket();
			chatStore.fetchMyMessages();

			const notifStore = useNotificationStore();
			notifStore.fetchUserUnreadCount();
		} catch (error) {}
	};

	const logout = () => {
		user.value = null;
		token.value = null;

		localStorage.removeItem("gz_client_token");
		localStorage.removeItem("gz_token");
		localStorage.removeItem("gz_user");

		try {
			const chatStore = useChatStore();
			chatStore.disconnectSocket();

			const notifStore = useNotificationStore();
			notifStore.resetUser();
		} catch (error) {}
	};

	return {
		token,
		user,
		isAuthenticated,
		setAuth,
		logout,
	};
});
