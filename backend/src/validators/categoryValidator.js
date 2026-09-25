import { body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createCategoryValidator = [
	body("name")
		.trim()
		.notEmpty()
		.withMessage("Tên danh mục không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên danh mục phải từ 2 đến 100 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái status phải là 0 hoặc 1!"),

	validate,
];

export const updateCategoryValidator = [
	body("name")
		.optional()
		.trim()
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên danh mục phải từ 2 đến 100 ký tự!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái status phải là 0 hoặc 1!"),

	validate,
];
