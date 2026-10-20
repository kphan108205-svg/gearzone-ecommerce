import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createSupplierValidator = [
	body("name").trim().notEmpty().isLength({ min: 2, max: 150 }),

	body("email")
		.optional({ values: "falsy" })
		.trim()
		.isEmail()
		.isLength({ max: 100 })
		.normalizeEmail({ gmail_remove_dots: false }),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("address").optional({ values: "falsy" }).trim().isLength({ max: 255 }),

	body("status").optional().isIn([0, 1]),

	validate,
];

export const updateSupplierValidator = [
	param("id").isInt({ min: 1 }),

	body("name").optional().trim().notEmpty().isLength({ min: 2, max: 150 }),

	body("email")
		.optional({ values: "falsy" })
		.trim()
		.isEmail()
		.isLength({ max: 100 })
		.normalizeEmail({ gmail_remove_dots: false }),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("address").optional({ values: "falsy" }).trim().isLength({ max: 255 }),

	body("status").optional().isIn([0, 1]),

	validate,
];

export const supplierIdValidator = [param("id").isInt({ min: 1 }), validate];
