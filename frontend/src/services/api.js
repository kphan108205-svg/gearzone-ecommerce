import axios from "axios";

const api = axios.create({
	baseURL: "http://localhost:5000/api",
	headers: {
		"Content-Type": "application/json",
	},
});

//* Tự động gắn token vào header nếu người dùng đã đăng nhập
api.interceptors.request.use(
	(config) => {
		const token = localStorage.getItem("gz_token");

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
		const message =
			error.response?.data?.message ||
			(error.code === "ERR_NETWORK" || !error.response
				? "Không thể kết nối đến máy chủ!"
				: "Đã xảy ra lỗi, vui lòng thử lại!");

		return Promise.reject(new Error(message));
	},
);

export default api;
