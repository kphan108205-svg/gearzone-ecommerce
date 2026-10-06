import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createSupplierValidator = [
	body("name")
		.isString()
		.withMessage("Tên nhà cung cấp phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên nhà cung cấp không được để trống!")
		.isLength({ min: 2, max: 150 })
		.withMessage("Tên nhà cung cấp phải từ 2 đến 150 ký tự!"),

	body("email")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Email phải là chuỗi ký tự!")
		.trim()
		.isEmail()
		.withMessage("Email không đúng định dạng!")
		.normalizeEmail({ gmail_remove_dots: false }),

	body("phone")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Số điện thoại phải là chuỗi ký tự!")
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("address")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Địa chỉ phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 255 })
		.withMessage("Địa chỉ tối đa 255 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateSupplierValidator = [
	param("id").isInt({ min: 1 }).withMessage("Nhà cung cấp không hợp lệ!"),

	body("name")
		.optional()
		.isString()
		.withMessage("Tên nhà cung cấp phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên nhà cung cấp không được để trống!")
		.isLength({ min: 2, max: 150 })
		.withMessage("Tên nhà cung cấp phải từ 2 đến 150 ký tự!"),

	body("email")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Email phải là chuỗi ký tự!")
		.trim()
		.isEmail()
		.withMessage("Email không đúng định dạng!")
		.normalizeEmail({ gmail_remove_dots: false }),

	body("phone")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Số điện thoại phải là chuỗi ký tự!")
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("address")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Địa chỉ phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 255 })
		.withMessage("Địa chỉ tối đa 255 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const supplierIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Nhà cung cấp không hợp lệ!"),

	validate,
];
