import authService from "../services/authService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const register = async (req, res, next) => {
	const { name, email, password, phone } = req.body;

	const result = await authService.register({ name, email, password, phone });

	return ApiResponse.send(res, "Đăng ký tài khoản thành công!", 201, {
		user: result,
	});
};

export const login = async (req, res, next) => {
	const { email, password } = req.body;

	const result = await authService.login({ email, password });

	return ApiResponse.send(res, "Đăng nhập tài khoản thành công!", 200, result);
};

export const googleAuth = async (req, res, next) => {
	const { idToken } = req.body;

	const result = await authService.googleAuth(idToken);

	return ApiResponse.send(res, "Đăng nhập tài khoản thành công!", 200, result);
};

export const getMe = async (req, res, next) => {
	return ApiResponse.send(res, "Lấy thông tin người dùng thành công!", 200, {
		user: req.user,
	});
};
