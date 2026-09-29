import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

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

		const [rows] = await pool.execute("SELECT id FROM coupons WHERE code = ?", [
			upperCode,
		]);

		if (rows.length > 0) {
			throw new AppError("Mã giảm giá này đã tồn tại!", 409);
		}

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
				start_date,
				end_date,
				status,
			],
		);

		return {
			id: result.insertId,
			upperCode,
			description,
			discount_type,
			discount_value,
			min_order_value,
			max_discount_amount,
			usage_limit,
			start_date,
			end_date,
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
		const [rows] = await pool.execute("SELECT * FROM coupons WHERE id = ?", [
			id,
		]);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy mã giảm giá!", 404);
		}

		const existingCoupon = rows[0];
		let updatedCode = existingCoupon.code;

		if (code && code !== existingCoupon.code) {
			updatedCode = code.toUpperCase();

			const [[dup]] = await pool.execute(
				"SELECT id FROM coupons WHERE code = ? AND id != ?",
				[updatedCode, id],
			);

			if (dup) {
				throw new AppError("Mã giảm giá này đã tồn tại!", 409);
			}
		}

		const updatedDescription = description ?? existingCoupon.description;
		const updatedDiscountType = discount_type ?? existingCoupon.discount_type;
		const updatedDiscountValue =
			discount_value ?? existingCoupon.discount_value;
		const updatedMinOrderValue =
			min_order_value ?? existingCoupon.min_order_value;
		const updatedMaxDiscountAmount =
			max_discount_amount ?? existingCoupon.max_discount_amount;
		const updatedUsageLimit = usage_limit ?? existingCoupon.usage_limit;
		const updatedStartDate = start_date ?? existingCoupon.start_date;
		const updatedEndDate = end_date ?? existingCoupon.end_date;
		const updatedStatus = status ?? existingCoupon.status;

		const [result] = await pool.execute(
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

	async getAllCoupons() {
		const [rows] = await pool.execute(
			`
				SELECT id, code, description, discount_type, discount_value, min_order_value, max_discount_amount, usage_limit, used_count, start_date, end_date, status, created_at
				FROM coupons
				ORDER BY created_at DESC
			`,
		);

		return rows;
	}

	async getCouponById(id) {
		const [rows] = await pool.execute("SELECT * FROM coupons WHERE id = ?", [
			id,
		]);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy mã giảm giá!", 404);
		}

		return rows[0];
	}

	async applyCoupon(code, subtotal) {
		const upperCode = code.toUpperCase();

		const [[coupon]] = await pool.execute(
			"SELECT * FROM coupons WHERE code = ?",
			[upperCode],
		);

		if (!coupon) {
			throw new AppError("Mã giảm giá không tồn tại!", 404);
		}

		if (coupon.status !== 1) {
			throw new AppError("Mã giảm giá này hiện không khả dụng!", 400);
		}

		const now = new Date();

		if (now < new Date(coupon.start_date)) {
			throw new AppError("Mã giảm giá chưa đến thời gian áp dụng!", 400);
		}

		if (now > new Date(coupon.end_date)) {
			throw new AppError("Mã giảm giá đã hết hạn sử dụng!", 400);
		}

		if (coupon.usage_limit > 0 && coupon.used_count >= coupon.usage_limit) {
			throw new AppError("Mã giảm giá đã hết lượt sử dụng!", 400);
		}

		if (subtotal < Number(coupon.min_order_value)) {
			throw new AppError(
				`
					Đơn hàng phải đạt tối thiểu ${Number(coupon.min_order_value).toLocaleString("vi-VN")}đ để sử dụng mã này!
				`,
				400,
			);
		}

		let discountAmount = 0;
		if (coupon.discount_type === "percentage") {
			discountAmount = (subtotal * Number(coupon.discount_value)) / 100;

			if (
				coupon.max_discount_amount &&
				discountAmount > Number(coupon.max_discount_amount)
			) {
				discountAmount = Number(coupon.max_discount_amount);
			}
		} else {
			discountAmount = Number(coupon.discount_value);

			if (discountAmount > subtotal) {
				discountAmount = subtotal;
			}
		}

		return {
			coupon_id: coupon.id,
			code: coupon.code,
			discount_type: coupon.discount_type,
			discount_value: Number(coupon.discount_value),
			discount_amount: discountAmount,
			final_amount: subtotal - discountAmount,
		};
	}
}

export default new CouponService();
