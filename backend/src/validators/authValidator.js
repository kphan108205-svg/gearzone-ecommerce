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
	body("name")
		.optional()
		.trim()
		.notEmpty()
		.withMessage("Họ và tên không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Họ và tên phải từ 2 đến 100 ký tự!"),

	body("phone")
		.optional({ checkFalsy: true })
		.trim()
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("gender")
		.optional({ checkFalsy: true })
		.isIn(["male", "female"])
		.withMessage("Giới tính phải là Nam hoặc Nữ!"),

	body("birthday")
		.optional({ checkFalsy: true })
		.isISO8601()
		.withMessage("Ngày sinh không đúng định dạng YYYY-MM-DD!"),

	validate,
];

export const changePasswordValidator = [
	body("current_password")
		.notEmpty()
		.withMessage("Mật khẩu hiện tại không được để trống!"),

	body("new_password")
		.notEmpty()
		.withMessage("Mật khẩu mới không được để trống!")
		.isLength({ min: 6 })
		.withMessage("Mật khẩu mới phải chứa ít nhất 6 ký tự!"),

	validate,
];
