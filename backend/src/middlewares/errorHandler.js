import AppError from "../utils/AppError.js";
import { env } from "../config/env.js";

//* Middleware xử lý request đến route không tồn tại, trả lỗi 404
export const notFoundHandler = (req, res, next) => {
	const err = new AppError(
		`Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`,
		"404",
	);
	next(err);
};

//* Middleware xử lý lỗi tập trung cho toàn bộ ứng dụng
export const globalErrorHandler = (err, req, res, next) => {
	const statusCode = Number(err.statusCode) || 500;
	const status = err.status || "error";

	let message = err.message;
	if (env.nodeEnv === "production" && !err.isOperational) {
		message = "Đã xảy ra lỗi hệ thống, vui lòng thử lại sau!";
	}

	return res.status(statusCode).json({
		status,
		message,
		...(env.nodeEnv === "development" && { stack: err.stack }),
	});
};
