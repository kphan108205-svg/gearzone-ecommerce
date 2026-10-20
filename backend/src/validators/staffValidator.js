import { param, body } from "express-validator";
import { validate } from "../middlewares/validate.js";

export const staffLoginValidator = [
	body("email")
		.trim()
		.notEmpty()
		.isEmail()
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password").notEmpty(),

	validate,
];

export const createStaffValidator = [
	body("role_id").isInt({ min: 1 }),

	body("full_name").trim().notEmpty().isLength({ min: 2, max: 100 }),

	body("email")
		.trim()
		.notEmpty()
		.isEmail()
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password").notEmpty().isLength({ min: 6 }),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("gender").optional({ values: "falsy" }).isIn(["male", "female"]),

	body("date_of_birth")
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

	body("address").optional({ values: "falsy" }).trim().isLength({ max: 255 }),

	body("status").optional().isIn([0, 1]),

	validate,
];

export const updateStaffValidator = [
	param("id").isInt({ min: 1 }),

	body("role_id").optional().isInt({ min: 1 }),

	body("full_name").optional().trim().notEmpty().isLength({ min: 2, max: 100 }),

	body("password").optional({ values: "falsy" }).isLength({ min: 6 }),

	body("phone")
		.optional({ values: "falsy" })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/),

	body("gender").optional({ values: "falsy" }).isIn(["male", "female"]),

	body("date_of_birth")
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

	body("address").optional({ values: "falsy" }).trim().isLength({ max: 255 }),

	body("status").optional().isIn([0, 1]),

	validate,
];

export const staffIdValidator = [param("id").isInt({ min: 1 }), validate];
