import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const addToWishlistValidator = [
	body("product_id")
		.notEmpty()
		.withMessage("Vui lòng chọn sản phẩm!")
		.isInt({ min: 1 })
		.withMessage("Sản phẩm không hợp lệ!"),

	validate,
];

export const removeFromWishlistValidator = [
	param("productId").isInt({ min: 1 }).withMessage("Sản phẩm không hợp lệ!"),

	validate,
];
