import BrandService from "../services/brandService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createBrand = async (req, res) => {
	const { name, logo, status } = req.body;

	const result = await BrandService.createBrand({ name, logo, status });

	return ApiResponse.send(res, "Thêm thương hiệu thành công!", 201, {
		brand: result,
	});
};

export const updateBrand = async (req, res) => {
	const { id } = req.params;
	const { name, logo, status } = req.body;

	const result = await BrandService.updateBrand(id, { name, logo, status });

	return ApiResponse.send(res, "Cập nhật thương hiệu thành công!", 200, {
		brand: result,
	});
};

export const deleteBrand = async (req, res) => {
	const { id } = req.params;

	await BrandService.deleteBrand(id);

	return ApiResponse.send(res, "Xóa thương hiệu thành công!", 200);
};

export const getAllBrands = async (req, res) => {
	const { search } = req.query;
	const result = await BrandService.getAllBrands({ search });

	return ApiResponse.send(res, "Lấy danh sách thương hiệu thành công!", 200, {
		brands: result,
	});
};

export const getBrandBySlug = async (req, res) => {
	const { slug } = req.params;

	const result = await BrandService.getBrandBySlug(slug);

	return ApiResponse.send(res, "Lấy thông tin thương hiệu thành công!", 200, {
		brand: result,
	});
};

export const getBrandsByCategory = async (req, res) => {
	const { categoryId } = req.params;
	const { search } = req.query;

	const result = await BrandService.getBrandsByCategory(categoryId, { search });

	return ApiResponse.send(
		res,
		"Lấy danh sách thương hiệu theo danh mục thành công!",
		200,
		{
			brands: result,
		},
	);
};
