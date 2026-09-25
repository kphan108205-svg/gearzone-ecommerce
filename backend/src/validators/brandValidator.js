import { body } from "express-validator";
import { validate } from "../middlewares/validate.js";

export const createBrandValidator = [
	body("name")
		.trim()
		.notEmpty()
		.withMessage("Tên thương hiệu không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên thương hiệu phải từ 2 đến 100 ký tự!"),

	body("logo")
		.optional({ checkFalsy: true })
		.isURL()
		.withMessage("Logo phải là một đường link URL hợp lệ!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái status phải là 0 hoặc 1!"),

	validate,
];

export const updateBrandValidator = [
	body("name")
		.optional()
		.trim()
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên thương hiệu phải từ 2 đến 100 ký tự!"),

	body("logo")
		.optional({ checkFalsy: true })
		.isURL()
		.withMessage("Logo phải là một đường link URL hợp lệ!"),

	body("status")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái status phải là 0 hoặc 1!"),

	validate,
];
