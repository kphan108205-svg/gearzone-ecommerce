import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createAddressValidator = [
	body("recipient_name").trim().notEmpty().isLength({ min: 2, max: 100 }),

	body("phone")
		.trim()
		.notEmpty()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("address_detail").trim().notEmpty().isLength({ min: 5, max: 255 }),

	body("is_default").optional().isIn([0, 1]),

	validate,
];

export const updateAddressValidator = [
	param("id").isInt({ min: 1 }),

	body("recipient_name")
		.optional()
		.trim()
		.notEmpty()
		.isLength({ min: 2, max: 100 }),

	body("phone")
		.optional()
		.trim()
		.notEmpty()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("address_detail")
		.optional()
		.trim()
		.notEmpty()
		.isLength({ min: 5, max: 255 }),

	body("is_default").optional().isIn([0, 1]),

	validate,
];

export const addressIdValidator = [param("id").isInt({ min: 1 }), validate];
