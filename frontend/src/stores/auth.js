import { defineStore } from "pinia";
import { ref, computed } from "vue";

export const useAuthStore = defineStore("auth", () => {
	const token = ref(localStorage.getItem("gz_token") || null);

	const defaultUser = {
		id: 1,
		name: "Trần Minh Quân",
		email: "minhquan.gaming@gearzone.vn",
		phone: "0912345678",
		rank: "VIP 1",
		role: "customer",
	};

	const savedUser = localStorage.getItem("gz_user");
	const user = ref(savedUser ? JSON.parse(savedUser) : defaultUser);

	const isAuthenticated = computed(() => !!token.value || !!user.value);

	const setAuth = (userData, userToken = "mock_jwt_token") => {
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
