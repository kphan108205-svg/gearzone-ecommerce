import { defineStore } from "pinia";
import { ref, computed } from "vue";

export const useAuthStore = defineStore("auth", () => {
	const token = ref(localStorage.getItem("gz_token") || null);

	const savedUser = localStorage.getItem("gz_user");
	const user = ref(savedUser ? JSON.parse(savedUser) : null);

	const isAuthenticated = computed(() => !!token.value && !!user.value);

	const setAuth = (userData, userToken) => {
		token.value = userToken;
		user.value = userData;

		localStorage.setItem("gz_token", userToken);
		localStorage.setItem("gz_user", JSON.stringify(userData));
	};

	const logout = () => {
		user.value = null;
		token.value = null;

		localStorage.removeItem("gz_token");
		localStorage.removeItem("gz_user");
	};

	return {
		token,
		user,
		isAuthenticated,
		setAuth,
		logout,
	};
});
