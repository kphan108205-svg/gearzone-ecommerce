import CategoryService from "../services/categoryService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createCategory = async (req, res) => {
	const { name, status } = req.body;

	const result = await CategoryService.createCategory({ name, status });

	return ApiResponse.send(res, "Tạo danh mục thành công!", 201, {
		category: result,
	});
};

export const updateCategory = async (req, res) => {
	const { id } = req.params;
	const { name, status } = req.body;

	const result = await CategoryService.updateCategory(id, { name, status });

	return ApiResponse.send(res, "Cập nhật danh mục thành công!", 200, {
		category: result,
	});
};

export const deleteCategory = async (req, res) => {
	const { id } = req.params;

	await CategoryService.deleteCategory(id);

	return ApiResponse.send(res, "Xóa danh mục thành công!", 200);
};

export const getAllCategories = async (req, res) => {
	const result = await CategoryService.getAllCategories();

	return ApiResponse.send(res, "Lấy danh sách danh mục thành công!", 200, {
		categories: result,
	});
};

export const getCategoryBySlug = async (req, res) => {
	const { slug } = req.params;

	const result = await CategoryService.getCategoryBySlug(slug);

	return ApiResponse.send(res, "Lấy thông tin danh mục thành công!", 200, {
		category: result,
	});
};

export const getCategorySpecifications = async (req, res) => {
	const { idOrSlug } = req.params;

	const result = await CategoryService.getCategorySpecifications(idOrSlug);

	return ApiResponse.send(
		res,
		"Lấy thông số kỹ thuật danh mục thành công!",
		200,
		{
			specifications: result,
		},
	);
};
