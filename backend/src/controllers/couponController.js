import CouponService from "../services/couponService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createCoupon = async (req, res) => {
	const {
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
	} = req.body;

	const result = await CouponService.createCoupon({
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
	});

	return ApiResponse.send(res, "Tạo mã giảm giá thành công!", 201, {
		coupon: result,
	});
};

export const updateCoupon = async (req, res) => {
	const { id } = req.params;
	const {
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
	} = req.body;

	const result = await CouponService.updateCoupon(id, {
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
	});

	return ApiResponse.send(res, "Cập nhật mã giảm giá thành công!", 200, {
		coupon: result,
	});
};

export const deleteCoupon = async (req, res) => {
	const { id } = req.params;

	await CouponService.deleteCoupon(id);

	return ApiResponse.send(res, "Xóa mã giảm giá thành công!", 200);
};

export const getActiveCoupons = async (req, res) => {
	const userId = req.user?.id || null;
	const result = await CouponService.getActiveCoupons(userId);

	return ApiResponse.send(
		res,
		"Lấy danh sách mã giảm giá khả dụng thành công!",
		200,
		{ coupons: result },
	);
};

export const getAllCoupons = async (req, res) => {
	const result = await CouponService.getAllCoupons();

	return ApiResponse.send(res, "Lấy danh sách mã giảm giá thành công!", 200, {
		coupons: result,
	});
};

export const getCouponById = async (req, res) => {
	const { id } = req.params;

	const result = await CouponService.getCouponById(id);

	return ApiResponse.send(res, "Lấy thông tin mã giảm giá thành công!", 200, {
		coupon: result,
	});
};

export const applyCoupon = async (req, res) => {
	const { code, subtotal } = req.body;
	const userId = req.user?.id || null;

	const result = await CouponService.applyCoupon(code, subtotal, userId);

	return ApiResponse.send(res, "Áp dụng mã giảm giá thành công!", 200, {
		coupon: result,
	});
};
