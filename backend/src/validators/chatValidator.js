import { param, body } from "express-validator";

import { validate } from "../middlewares/validate.js";

export const sendMessageValidator = [
	body("message")
		.isString()
		.withMessage("Nội dung tin nhắn phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Nội dung tin nhắn không được để trống!")
		.isLength({ max: 2000 })
		.withMessage("Tin nhắn tối đa 2000 ký tự!"),

	validate,
];

export const replyMessageValidator = [
	param("id").isInt({ min: 1 }).withMessage("Cuộc hội thoại không hợp lệ!"),

	body("message")
		.isString()
		.withMessage("Nội dung tin nhắn phải là chuỗi ký tự!")
		.trim()
		.notEmpty()
		.withMessage("Nội dung tin nhắn không được để trống!")
		.isLength({ max: 2000 })
		.withMessage("Tin nhắn tối đa 2000 ký tự!"),

	validate,
];

export const conversationIdValidator = [
	param("id").isInt({ min: 1 }).withMessage("Cuộc hội thoại không hợp lệ!"),

	validate,
];
