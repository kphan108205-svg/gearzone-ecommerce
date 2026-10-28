import { body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const registerValidator = [
	body("name").trim().notEmpty().isLength({ min: 2, max: 100 }),

	body("email")
		.trim()
		.notEmpty()
		.isEmail()
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password").notEmpty().isLength({ min: 6 }),

	body("phone")
		.trim()
		.notEmpty()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	validate,
];

export const loginValidator = [
	body("email")
		.trim()
		.notEmpty()
		.isEmail()
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password").notEmpty(),

	validate,
];

export const googleValidator = [body("idToken").trim().notEmpty(), validate];

export const updateProfileValidator = [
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

	validate,
];

export const changePasswordValidator = [
	body("current_password").notEmpty(),

	body("new_password").notEmpty().isLength({ min: 6 }),

	validate,
];

export const forgotPasswordValidator = [
	body("email")
		.trim()
		.notEmpty()
		.isEmail()
		.normalizeEmail({ gmail_remove_dots: false }),

	validate,
];

export const resetPasswordValidator = [
	body("email")
		.trim()
		.notEmpty()
		.isEmail()
		.normalizeEmail({ gmail_remove_dots: false }),

	body("otp").trim().notEmpty().isLength({ min: 6, max: 6 }),

	body("password").notEmpty().isLength({ min: 6 }),

	validate,
];
