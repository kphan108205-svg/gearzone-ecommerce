import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const createAddressValidator = [
	body("recipient_name")
		.isString()
		.withMessage("Tên người nhận phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên người nhận không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên người nhận phải từ 2 đến 100 ký tự!"),

	body("phone")
		.isString()
		.withMessage("Số điện thoại phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Số điện thoại không được để trống!")
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("address_detail")
		.isString()
		.withMessage("Chi tiết địa chỉ phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Chi tiết địa chỉ không được để trống!")
		.isLength({ min: 5, max: 255 })
		.withMessage("Chi tiết địa chỉ phải từ 5 đến 255 ký tự!"),

	body("is_default")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const updateAddressValidator = [
	param("id").isInt({ min: 1 }).withMessage("Địa chỉ không hợp lệ!"),

	body("recipient_name")
		.optional()
		.isString()
		.withMessage("Tên người nhận phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Tên người nhận không được để trống!")
		.isLength({ min: 2, max: 100 })
		.withMessage("Tên người nhận phải từ 2 đến 100 ký tự!"),

	body("phone")
		.optional()
		.isString()
		.withMessage("Số điện thoại phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Số điện thoại không được để trống!")
		.matches(/^(?:0(?:3|5|7|8|9))\d{8}$/)
		.withMessage("Số điện thoại không hợp lệ!"),

	body("address_detail")
		.optional()
		.isString()
		.withMessage("Chi tiết địa chỉ phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Chi tiết địa chỉ không được để trống!")
		.isLength({ min: 5, max: 255 })
		.withMessage("Chi tiết địa chỉ phải từ 5 đến 255 ký tự!"),

	body("is_default")
		.optional()
		.isInt({ min: 0, max: 1 })
		.withMessage("Trạng thái không hợp lệ!"),

	validate,
];

export const deleteAddressValidator = [
	param("id").isInt({ min: 1 }).withMessage("Địa chỉ không hợp lệ!"),

	validate,
];
