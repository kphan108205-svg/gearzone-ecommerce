import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createBrandValidator = [
	body("name").trim().notEmpty().isLength({ min: 2, max: 100 }),
	body("logo")
		.optional({ values: "falsy" })
		.trim()
		.isURL({ require_tld: false })
		.isLength({ max: 255 }),
	body("status").optional().isIn([0, 1]),
	validate,
];

export const updateBrandValidator = [
	param("id").isInt({ min: 1 }),
	body("name").optional().trim().notEmpty().isLength({ min: 2, max: 100 }),
	body("logo")
		.optional({ values: "falsy" })
		.trim()
		.isURL({ require_tld: false })
		.isLength({ max: 255 }),
	body("status").optional().isIn([0, 1]),
	validate,
];

export const deleteBrandValidator = [param("id").isInt({ min: 1 }), validate];
