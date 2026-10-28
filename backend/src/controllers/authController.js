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

export const getProfile = async (req, res) => {
	const result = await AuthService.getProfile(req.user.id);
	return ApiResponse.send(res, "Lấy hồ sơ cá nhân thành công!", 200, {
		profile: result,
	});
};

export const updateProfile = async (req, res) => {
	const { name, phone, gender, birthday } = req.body;
	const result = await AuthService.updateProfile(req.user.id, {
		name,
		phone,
		gender,
		birthday,
	});
	return ApiResponse.send(res, "Cập nhật hồ sơ cá nhân thành công!", 200, {
		profile: result,
	});
};

export const changePassword = async (req, res) => {
	const { current_password, new_password } = req.body;
	await AuthService.changePassword(req.user.id, {
		current_password,
		new_password,
	});
	return ApiResponse.send(res, "Đổi mật khẩu thành công!", 200);
};

export const forgotPassword = async (req, res) => {
	const { email } = req.body;
	const result = await AuthService.forgotPassword(email);
	return ApiResponse.send(
		res,
		"Mã xác thực OTP đã được gửi đến email của bạn!",
		200,
		result,
	);
};

export const resetPassword = async (req, res) => {
	const { email, otp, password } = req.body;
	await AuthService.resetPassword({ email, otp, password });
	return ApiResponse.send(
		res,
		"Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bây giờ.",
		200,
	);
};
