import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import AIService from "./aiService.js";

const formatToMySqlDatetime = (date) => {
	if (!date) return null;
	const d = new Date(date);
	if (isNaN(d.getTime())) return date;
	const pad = (n) => String(n).padStart(2, "0");
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

class CouponService {
	async createCoupon({
		code,
		description = null,
		discount_type,
		discount_value,
		min_order_value = 0,
		max_discount_amount = null,
		usage_limit = 0,
		start_date,
		end_date,
		status = 1,
	}) {
		const upperCode = code.toUpperCase();

		const [[coupon]] = await pool.execute(
			"SELECT id FROM coupons WHERE code = ?",
			[upperCode],
		);

		if (coupon) {
			throw new AppError("Mã giảm giá này đã tồn tại!", 409);
		}

		const formattedStartDate = formatToMySqlDatetime(start_date);
		const formattedEndDate = formatToMySqlDatetime(end_date);

		const [result] = await pool.execute(
			`
				INSERT INTO coupons (code, description, discount_type, discount_value, min_order_value, max_discount_amount, usage_limit, start_date, end_date, status)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			`,
			[
				upperCode,
				description,
				discount_type,
				discount_value,
				min_order_value,
				max_discount_amount,
				usage_limit,
				formattedStartDate,
				formattedEndDate,
				status,
			],
		);

		AIService.invalidateCache();

		return {
			id: result.insertId,
			code: upperCode,
			description,
			discount_type,
			discount_value,
			min_order_value,
			max_discount_amount,
			usage_limit,
			start_date: formattedStartDate,
			end_date: formattedEndDate,
			status,
		};
	}

	async updateCoupon(
		id,
		{
			code,
			description,
			discount_type,
			discount_value,
			min_order_value,
			max_discount_amount,
			usage_limit,
			start_date,
			end_date,
			status,
		},
	) {
		const [[coupon]] = await pool.execute(
			"SELECT * FROM coupons WHERE id = ?",
			[id],
		);

		if (!coupon) {
			throw new AppError("Không tìm thấy mã giảm giá!", 404);
		}

		let updatedCode = coupon.code;

		if (code && code !== coupon.code) {
			updatedCode = code.toUpperCase();

			const [[duplicate]] = await pool.execute(
				"SELECT id FROM coupons WHERE code = ? AND id != ?",
				[updatedCode, id],
			);

			if (duplicate) {
				throw new AppError("Mã giảm giá này đã tồn tại!", 409);
			}
		}

		const updatedDescription = description ?? coupon.description;
		const updatedDiscountType = discount_type ?? coupon.discount_type;
		const updatedDiscountValue =
			discount_value !== undefined
				? Number(discount_value)
				: coupon.discount_value;
		const updatedMinOrderValue =
			min_order_value !== undefined
				? Number(min_order_value)
				: coupon.min_order_value;
		const updatedMaxDiscountAmount =
			max_discount_amount !== undefined
				? max_discount_amount !== null && max_discount_amount !== ""
					? Number(max_discount_amount)
					: null
				: coupon.max_discount_amount;
		const updatedUsageLimit =
			usage_limit !== undefined ? Number(usage_limit) : coupon.usage_limit;
		const updatedStartDate = start_date
			? formatToMySqlDatetime(start_date)
			: coupon.start_date;
		const updatedEndDate = end_date
			? formatToMySqlDatetime(end_date)
			: coupon.end_date;
		const updatedStatus = status !== undefined ? Number(status) : coupon.status;

		await pool.execute(
			`
				UPDATE coupons 
				SET code = ?, description = ?, discount_type = ?, discount_value = ?, min_order_value = ?, max_discount_amount = ?, usage_limit = ?, start_date = ?, end_date = ?, status = ?  
				WHERE id = ?
			`,
			[
				updatedCode,
				updatedDescription,
				updatedDiscountType,
				updatedDiscountValue,
				updatedMinOrderValue,
				updatedMaxDiscountAmount,
				updatedUsageLimit,
				updatedStartDate,
				updatedEndDate,
				updatedStatus,
				id,
			],
		);

		AIService.invalidateCache();

		return {
			id,
			code: updatedCode,
			description: updatedDescription,
			discount_type: updatedDiscountType,
			discount_value: updatedDiscountValue,
			min_order_value: updatedMinOrderValue,
			max_discount_amount: updatedMaxDiscountAmount,
			usage_limit: updatedUsageLimit,
			start_date: updatedStartDate,
			end_date: updatedEndDate,
			status: updatedStatus,
		};
	}

	async deleteCoupon(id) {
		const [[coupon]] = await pool.execute(
			"SELECT id, code, used_count FROM coupons WHERE id = ?",
			[id],
		);

		if (!coupon) {
			throw new AppError("Không tìm thấy mã giảm giá!", 404);
		}

		const [[orderCount]] = await pool.execute(
			"SELECT COUNT(*) as count FROM orders WHERE coupon_id = ?",
			[id],
		);

		if (coupon.used_count > 0 || (orderCount && orderCount.count > 0)) {
			throw new AppError(
				"Mã giảm giá này đã được sử dụng trong các đơn hàng, không thể xóa! Vui lòng chuyển trạng thái sang Tạm ẩn.",
				400,
			);
		}

		await pool.execute("DELETE FROM coupons WHERE id = ?", [id]);
		AIService.invalidateCache();

		return true;
	}

	async getAllCoupons() {
		const [coupons] = await pool.execute(
			`
				SELECT * FROM coupons 
				ORDER BY id DESC
			`,
		);

		return coupons;
	}

	async getActiveCoupons(userId = null) {
		const [coupons] = await pool.execute(
			`
				SELECT 
					c.id,
					c.code,
					c.description,
					c.discount_type,
					c.discount_value,
					c.min_order_value,
					c.max_discount_amount,
					c.usage_limit,
					c.used_count,
					c.start_date,
					c.end_date,
					COALESCE(
						(
							SELECT COUNT(*) 
							FROM orders o 
							WHERE o.coupon_id = c.id 
								AND o.user_id = ? 
								AND o.status != 'cancelled'
						), 0
					) AS user_used_count
				FROM coupons c
				WHERE c.status = 1
					AND c.start_date <= NOW()
					AND c.end_date >= NOW()
					AND (c.usage_limit = 0 OR c.used_count < c.usage_limit)
				ORDER BY c.min_order_value ASC, c.discount_value DESC
			`,
			[userId || 0],
		);

		return coupons.map((c) => ({
			...c,
			is_used_by_user: Number(c.user_used_count) > 0,
		}));
	}

	async getCouponById(id) {
		const [[coupon]] = await pool.execute(
			"SELECT * FROM coupons WHERE id = ?",
			[id],
		);

		if (!coupon) {
			throw new AppError("Không tìm thấy mã giảm giá!", 404);
		}

		return coupon;
	}

	async applyCoupon(firstArg, secondArg, thirdArg) {
		const code =
			typeof firstArg === "object" && firstArg !== null
				? firstArg.code
				: firstArg;
		const subtotal =
			typeof firstArg === "object" && firstArg !== null
				? firstArg.subtotal
				: secondArg;
		const userId =
			typeof firstArg === "object" && firstArg !== null
				? firstArg.userId
				: thirdArg;

		const upperCode = (code || "").toUpperCase();

		const [[coupon]] = await pool.execute(
			"SELECT * FROM coupons WHERE code = ?",
			[upperCode],
		);

		if (!coupon) {
			throw new AppError("Mã giảm giá không tồn tại!", 404);
		}

		if (coupon.status !== 1) {
			throw new AppError(
				"Mã giảm giá hiện đang bị khóa hoặc ngưng sử dụng!",
				400,
			);
		}

		const now = new Date();
		const startDate = new Date(coupon.start_date);
		const endDate = new Date(coupon.end_date);

		if (now < startDate) {
			throw new AppError("Mã giảm giá chưa đến thời gian áp dụng!", 400);
		}

		if (now > endDate) {
			throw new AppError("Mã giảm giá đã hết hạn sử dụng!", 400);
		}

		if (coupon.usage_limit > 0 && coupon.used_count >= coupon.usage_limit) {
			throw new AppError("Mã giảm giá đã hết lượt sử dụng!", 400);
		}

		if (Number(subtotal) < Number(coupon.min_order_value)) {
			throw new AppError(
				`Đơn hàng cần đạt tối thiểu ${Number(coupon.min_order_value).toLocaleString("vi-VN")}₫ để sử dụng mã này!`,
				400,
			);
		}

		if (userId) {
			const [[userUsage]] = await pool.execute(
				"SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND coupon_id = ? AND status != 'cancelled'",
				[userId, coupon.id],
			);

			if (userUsage && Number(userUsage.count) > 0) {
				throw new AppError(
					"Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó rồi!",
					400,
				);
			}
		}

		let discountAmount = 0;

		if (coupon.discount_type === "percentage") {
			discountAmount = (Number(subtotal) * Number(coupon.discount_value)) / 100;

			if (
				coupon.max_discount_amount &&
				discountAmount > Number(coupon.max_discount_amount)
			) {
				discountAmount = Number(coupon.max_discount_amount);
			}
		} else {
			discountAmount = Number(coupon.discount_value);
		}

		discountAmount = Math.min(discountAmount, Number(subtotal));

		return {
			coupon_id: coupon.id,
			code: coupon.code,
			discount_type: coupon.discount_type,
			discount_value: Number(coupon.discount_value),
			max_discount_amount: coupon.max_discount_amount
				? Number(coupon.max_discount_amount)
				: null,
			min_order_value: Number(coupon.min_order_value) || 0,
			discount_amount: Math.round(discountAmount),
			final_total: Math.max(0, Number(subtotal) - Math.round(discountAmount)),
		};
	}
}

export default new CouponService();
