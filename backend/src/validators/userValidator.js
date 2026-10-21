import { body, param } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const userIdValidator = [param("id").isInt({ min: 1 }), validate];

export const updateUserStatusValidator = [
	param("id").isInt({ min: 1 }),

	body("status").isIn([0, 1]),

	validate,
];

export const updateUserValidator = [
	param("id").isInt({ min: 1 }),

	body("name").optional().trim().notEmpty().isLength({ min: 2, max: 100 }),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("gender").optional({ values: "falsy" }).isIn(["male", "female"]),

	body("birthday")
		.optional({ values: "falsy" })
		.isDate({ format: "YYYY-MM-DD" })
		.custom((val) => {
			const dob = new Date(val);
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			if (dob >= today) {
				return false;
			}
			return true;
		}),

	body("status").optional().isIn([0, 1]),

	validate,
];
