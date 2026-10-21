import UserService from "../services/userService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const updateUser = async (req, res) => {
	const { id } = req.params;
	const { name, phone, gender, birthday, status } = req.body;

	const result = await UserService.updateUser(id, {
		name,
		phone,
		gender,
		birthday,
		status,
	});

	return ApiResponse.send(
		res,
		"Cập nhật thông tin khách hàng thành công!",
		200,
		{
			user: result,
		},
	);
};

export const toggleUserStatus = async (req, res) => {
	const { id } = req.params;
	const { status } = req.body;

	const result = await UserService.toggleUserStatus(id, status);

	const message =
		Number(status) === 1
			? "Mở khóa tài khoản khách hàng thành công!"
			: "Khóa tài khoản khách hàng thành công!";

	return ApiResponse.send(res, message, 200, result);
};

export const getAllUsers = async (req, res) => {
	const { search, status, provider } = req.query;

	const result = await UserService.getAllUsers({
		search,
		status,
		provider,
	});

	return ApiResponse.send(res, "Lấy danh sách khách hàng thành công!", 200, {
		users: result,
	});
};

export const getUserById = async (req, res) => {
	const { id } = req.params;

	const result = await UserService.getUserById(id);

	return ApiResponse.send(res, "Lấy thông tin khách hàng thành công!", 200, {
		user: result,
	});
};
