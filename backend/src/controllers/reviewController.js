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
