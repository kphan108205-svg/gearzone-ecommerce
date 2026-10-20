import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createCouponValidator = [
	body("code")
		.trim()
		.notEmpty()
		.isLength({ min: 3, max: 50 })
		.matches(/^[A-Za-z0-9_-]+$/),

	body("description")
		.optional({ values: "falsy" })
		.trim()
		.isLength({ max: 255 }),

	body("discount_type").trim().isIn(["percentage", "fixed_amount"]),

	body("discount_value")
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			if (req.body.discount_type === "percentage" && Number(value) > 100) {
				return false;
			}
			return true;
		}),

	body("min_order_value").optional({ values: "falsy" }).isFloat({ min: 0 }),

	body("max_discount_amount")
		.optional({ values: "falsy" })
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			if (req.body.discount_type === "fixed_amount" && value) {
				return false;
			}
			return true;
		}),

	body("usage_limit").optional({ values: "falsy" }).isInt({ min: 0 }),

	body("start_date").notEmpty().isISO8601(),

	body("end_date")
		.notEmpty()
		.isISO8601()
		.custom((value, { req }) => {
			if (
				req.body.start_date &&
				new Date(value) <= new Date(req.body.start_date)
			) {
				return false;
			}
			return true;
		}),

	body("status").optional().isIn([0, 1]),

	validate,
];

export const updateCouponValidator = [
	param("id").isInt({ min: 1 }),

	body("code")
		.optional()
		.trim()
		.notEmpty()
		.isLength({ min: 3, max: 50 })
		.matches(/^[A-Za-z0-9_-]+$/),

	body("description")
		.optional({ values: "falsy" })
		.trim()
		.isLength({ max: 255 }),

	body("discount_type").optional().trim().isIn(["percentage", "fixed_amount"]),

	body("discount_value")
		.optional()
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			if (req.body.discount_type === "percentage" && Number(value) > 100) {
				return false;
			}
			return true;
		}),

	body("min_order_value").optional({ values: "falsy" }).isFloat({ min: 0 }),

	body("max_discount_amount")
		.optional({ values: "falsy" })
		.isFloat({ min: 0 })
		.custom((value, { req }) => {
			if (req.body.discount_type === "fixed_amount" && value) {
				return false;
			}
			return true;
		}),

	body("usage_limit").optional({ values: "falsy" }).isInt({ min: 0 }),

	body("start_date").optional().isISO8601(),

	body("end_date")
		.optional()
		.isISO8601()
		.custom((value, { req }) => {
			if (
				req.body.start_date &&
				new Date(value) <= new Date(req.body.start_date)
			) {
				return false;
			}
			return true;
		}),

	body("status").optional().isIn([0, 1]),

	validate,
];

export const applyCouponValidator = [
	body("code").trim().notEmpty(),

	body("subtotal").isFloat({ min: 0 }),

	validate,
];

export const couponIdValidator = [param("id").isInt({ min: 1 }), validate];
