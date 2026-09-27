import { body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const registerValidator = [
	body("name")
		.isString()
		.withMessage("Họ và tên phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Họ và tên không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Họ và tên phải từ 2 đến 100 ký tự!"),

	body("email")
		.isString()
		.withMessage("Email phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Email không được để trống!")
		.isEmail()
		.withMessage("Địa chỉ email không đúng định dạng!")
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password")
		.isString()
		.withMessage("Mật khẩu phải là chuỗi ký tự!")
		.notEmpty()
		.withMessage("Mật khẩu không được để trống!")
		.isLength({ min: 6 })
		.withMessage("Mật khẩu phải chứa ít nhất 6 ký tự!"),

	body("phone")
		.isString()
		.withMessage("Số điện thoại phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Số điện thoại không được để trống!")
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	validate,
];

export const loginValidator = [
	body("email")
		.isString()
		.withMessage("Email phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Email không được để trống!")
		.isEmail()
		.withMessage("Địa chỉ email không đúng định dạng!")
		.normalizeEmail({ gmail_remove_dots: false }),

	body("password")
		.isString()
		.withMessage("Mật khẩu phải là chuỗi ký tự!")
		.notEmpty()
		.withMessage("Mật khẩu không được để trống!"),

	validate,
];

export const googleValidator = [
	body("idToken")
		.isString()
		.withMessage("Đã có lỗi xảy ra, vui lòng đăng nhập lại!")
		.trim()
		.notEmpty()
		.withMessage("Đã có lỗi xảy ra, vui lòng đăng nhập lại!"),

	validate,
];
