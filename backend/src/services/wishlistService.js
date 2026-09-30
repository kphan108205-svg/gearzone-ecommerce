import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class WishlistService {
	async addToWishlist(userId, productId) {
		const [existingProducts] = await pool.execute(
			"SELECT id FROM products WHERE id = ? AND status = 1",
			[productId],
		);

		if (existingProducts.length === 0) {
			throw new AppError("Sản phẩm không tồn tại hoặc đã bị ẩn!", 404);
		}

		const [existingWishlists] = await pool.execute(
			"SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?",
			[userId, productId],
		);

		if (existingWishlists.length > 0) {
			throw new AppError("Sản phẩm này đã có trong danh sách yêu thích!", 409);
		}

		const [result] = await pool.execute(
			"INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)",
			[userId, productId],
		);

		return {
			id: result.insertId,
			user_id: userId,
			product_id: productId,
		};
	}

	async removeWishlist(userId, productId) {
		const [existingWishlists] = await pool.execute(
			"SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?",
			[userId, productId],
		);

		if (existingWishlists.length === 0) {
			throw new AppError(
				"Sản phẩm này không có trong danh sách yêu thích!",
				404,
			);
		}

		await pool.execute(
			"DELETE FROM wishlists WHERE user_id = ? AND product_id = ?",
			[userId, productId],
		);

		return true;
	}

	async getWishlist(userId) {
		const [rows] = await pool.execute(
			`
				SELECT 
					w.id AS wishlist_id,
					w.created_at AS added_at,
					p.id AS product_id,
					p.name,
					p.slug,
					p.price,
					p.original_price,
					p.stock_quantity,
					p.status,
					pi.image_url AS thumbnail
				FROM wishlists w
				JOIN products p ON w.product_id = p.id
				LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
				WHERE w.user_id = ?
				ORDER BY w.created_at DESC
			`,
			[userId],
		);

		return rows;
	}
}

export default new WishlistService();
