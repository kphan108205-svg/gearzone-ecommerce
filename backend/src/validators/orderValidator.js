import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createOrderValidator = [
	body("payment_method_id")
		.isInt({ min: 1 })
		.withMessage("Phương thức thanh toán không hợp lệ!"),

	body("shipping_address")
		.isString()
		.withMessage("Địa chỉ giao hàng phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Địa chỉ giao hàng không được để trống!")
		.isLength({ max: 500 })
		.withMessage("Địa chỉ giao hàng tối đa 500 ký tự!"),

	body("items")
		.isArray({ min: 1 })
		.withMessage("Đơn hàng phải có ít nhất một sản phẩm!"),

	body("items.*.product_id")
		.isInt({ min: 1 })
		.withMessage("Sản phẩm không hợp lệ!"),

	body("items.*.quantity")
		.isInt({ min: 1 })
		.withMessage("Số lượng phải là số nguyên lớn hơn 0!"),

	body("coupon_code")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Mã giảm giá phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 50 })
		.withMessage("Mã giảm giá tối đa 50 ký tự!"),

	validate,
];

export const updateOrderStatusValidator = [
	param("id").isInt({ min: 1 }).withMessage("Đơn hàng không hợp lệ!"),

	body("status")
		.isString()
		.withMessage("Trạng thái đơn hàng phải là chuỗi ký tự!")
		.trim()
		.isIn(["pending", "processing", "shipping", "delivered", "cancelled"])
		.withMessage("Trạng thái đơn hàng không hợp lệ!"),

	validate,
];

export const orderIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Đơn hàng không hợp lệ!"),

	validate,
];
