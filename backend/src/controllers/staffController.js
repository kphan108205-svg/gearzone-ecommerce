import StaffService from "../services/staffService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const login = async (req, res) => {
	const { email, password } = req.body;

	const result = await StaffService.login({ email, password });

	return ApiResponse.send(res, "Đăng nhập thành công!", 200, result);
};

export const createStaff = async (req, res) => {
	const {
		role_id,
		full_name,
		email,
		password,
		phone,
		gender,
		date_of_birth,
		address,
		status,
	} = req.body;

	const result = await StaffService.createStaff(
		{
			role_id,
			full_name,
			email,
			password,
			phone,
			gender,
			date_of_birth,
			address,
			status,
		},
		req.staff,
	);

	return ApiResponse.send(res, "Tạo tài khoản nhân viên thành công!", 201, {
		staff: result,
	});
};

export const updateStaff = async (req, res) => {
	const { id } = req.params;
	const {
		role_id,
		full_name,
		password,
		phone,
		gender,
		date_of_birth,
		address,
		status,
	} = req.body;

	const result = await StaffService.updateStaff(
		id,
		{
			role_id,
			full_name,
			password,
			phone,
			gender,
			date_of_birth,
			address,
			status,
		},
		req.staff,
	);

	return ApiResponse.send(res, "Cập nhật nhân viên thành công!", 200, {
		staff: result,
	});
};

export const deleteStaff = async (req, res) => {
	const { id } = req.params;

	await StaffService.deleteStaff(id, req.staff);

	return ApiResponse.send(res, "Khóa tài khoản nhân viên thành công!", 200);
};

export const getRoles = async (req, res) => {
	const result = await StaffService.getRoles();

	return ApiResponse.send(res, "Lấy danh sách vai trò thành công!", 200, {
		roles: result,
	});
};

export const getAllStaffs = async (req, res) => {
	const result = await StaffService.getAllStaffs();

	return ApiResponse.send(res, "Lấy danh sách nhân viên thành công!", 200, {
		staffs: result,
	});
};

export const getStaffById = async (req, res) => {
	const { id } = req.params;

	const result = await StaffService.getStaffById(id);

	return ApiResponse.send(res, "Lấy thông tin nhân viên thành công!", 200, {
		staff: result,
	});
};

export const getMe = async (req, res) => {
	return ApiResponse.send(res, "Lấy thông tin nhân viên thành công!", 200, {
		staff: req.staff,
	});
};
