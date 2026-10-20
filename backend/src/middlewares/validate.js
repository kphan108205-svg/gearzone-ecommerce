import { validationResult } from "express-validator";

import AppError from "../utils/AppError.js";

//* Middleware kiểm tra lỗi validate và chuyển về global error handler
export const validate = (req, res, next) => {
	const errors = validationResult(req);

	if (!errors.isEmpty()) {
		const firstError = errors.array()[0].msg;
		const message =
			!firstError || firstError === "Invalid value"
				? "Dữ liệu gửi lên không hợp lệ!"
				: firstError;

		return next(new AppError(message, 400));
	}

	next();
};
