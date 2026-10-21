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
