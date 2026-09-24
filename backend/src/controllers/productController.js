import productService from "../services/productService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createProduct = async (req, res, next) => {
	const {
		name,
		category_id,
		brand_id,
		price,
		original_price,
		stock_quantity,
		description,
		specifications,
		images,
		status,
	} = req.body;

	const result = await productService.createProduct({
		name,
		category_id,
		brand_id,
		price,
		original_price,
		stock_quantity,
		description,
		specifications,
		images,
		status,
	});

	return ApiResponse.send(res, "Thêm sản phẩm thành công!", 201, {
		product: result,
	});
};

export const updateProduct = async (req, res, next) => {
	const { id } = req.params;
	const {
		name,
		category_id,
		brand_id,
		price,
		original_price,
		stock_quantity,
		description,
		specifications,
		status,
	} = req.body;

	const result = await productService.updateProduct(id, {
		name,
		category_id,
		brand_id,
		price,
		original_price,
		stock_quantity,
		description,
		specifications,
		status,
	});

	return ApiResponse.send(res, "Cập nhật sản phẩm thành công!", 200, {
		product: result,
	});
};

export const deleteProduct = async (req, res, next) => {
	const { id } = req.params;

	await productService.deleteProduct(id);

	return ApiResponse.send(res, "Xóa sản phẩm thành công", 200);
};

export const getAllProducts = async (req, res, next) => {
	const {
		page,
		limit,
		category_id,
		brand_id,
		minPrice,
		maxPrice,
		search,
		sort,
	} = req.query;

	const result = await productService.getAllProducts({
		page,
		limit,
		category_id,
		brand_id,
		minPrice,
		maxPrice,
		search,
		sort,
	});

	return ApiResponse.send(
		res,
		"Lấy danh sách sản phẩm thành công!",
		200,
		result,
	);
};

export const getProductBySlug = async (req, res, next) => {
	const { slug } = req.params;

	const result = await productService.getProductBySlug(slug);

	return ApiResponse.send(res, "Lấy chi tiết sản phẩm thành công!", 200, {
		product: result,
	});
};
