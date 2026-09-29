import AddressService from "../services/addressService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createAddress = async (req, res) => {
	const userId = req.user.id;
	const { recipient_name, phone, address_detail, is_default } = req.body;

	const result = await AddressService.createAddress(userId, {
		recipient_name,
		phone,
		address_detail,
		is_default,
	});

	return ApiResponse.send(res, "Thêm địa chỉ thành công!", 201, {
		address: result,
	});
};

export const updateAddress = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;
	const { recipient_name, phone, address_detail } = req.body;

	const result = await AddressService.updateAddress(id, userId, {
		recipient_name,
		phone,
		address_detail,
	});

	return ApiResponse.send(res, "Cập nhật địa chỉ thành công!", 200, {
		address: result,
	});
};

export const setDefaultAddress = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;

	const result = await AddressService.setDefaultAddress(id, userId);

	return ApiResponse.send(res, "Đặt địa chỉ mặc định thành công!", 200, {
		address: result,
	});
};

export const deleteAddress = async (req, res) => {
	const { id } = req.params;
	const userId = req.user.id;

	await AddressService.deleteAddress(id, userId);

	return ApiResponse.send(res, "Xóa địa chỉ thành công!", 200);
};

export const getAddresses = async (req, res) => {
	const userId = req.user.id;

	const result = await AddressService.getAddresses(userId);

	return ApiResponse.send(res, "Lấy danh sách địa chỉ thành công!", 200, {
		addresses: result,
	});
};
