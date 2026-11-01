import axios from "axios";

const api = axios.create({
	baseURL: "http://localhost:5000/api",
	headers: {
		"Content-Type": "application/json",
	},
});

//* Tự động gắn token vào header theo ngữ cảnh
api.interceptors.request.use(
	(config) => {
		const isAdminContext =
			config.url?.startsWith("/admin") ||
			config.url?.startsWith("admin") ||
			(typeof window !== "undefined" &&
				window.location.pathname.startsWith("/admin"));

		let token = null;
		if (isAdminContext) {
			token =
				localStorage.getItem("gz_admin_token") ||
				localStorage.getItem("gz_token");
		} else {
			token =
				localStorage.getItem("gz_client_token") ||
				localStorage.getItem("gz_token");
		}

		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}

		return config;
	},
	(error) => Promise.reject(error),
);

//* Chuẩn hóa dữ liệu trả về và bắt lỗi
api.interceptors.response.use(
	(response) => response.data,
	(error) => {
		const status = error.response?.status;

		if (status === 401 && typeof window !== "undefined") {
			const currentPath = window.location.pathname;

			if (currentPath.startsWith("/admin") && currentPath !== "/admin/login") {
				localStorage.removeItem("gz_admin_token");
				localStorage.removeItem("gz_staff");
				window.location.href = "/admin/login?session_expired=1";
			} else if (
				["/checkout", "/orders", "/profile", "/wishlist"].some((p) =>
					currentPath.startsWith(p),
				)
			) {
				localStorage.removeItem("gz_client_token");
				localStorage.removeItem("gz_user");
				window.location.href = "/login?session_expired=1";
			}
		}

		const message =
			error.response?.data?.message ||
			(error.code === "ERR_NETWORK" || !error.response
				? "Không thể kết nối đến máy chủ!"
				: "Đã xảy ra lỗi, vui lòng thử lại!");

		return Promise.reject(new Error(message));
	},
);

export default api;
