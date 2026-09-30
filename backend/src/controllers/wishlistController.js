import WishlistService from "../services/wishlistService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const addToWishlist = async (req, res) => {
	const userId = req.user.id;
	const { product_id } = req.body;

	const result = await WishlistService.addToWishlist(userId, product_id);

	return ApiResponse.send(
		res,
		"Đã thêm sản phẩm vào danh sách yêu thích",
		201,
		{
			wishlist: result,
		},
	);
};

export const removeFromWishlist = async (req, res) => {
	const userId = req.user.id;
	const { productId } = req.params;

	await WishlistService.removeWishlist(userId, productId);

	return ApiResponse.send(res, "Đã xóa sản phẩm khỏi danh sách yêu thích", 200);
};

export const getWishlist = async (req, res) => {
	const userId = req.user.id;

	const result = await WishlistService.getWishlist(userId);

	return ApiResponse.send(res, "Lấy danh sách sản phẩm thành công!", 200, {
		wishlist: result,
	});
};
