import SupplierService from "../services/supplierService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createSupplier = async (req, res) => {
	const { name, email, phone, address, status } = req.body;

	const result = await SupplierService.createSupplier({
		name,
		email,
		phone,
		address,
		status,
	});

	return ApiResponse.send(res, "Thêm nhà cung cấp thành công!", 201, {
		supplier: result,
	});
};

export const updateSupplier = async (req, res) => {
	const { id } = req.params;
	const { name, email, phone, address, status } = req.body;

	const result = await SupplierService.updateSupplier(id, {
		name,
		email,
		phone,
		address,
		status,
	});

	return ApiResponse.send(res, "Cập nhật nhà cung cấp thành công!", 200, {
		supplier: result,
	});
};

export const deleteSupplier = async (req, res) => {
	const { id } = req.params;

	const result = await SupplierService.deleteSupplier(id);

	return ApiResponse.send(res, "Xóa nhà cung cấp thành công!", 200);
};

export const getAllSuppliers = async (req, res) => {
	const result = await SupplierService.getAllSuppliers();

	return ApiResponse.send(res, "Lấy danh sách nhà cung cấp thành công!", 200, {
		suppliers: result,
	});
};

export const getSupplierById = async (req, res) => {
	const { id } = req.params;

	const result = await SupplierService.getSupplierById(id);

	return ApiResponse.send(res, "Lấy thông tin nhà cung cấp thành công!", 200, {
		supplier: result,
	});
};
