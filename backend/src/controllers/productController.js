import ProductService from "../services/productService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createProduct = async (req, res) => {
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

	const result = await ProductService.createProduct({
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

export const updateProduct = async (req, res) => {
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
		images,
		status,
	} = req.body;

	const result = await ProductService.updateProduct(id, {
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

	return ApiResponse.send(res, "Cập nhật sản phẩm thành công!", 200, {
		product: result,
	});
};

export const deleteProduct = async (req, res) => {
	const { id } = req.params;

	await ProductService.deleteProduct(id);

	return ApiResponse.send(res, "Xóa sản phẩm thành công", 200);
};

export const getAllProducts = async (req, res) => {
	const {
		page,
		limit,
		category_id,
		brand_id,
		minPrice,
		maxPrice,
		search,
		sort,
		status,
		in_stock,
	} = req.query;

	const result = await ProductService.getAllProducts({
		page,
		limit,
		category_id,
		brand_id,
		minPrice,
		maxPrice,
		search,
		sort,
		status,
		in_stock,
	});

	return ApiResponse.send(res, "Lấy danh sách sản phẩm thành công!", 200, {
		products: result,
	});
};

export const getProductBySlug = async (req, res) => {
	const { slug } = req.params;

	const result = await ProductService.getProductBySlug(slug);

	return ApiResponse.send(res, "Lấy chi tiết sản phẩm thành công!", 200, {
		product: result,
	});
};
