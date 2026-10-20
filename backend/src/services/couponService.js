import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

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
		const updatedDiscountValue = discount_value ?? coupon.discount_value;
		const updatedMinOrderValue = min_order_value ?? coupon.min_order_value;
		const updatedMaxDiscountAmount =
			max_discount_amount ?? coupon.max_discount_amount;
		const updatedUsageLimit = usage_limit ?? coupon.usage_limit;
		const updatedStartDate = start_date
			? formatToMySqlDatetime(start_date)
			: coupon.start_date;
		const updatedEndDate = end_date
			? formatToMySqlDatetime(end_date)
			: coupon.end_date;
		const updatedStatus = status ?? coupon.status;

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
		return true;
	}

	async getAllCoupons() {
		const [coupons] = await pool.execute(
			`
				SELECT id, code, description, discount_type, discount_value, min_order_value, max_discount_amount, usage_limit, used_count, start_date, end_date, status, created_at
				FROM coupons
				ORDER BY created_at DESC
			`,
		);

		return coupons;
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
