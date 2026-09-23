import brandService from "../services/brandService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createBrand = async (req, res, next) => {
	const { name, logo, status } = req.body;

	const result = await brandService.createBrand({ name, logo, status });

	return ApiResponse.send(res, "Thêm thương hiệu thành công!", 201, {
		brand: result,
	});
};

export const updateBrand = async (req, res, next) => {
	const { id } = req.params;
	const { name, logo, status } = req.body;

	const result = await brandService.updateBrand(id, { name, logo, status });

	return ApiResponse.send(res, "Cập nhật thương hiệu thành công!", 200, {
		brand: result,
	});
};

export const deleteBrand = async (req, res, next) => {
	const { id } = req.params;

	await brandService.deleteBrand(id);

	return ApiResponse.send(res, "Xóa thương hiệu thành công!", 200);
};

export const getAllBrands = async (req, res, next) => {
	const result = await brandService.getAllBrands();

	return ApiResponse.send(res, "Lấy danh sách thương hiệu thành công!", 200, {
		brands: result,
	});
};

export const getBrandBySlug = async (req, res, next) => {
	const { slug } = req.params;

	const result = await brandService.getBrandBySlug(slug);

	return ApiResponse.send(res, "Lấy thông tin thương hiệu thành công!", 200, {
		brand: result,
	});
};

export const getBrandsByCategory = async (req, res, next) => {
	const { categoryId } = req.params;

	const result = await brandService.getBrandsByCategory(categoryId);

	return ApiResponse.send(
		res,
		"Lấy danh sách thương hiệu theo danh mục thành công!",
		200,
		{
			brands: result,
		},
	);
};
