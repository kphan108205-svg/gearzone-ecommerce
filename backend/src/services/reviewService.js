import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class ReviewService {
	async createReview(userId, { product_id, rating, content = null }) {
		const [products] = await pool.execute(
			"SELECT id FROM products WHERE id = ? AND status = 1",
			[product_id],
		);

		if (products.length === 0) {
			throw new AppError("Sản phẩm không tồn tại hoặc đã bị ẩn!", 404);
		}

		const [reviews] = await pool.execute(
			"SELECT id FROM reviews WHERE user_id = ? AND product_id = ?",
			[userId, product_id],
		);

		if (reviews.length > 0) {
			throw new AppError("Bạn đã đánh giá sản phẩm này rồi!", 409);
		}

		const [result] = await pool.execute(
			`
				INSERT INTO reviews (user_id, product_id, rating, content, status)
				VALUES (?, ?, ?, ?, 1)
			`,
			[userId, product_id, rating, content],
		);

		return {
			id: result.insertId,
			user_id: userId,
			product_id,
			rating,
			content,
		};
	}

	async updateReview(id, userId, { rating, content }) {
		const [[review]] = await pool.execute(
			"SELECT * FROM reviews WHERE id = ?",
			[id],
		);

		if (!review) {
			throw new AppError("Không tìm thấy đánh giá!", 404);
		}

		if (review.user_id !== userId) {
			throw new AppError("Bạn không có quyền chỉnh sửa đánh giá này!", 403);
		}

		const updatedRating = rating !== undefined ? rating : review.rating;
		const updatedContent = content !== undefined ? content : review.content;

		await pool.execute(
			"UPDATE reviews SET rating = ?, content = ? WHERE  id = ?",
			[updatedRating, updatedContent, id],
		);

		return {
			id,
			rating: updatedRating,
			content: updatedContent,
		};
	}

	async deleteReview(id, userId) {
		const [[review]] = await pool.execute(
			"SELECT * FROM reviews WHERE id = ?",
			[id],
		);

		if (!review) {
			throw new AppError("Không tìm thấy đánh giá!", 404);
		}

		if (review.user_id !== userId) {
			throw new AppError("Bạn không có quyền xóa đánh giá này!", 403);
		}

		await pool.execute("DELETE FROM reviews WHERE id = ?", [id]);

		return true;
	}

	async getProductReviews(productId) {
		const [[stats]] = await pool.execute(
			`
				SELECT 
            COUNT(*) AS total_reviews,
            COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating
        FROM reviews
        WHERE product_id = ? AND status = 1
			`,
			[productId],
		);

		const [reviews] = await pool.execute(
			`
				SELECT 
            r.id,
            r.rating,
            r.content,
            r.created_at,
            u.id AS user_id,
            u.name AS user_name
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.product_id = ? AND r.status = 1
        ORDER BY r.created_at DESC
			`,
			[productId],
		);

		return {
			total_reviews: stats.total_reviews,
			average_rating: stats.average_rating,
			reviews,
		};
	}
}

export default new ReviewService();
