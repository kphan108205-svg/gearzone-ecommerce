import jwt from "jsonwebtoken";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

export const authenticate = async (req, res, next) => {
	let token;
	if (
		req.headers.authorization &&
		req.headers.authorization.startsWith("Bearer")
	) {
		token = req.headers.authorization.split(" ")[1];
	} else {
		throw new AppError(
			"Bạn chưa đăng nhập! Vui lòng đăng nhập để tiếp tục.",
			401,
		);
	}

	let decoded;
	try {
		decoded = jwt.verify(token, env.jwt.secret);
	} catch (error) {
		throw new AppError(
			"Phiên đăng nhập không hợp lệ hoặc đã hết hạn! Vui lòng đăng nhập lại.",
			401,
		);
	}

	const [rows] = await pool.execute(
		"SELECT id, name, email, phone, provider, status FROM users WHERE id = ?",
		[decoded.userId],
	);

	if (rows.length === 0) {
		throw new AppError(
			"Phiên đăng nhập không hợp lệ hoặc đã hết hạn! Vui lòng đăng nhập lại.",
			401,
		);
	}

	const currentUser = rows[0];

	if (currentUser.status === 0) {
		throw new AppError("Tài khoản của bạn đã bị khóa!", 403);
	}

	req.user = currentUser;

	next();
};
