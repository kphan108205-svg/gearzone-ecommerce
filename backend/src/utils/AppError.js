class AppError extends Error {
	constructor(message, statusCode) {
		super(message);
		this.statusCode = statusCode;

		//* Mã trạng thái 4xx là lỗi nghiệp vụ, 5xx là lỗi hệ thống
		this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";

		//* Phân biệt lỗi do nghiệp vụ / người dùng gây ra với hệ thống
		this.isOperational = true;

		Error.captureStackTrace(this, this.constructor);
	}
}

export default AppError;
