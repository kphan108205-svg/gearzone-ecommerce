import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class ReviewService {
	async createReview(userId, { product_id, rating, content = null }) {
		const [[product]] = await pool.execute(
			"SELECT id FROM products WHERE id = ? AND status = 1",
			[product_id],
		);

		if (!product) {
			throw new AppError("Sản phẩm không tồn tại hoặc đã bị ẩn!", 404);
		}

		const [[hasPurchased]] = await pool.execute(
			`
				SELECT oi.id 
				FROM order_items oi
				JOIN orders o ON oi.order_id = o.id
				WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
				LIMIT 1
			`,
			[userId, product_id],
		);

		if (!hasPurchased) {
			throw new AppError(
				"Bạn chỉ có thể đánh giá sản phẩm sau khi đã mua và nhận hàng thành công!",
				403,
			);
		}

		const [[review]] = await pool.execute(
			"SELECT id FROM reviews WHERE user_id = ? AND product_id = ?",
			[userId, product_id],
		);

		if (review) {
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

		const updatedRating = rating ?? review.rating;
		const updatedContent = content ?? review.content;

		await pool.execute(
			"UPDATE reviews SET rating = ?, content = ? WHERE id = ?",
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

	async canUserReviewProduct(userId, productId) {
		const [[hasPurchased]] = await pool.execute(
			`
				SELECT oi.id 
				FROM order_items oi
				JOIN orders o ON oi.order_id = o.id
				WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
				LIMIT 1
			`,
			[userId, productId],
		);

		const [[existingReview]] = await pool.execute(
			`
				SELECT id, rating, content, created_at, updated_at
				FROM reviews 
				WHERE user_id = ? AND product_id = ?
				LIMIT 1
			`,
			[userId, productId],
		);

		return {
			hasPurchased: !!hasPurchased,
			alreadyReviewed: !!existingReview,
			canReview: !!hasPurchased && !existingReview,
			existingReview: existingReview || null,
		};
	}

	async getMyReviewedProducts(userId) {
		const [reviews] = await pool.execute(
			`
				SELECT 
					r.id AS review_id,
					r.product_id,
					r.rating,
					r.content,
					r.created_at,
					r.updated_at
				FROM reviews r
				WHERE r.user_id = ?
			`,
			[userId],
		);

		return reviews;
	}

	async getAllReviewsForAdmin({
		page = 1,
		limit = 10,
		search = "",
		rating,
		status,
		sort = "newest",
	} = {}) {
		const p = Math.max(1, Number(page) || 1);
		const l = Math.max(1, Math.min(100, Number(limit) || 10));
		const offset = (p - 1) * l;

		const whereClauses = [];
		const params = [];

		if (search && search.trim()) {
			const keyword = `%${search.trim()}%`;
			whereClauses.push("(u.name LIKE ? OR u.email LIKE ? OR p.name LIKE ?)");
			params.push(keyword, keyword, keyword);
		}

		if (rating && rating !== "all") {
			whereClauses.push("r.rating = ?");
			params.push(Number(rating));
		}

		if (status !== undefined && status !== "" && status !== "all") {
			whereClauses.push("r.status = ?");
			params.push(Number(status));
		}

		const whereSql =
			whereClauses.length > 0 ? "WHERE " + whereClauses.join(" AND ") : "";

		let orderSql = "ORDER BY r.created_at DESC";
		if (sort === "oldest") orderSql = "ORDER BY r.created_at ASC";
		else if (sort === "rating_high")
			orderSql = "ORDER BY r.rating DESC, r.created_at DESC";
		else if (sort === "rating_low")
			orderSql = "ORDER BY r.rating ASC, r.created_at DESC";

		const [reviews] = await pool.execute(
			`
				SELECT 
					r.id,
					r.rating,
					r.content,
					r.status,
					r.created_at,
					r.updated_at,
					u.id AS user_id,
					u.name AS user_name,
					u.email AS user_email,
					p.id AS product_id,
					p.name AS product_name,
					p.slug AS product_slug,
					(
						SELECT image_url 
						FROM product_images 
						WHERE product_id = p.id 
						ORDER BY is_primary DESC, id ASC 
						LIMIT 1
					) AS product_image
				FROM reviews r
				JOIN users u ON r.user_id = u.id
				JOIN products p ON r.product_id = p.id
				${whereSql}
				${orderSql}
				LIMIT ? OFFSET ?
			`,
			[...params, l, offset],
		);

		const [[{ total }]] = await pool.execute(
			`
				SELECT COUNT(r.id) AS total
				FROM reviews r
				JOIN users u ON r.user_id = u.id
				JOIN products p ON r.product_id = p.id
				${whereSql}
			`,
			params,
		);

		const [[stats]] = await pool.execute(`
			SELECT 
				COUNT(id) AS total_reviews,
				COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating,
				COUNT(CASE WHEN status = 0 THEN 1 END) AS hidden_reviews,
				COUNT(CASE WHEN rating = 5 THEN 1 END) AS star_5,
				COUNT(CASE WHEN rating = 4 THEN 1 END) AS star_4,
				COUNT(CASE WHEN rating = 3 THEN 1 END) AS star_3,
				COUNT(CASE WHEN rating = 2 THEN 1 END) AS star_2,
				COUNT(CASE WHEN rating = 1 THEN 1 END) AS star_1
			FROM reviews
		`);

		return {
			reviews,
			pagination: {
				total,
				page: p,
				limit: l,
				totalPages: Math.ceil(total / l),
			},
			stats: {
				totalReviews: stats.total_reviews,
				averageRating: Number(stats.average_rating),
				hiddenReviews: stats.hidden_reviews,
				starBreakdown: {
					5: stats.star_5,
					4: stats.star_4,
					3: stats.star_3,
					2: stats.star_2,
					1: stats.star_1,
				},
			},
		};
	}

	async toggleReviewStatusForAdmin(id, status) {
		const [[review]] = await pool.execute(
			"SELECT id, status FROM reviews WHERE id = ?",
			[id],
		);

		if (!review) {
			throw new AppError("Không tìm thấy đánh giá!", 404);
		}

		const nextStatus =
			status !== undefined ? Number(status) : review.status === 1 ? 0 : 1;

		await pool.execute("UPDATE reviews SET status = ? WHERE id = ?", [
			nextStatus,
			id,
		]);

		return { id: Number(id), status: nextStatus };
	}

	async deleteReviewForAdmin(id) {
		const [[review]] = await pool.execute(
			"SELECT id FROM reviews WHERE id = ?",
			[id],
		);

		if (!review) {
			throw new AppError("Không tìm thấy đánh giá!", 404);
		}

		await pool.execute("DELETE FROM reviews WHERE id = ?", [id]);

		return true;
	}
}

export default new ReviewService();
