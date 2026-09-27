import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createCategoryValidator = [
	body("name")
		.isString()
		.withMessage("Tên danh mục phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên danh mục không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên danh mục phải từ 2 đến 100 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateCategoryValidator = [
	param("id").isInt({ min: 1 }).withMessage("Danh mục không hợp lệ!"),

	body("name")
		.optional()
		.isString()
		.withMessage("Tên danh mục phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên danh mục không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên danh mục phải từ 2 đến 100 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const deleteCategoryValidator = [
	param("id").isInt({ min: 1 }).withMessage("Danh mục không hợp lệ!"),

	validate,
];
