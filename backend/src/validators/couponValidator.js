import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createCouponValidator = [
	body("code")
		.isString()
		.withMessage("Mã giảm giá phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Mã giảm giá không được để trống!")
		.isLength({ min: 3, max: 50 })
		.withMessage("Mã giảm giá phải từ 3 đến 50 ký tự!")
		.matches(/^[A-Za-z0-9_-]+$/)
		.withMessage(
			"Mã giảm giá chỉ được chứa chữ cái, chữ số, dấu gạch nối và gạch dưới!",
		),

	body("description")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Mô tả phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 255 })
		.withMessage("Mô tả tối đa 255 ký tự!"),

	body("discount_type")
		.isString()
		.withMessage("Loại giảm giá phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Loại giảm giá không được để trống!")
		.isIn(["percentage", "fixed_amount"])
		.withMessage("Loại giảm giá phải là 'percentage' hoặc 'fixed_amount'!"),

	body("discount_value")
		.notEmpty()
		.withMessage("Giá trị giảm không được để trống!")
		.isFloat({ min: 0 })
		.withMessage("Giá trị giảm phải là số lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			if (req.body.discount_type === "percentage" && value > 100) {
				throw new Error("Giảm giá theo phần trăm không được vượt quá 100%!");
			}

			return true;
		}),

	body("min_order_value")
		.optional({ values: "falsy" })
		.isFloat({ min: 0 })
		.withMessage("Giá trị đơn hàng tối thiểu phải lớn hơn hoặc bằng 0!"),

	body("max_discount_amount")
		.optional({ values: "falsy" })
		.isFloat({ min: 0 })
		.withMessage("Số tiền giảm tối đa phải lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			if (req.body.discount_type === "fixed_amount" && value) {
				throw new Error(
					"Không cần thiết lập số tiền giảm tối đa khi chọn loại giảm giá cố định!",
				);
			}

			return true;
		}),

	body("usage_limit")
		.optional({ values: "falsy" })
		.isInt({ min: 0 })
		.withMessage("Giới hạn sử dụng phải là số nguyên không âm!"),

	body("start_date")
		.notEmpty()
		.withMessage("Ngày bắt đầu không được để trống!")
		.isISO8601()
		.withMessage("Ngày bắt đầu phải đúng định dạng ngày giờ hợp lệ!"),

	body("end_date")
		.notEmpty()
		.withMessage("Ngày kết thúc không được để trống!")
		.isISO8601()
		.withMessage("Ngày kết thúc phải đúng định dạng ngày giờ hợp lệ!")
		.custom((value, { req }) => {
			if (
				req.body.start_date &&
				new Date(value) <= new Date(req.body.start_date)
			) {
				throw new Error("Ngày kết thúc phải sau ngày bắt đầu!");
			}

			return true;
		}),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateCouponValidator = [
	param("id").isInt({ min: 1 }).withMessage("Mã giảm giá không hợp lệ!"),

	body("code")
		.optional()
		.isString()
		.withMessage("Mã giảm giá phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Mã giảm giá không được để trống!")
		.isLength({ min: 3, max: 50 })
		.withMessage("Mã giảm giá phải từ 3 đến 50 ký tự!")
		.matches(/^[A-Za-z0-9_-]+$/)
		.withMessage(
			"Mã giảm giá chỉ được chứa chữ cái, chữ số, dấu gạch nối và gạch dưới!",
		),

	body("description")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Mô tả phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 255 })
		.withMessage("Mô tả tối đa 255 ký tự!"),

	body("discount_type")
		.optional()
		.isString()
		.withMessage("Loại giảm giá phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Loại giảm giá không được để trống!")
		.isIn(["percentage", "fixed_amount"])
		.withMessage("Loại giảm giá phải là 'percentage' hoặc 'fixed_amount'!"),

	body("discount_value")
		.optional()
		.notEmpty()
		.withMessage("Giá trị giảm không được để trống!")
		.isFloat({ min: 0 })
		.withMessage("Giá trị giảm phải là số lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			if (req.body.discount_type === "percentage" && value > 100) {
				throw new Error("Giảm giá theo phần trăm không được vượt quá 100%!");
			}

			return true;
		}),

	body("min_order_value")
		.optional({ values: "falsy" })
		.isFloat({ min: 0 })
		.withMessage("Giá trị đơn hàng tối thiểu phải lớn hơn hoặc bằng 0!"),

	body("max_discount_amount")
		.optional({ values: "falsy" })
		.isFloat({ min: 0 })
		.withMessage("Số tiền giảm tối đa phải lớn hơn hoặc bằng 0!")
		.custom((value, { req }) => {
			if (req.body.discount_type === "fixed_amount" && value) {
				throw new Error(
					"Không cần thiết lập số tiền giảm tối đa khi chọn loại giảm giá cố định!",
				);
			}

			return true;
		}),

	body("usage_limit")
		.optional({ values: "falsy" })
		.isInt({ min: 0 })
		.withMessage("Giới hạn sử dụng phải là số nguyên không âm!"),

	body("start_date")
		.optional()
		.notEmpty()
		.withMessage("Ngày bắt đầu không được để trống!")
		.isISO8601()
		.withMessage("Ngày bắt đầu phải đúng định dạng ngày giờ hợp lệ!"),

	body("end_date")
		.optional()
		.notEmpty()
		.withMessage("Ngày kết thúc không được để trống!")
		.isISO8601()
		.withMessage("Ngày kết thúc phải đúng định dạng ngày giờ hợp lệ!")
		.custom((value, { req }) => {
			if (
				req.body.start_date &&
				new Date(value) <= new Date(req.body.start_date)
			) {
				throw new Error("Ngày kết thúc phải sau ngày bắt đầu!");
			}

			return true;
		}),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const applyCouponValidator = [
	body("code")
		.isString()
		.withMessage("Mã giảm giá phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Vui lòng nhập mã giảm giá!"),

	body("subtotal")
		.notEmpty()
		.withMessage("Tổng tiền đơn hàng không được để trống!")
		.isFloat({ min: 0 })
		.withMessage("Tổng tiền đơn hàng phải lớn hơn hoặc bằng 0!"),

	validate,
];

export const couponIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Mã giảm giá không hợp lệ!"),

	validate,
];
