import AuthService from "../services/authService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const register = async (req, res) => {
	const { name, email, password, phone } = req.body;

	const result = await AuthService.register({ name, email, password, phone });

	return ApiResponse.send(res, "Đăng ký tài khoản thành công!", 201, {
		user: result,
	});
};

export const login = async (req, res) => {
	const { email, password } = req.body;

	const result = await AuthService.login({ email, password });

	return ApiResponse.send(res, "Đăng nhập tài khoản thành công!", 200, result);
};

export const googleAuth = async (req, res) => {
	const { idToken } = req.body;

	const result = await AuthService.googleAuth(idToken);

	return ApiResponse.send(res, "Đăng nhập tài khoản thành công!", 200, result);
};

export const getMe = async (req, res) => {
	return ApiResponse.send(res, "Lấy thông tin người dùng thành công!", 200, {
		user: req.user,
	});
};
