import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createOrderValidator = [
	body("payment_method_id").isInt({ min: 1 }),

	body("shipping_address").trim().notEmpty().isLength({ max: 500 }),

	body("items").isArray({ min: 1 }),
	body("items.*.product_id").isInt({ min: 1 }),
	body("items.*.quantity").isInt({ min: 1 }),

	body("coupon_code")
		.optional({ values: "falsy" })
		.trim()
		.isLength({ max: 50 }),

	validate,
];

export const updateOrderStatusValidator = [
	param("id").isInt({ min: 1 }),

	body("status")
		.trim()
		.isIn(["pending", "processing", "shipping", "delivered", "cancelled"]),

	validate,
];

export const orderIdValidator = [param("id").isInt({ min: 1 }), validate];
