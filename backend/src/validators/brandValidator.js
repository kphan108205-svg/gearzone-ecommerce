import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createBrandValidator = [
	body("name")
		.isString()
		.withMessage("Tên thương hiệu phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên thương hiệu không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên thương hiệu phải từ 2 đến 100 ký tự!"),

	body("logo")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Đường dẫn ảnh phải là chuỗi ký tự!")
		.trim()
		.isURL({ require_tld: false })
		.withMessage("Đường dẫn ảnh không hợp lệ!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateBrandValidator = [
	param("id").isInt({ min: 1 }).withMessage("Thương hiệu không hợp lệ!"),

	body("name")
		.optional()
		.isString()
		.withMessage("Tên thương hiệu phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên thương hiệu không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên thương hiệu phải từ 2 đến 100 ký tự!"),

	body("logo")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Đường dẫn ảnh phải là chuỗi ký tự!")
		.trim()
		.isURL({ require_tld: false })
		.withMessage("Đường dẫn ảnh không hợp lệ!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const deleteBrandValidator = [
	param("id").isInt({ min: 1 }).withMessage("Thương hiệu không hợp lệ!"),

	validate,
];
