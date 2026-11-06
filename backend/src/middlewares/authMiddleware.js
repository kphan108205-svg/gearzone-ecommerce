import jwt from "jsonwebtoken";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

export const authenticateUser = async (req, res, next) => {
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

	if (!decoded.userId) {
		throw new AppError("Thông tin tài khoản không hợp lệ!", 403);
	}

	const [[currentUser]] = await pool.execute(
		"SELECT id, name, email, phone, provider, status FROM users WHERE id = ?",
		[decoded.userId],
	);

	if (!currentUser) {
		throw new AppError(
			"Phiên đăng nhập không hợp lệ hoặc đã hết hạn! Vui lòng đăng nhập lại.",
			401,
		);
	}

	if (currentUser.status === 0) {
		throw new AppError("Tài khoản của bạn đã bị khóa!", 403);
	}

	req.user = currentUser;

	next();
};

export const optionalAuthenticateUser = async (req, res, next) => {
	let token = null;

	if (
		req.headers.authorization &&
		req.headers.authorization.startsWith("Bearer")
	) {
		token = req.headers.authorization.split(" ")[1];
	}

	if (!token) {
		req.user = null;
		return next();
	}

	try {
		const decoded = jwt.verify(token, env.jwt.secret);
		if (decoded?.userId) {
			const [[currentUser]] = await pool.execute(
				"SELECT id, name, email, phone, provider, status FROM users WHERE id = ?",
				[decoded.userId],
			);

			if (currentUser && currentUser.status !== 0) {
				req.user = currentUser;
			} else {
				req.user = null;
			}
		} else {
			req.user = null;
		}
	} catch {
		req.user = null;
	}

	next();
};

export const authenticateStaff = async (req, res, next) => {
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

	if (!decoded.staffId) {
		throw new AppError("Thông tin tài khoản không hợp lệ!", 403);
	}

	const [[currentStaff]] = await pool.execute(
		`
			SELECT s.id, s.role_id, r.name AS role_name, s.full_name, s.email, s.phone, s.status 
			FROM staffs s 
			JOIN roles r ON s.role_id = r.id 
			WHERE s.id = ?
		`,
		[decoded.staffId],
	);

	if (!currentStaff) {
		throw new AppError(
			"Phiên đăng nhập không hợp lệ hoặc đã hết hạn! Vui lòng đăng nhập lại.",
			401,
		);
	}

	if (currentStaff.status === 0) {
		throw new AppError("Tài khoản của bạn đã bị khóa!", 403);
	}

	req.staff = currentStaff;

	next();
};

export const authenticateUserOrStaff = async (req, res, next) => {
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

	if (decoded.userId) {
		const [[currentUser]] = await pool.execute(
			"SELECT id, name, email, phone, provider, status FROM users WHERE id = ?",
			[decoded.userId],
		);

		if (!currentUser || currentUser.status === 0) {
			throw new AppError("Tài khoản không hợp lệ hoặc đã bị khóa!", 403);
		}

		req.user = currentUser;

		return next();
	}

	if (decoded.staffId) {
		const [[currentStaff]] = await pool.execute(
			`
			SELECT s.id, s.role_id, r.name AS role_name, s.full_name, s.email, s.phone, s.status 
			FROM staffs s 
			JOIN roles r ON s.role_id = r.id 
			WHERE s.id = ?
		`,
			[decoded.staffId],
		);

		if (!currentStaff || currentStaff.status === 0) {
			throw new AppError("Tài khoản không hợp lệ hoặc đã bị khóa!", 403);
		}

		req.staff = currentStaff;

		return next();
	}

	throw new AppError("Thông tin tài khoản không hợp lệ!", 403);
};

export const authorizeRoles = (...roles) => {
	return (req, res, next) => {
		if (req.staff && req.staff.role_name === "super_admin") {
			return next();
		}

		if (!req.staff || !roles.includes(req.staff.role_name)) {
			throw new AppError("Bạn không có quyền thực hiện thao tác này!", 403);
		}

		next();
	};
};
