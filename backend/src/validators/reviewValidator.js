import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createReviewValidator = [
	body("product_id").isInt({ min: 1 }).withMessage("Sản phẩm không hợp lệ!"),

	body("rating")
		.isInt({ min: 1, max: 5 })
		.withMessage("Số sao đánh giá không hợp lệ!"),

	body("content")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Nội dung đánh giá phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 1000 })
		.withMessage("Nội dung đánh giá tối đa 1000 ký tự!"),

	validate,
];

export const updateReviewValidator = [
	param("id").isInt({ min: 1 }).withMessage("Đánh giá không hợp lệ!"),

	body("rating")
		.optional()
		.isInt({ min: 1, max: 5 })
		.withMessage("Số sao đánh giá không hợp lệ!"),

	body("content")
		.optional({ values: "falsy" })
		.isString()
		.withMessage("Nội dung đánh giá phải là chuỗi ký tự!")
		.trim()
		.isLength({ max: 1000 })
		.withMessage("Nội dung đánh giá tối đa 1000 ký tự!"),

	validate,
];

export const reviewIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Đánh giá không hợp lệ!"),

	validate,
];

export const productIdParamValidator = [
	param("productId").isInt({ min: 1 }).withMessage("Sản phẩm không hợp lệ!"),

	validate,
];
