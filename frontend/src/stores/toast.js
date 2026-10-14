import { defineStore } from "pinia";
import { ref, warn } from "vue";

export const useToastStore = defineStore("toast", () => {
	const toasts = ref([]);

	const removeToast = (id) => {
		toasts.value = toasts.value.filter((toast) => toast.id !== id);
	};

	const addToast = ({ message, type = "success", duration = 3000 }) => {
		const id = Date.now() + Math.random();

		toasts.value.push({ id, message, type });

		if (duration > 0) {
			setTimeout(() => {
				removeToast(id);
			}, duration);
		}
	};

	const success = (message, duration = 3000) => {
		addToast({ message, type: "success", duration });
	};

	const error = (message, duration = 3500) => {
		addToast({ message, type: "error", duration });
	};

	const warning = (message, duration = 3000) => {
		addToast({ message, type: "warning", duration });
	};

	const info = (message, duration = 3000) => {
		addToast({ message, type: "info", duration });
	};

	return {
		toasts,
		addToast,
		removeToast,
		success,
		error,
		warning,
		info,
	};
});
