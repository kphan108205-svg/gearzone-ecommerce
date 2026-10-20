import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createProductValidator = [
	body("category_id").isInt({ min: 1 }),
	body("brand_id").isInt({ min: 1 }),
	body("name").trim().notEmpty().isLength({ min: 3, max: 255 }),

	body("original_price").optional().isFloat({ min: 0 }),

	body("price")
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			const origPrice = Number(req.body.original_price);
			if (origPrice > 0 && Number(value) > origPrice) {
				return false;
			}
			return true;
		}),

	body("stock_quantity").isInt({ min: 0 }),
	body("description").trim().notEmpty(),

	body("specifications").custom((value) => {
		if (!value || typeof value !== "object" || Array.isArray(value)) {
			return false;
		}
		if (Object.keys(value).length === 0) {
			return false;
		}
		return true;
	}),

	body("status").optional().isIn([0, 1]),

	body("images").isArray({ min: 1 }),
	body("images.*.image_url").trim().notEmpty().isURL({ require_tld: false }),
	body("images.*.is_primary").optional().isIn([0, 1]),

	validate,
];

export const updateProductValidator = [
	param("id").isInt({ min: 1 }),

	body("category_id").optional().isInt({ min: 1 }),
	body("brand_id").optional().isInt({ min: 1 }),
	body("name").optional().trim().notEmpty().isLength({ min: 3, max: 255 }),

	body("original_price")
		.optional()
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			if (req.body.price !== undefined) {
				const sellPrice = Number(req.body.price);
				if (Number(value) > 0 && sellPrice > 0 && Number(value) < sellPrice) {
					return false;
				}
			}
			return true;
		}),

	body("price")
		.optional()
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			if (req.body.original_price !== undefined) {
				const origPrice = Number(req.body.original_price);
				if (origPrice > 0 && Number(value) > origPrice) {
					return false;
				}
			}
			return true;
		}),

	body("stock_quantity").optional().isInt({ min: 0 }),
	body("description").optional().trim().notEmpty(),

	body("specifications")
		.optional()
		.custom((value) => {
			if (!value || typeof value !== "object" || Array.isArray(value)) {
				return false;
			}
			if (Object.keys(value).length === 0) {
				return false;
			}
			return true;
		}),

	body("status").optional().isIn([0, 1]),

	body("images").optional().isArray({ min: 1 }),
	body("images.*.image_url")
		.optional()
		.trim()
		.notEmpty()
		.isURL({ require_tld: false }),
	body("images.*.is_primary").optional().isIn([0, 1]),

	validate,
];

export const deleteProductValidator = [param("id").isInt({ min: 1 }), validate];
