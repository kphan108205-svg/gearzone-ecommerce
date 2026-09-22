import categoryService from "../services/categoryService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createCategory = async (req, res, next) => {
	const { name, status } = req.body;

	const result = await categoryService.createCategory({ name, status });

	return ApiResponse.send(res, "Tạo danh mục thành công!", 201, {
		category: result,
	});
};

export const updateCategory = async (req, res, next) => {
	const { id } = req.params;
	const { name, status } = req.body;

	const result = await categoryService.updateCategory(id, { name, status });

	return ApiResponse.send(res, "Cập nhật danh mục thành công!", 200, {
		category: result,
	});
};

export const deleteCategory = async (req, res, next) => {
	const { id } = req.params;

	await categoryService.deleteCategory(id);

	return ApiResponse.send(res, "Xóa danh mục thành công!", 200);
};

export const getAllCategories = async (req, res, next) => {
	const result = await categoryService.getAllCategories();

	return ApiResponse.send(res, "Lấy danh sách danh mục thành công!", 200, {
		categories: result,
	});
};

export const getCategoryBySlug = async (req, res, next) => {
	const { slug } = req.params;

	const result = await categoryService.getCategoryBySlug(slug);

	return ApiResponse.send(res, "Lấy thông tin danh mục thành công!", 200, {
		category: result,
	});
};
