import reviewService from "../services/reviewService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createReview = async (req, res) => {
	const userId = req.user.id;
	const { product_id, rating, content } = req.body;

	const result = await reviewService.createReview(userId, {
		product_id,
		rating,
		content,
	});

	return ApiResponse.send(res, "Đánh giá sản phẩm thành công!", 201, {
		review: result,
	});
};

export const updateReview = async (req, res) => {
	const userId = req.user.id;
	const { id } = req.params;
	const { rating, content } = req.body;

	const result = await reviewService.updateReview(id, userId, {
		rating,
		content,
	});

	return ApiResponse.send(res, "Cập nhật đánh giá thành công!", 200, {
		review: result,
	});
};

export const deleteReview = async (req, res) => {
	const userId = req.user.id;
	const { id } = req.params;

	await reviewService.deleteReview(id, userId);

	return ApiResponse.send(res, "Xóa đánh giá thành công!", 200);
};

export const checkReviewEligibility = async (req, res) => {
	const userId = req.user.id;
	const { productId } = req.params;

	const result = await reviewService.canUserReviewProduct(userId, productId);

	return ApiResponse.send(
		res,
		"Kiểm tra quyền đánh giá thành công!",
		200,
		result,
	);
};

export const getProductReviews = async (req, res) => {
	const { productId } = req.params;

	const result = await reviewService.getProductReviews(productId);

	return ApiResponse.send(
		res,
		"Lấy danh sách đánh giá thành công!",
		200,
		result,
	);
};

export const getMyReviewedProducts = async (req, res) => {
	const userId = req.user.id;

	const result = await reviewService.getMyReviewedProducts(userId);

	return ApiResponse.send(
		res,
		"Lấy danh sách sản phẩm đã đánh giá thành công!",
		200,
		{ reviewedProducts: result },
	);
};

export const getAllReviewsAdmin = async (req, res) => {
	const { page, limit, search, rating, status, sort } = req.query;

	const result = await reviewService.getAllReviewsForAdmin({
		page,
		limit,
		search,
		rating,
		status,
		sort,
	});

	return ApiResponse.send(
		res,
		"Lấy danh sách đánh giá quản trị thành công!",
		200,
		result,
	);
};

export const toggleReviewStatusAdmin = async (req, res) => {
	const { id } = req.params;
	const { status } = req.body;

	const result = await reviewService.toggleReviewStatusForAdmin(id, status);

	return ApiResponse.send(
		res,
		result.status === 1
			? "Đã hiển thị đánh giá này công khai!"
			: "Đã ẩn đánh giá này khỏi cửa hàng!",
		200,
		result,
	);
};

export const deleteReviewAdmin = async (req, res) => {
	const { id } = req.params;

	await reviewService.deleteReviewForAdmin(id);

	return ApiResponse.send(res, "Đã xóa đánh giá thành công!", 200);
};
