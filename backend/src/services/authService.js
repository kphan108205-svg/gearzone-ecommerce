import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

class AuthService {
	async register({ name, email, password, phone }) {
		const [rows] = await pool.execute("SELECT id FROM users WHERE email = ?", [
			email,
		]);

		if (rows.length > 0) {
			throw new AppError("Email này đã được đăng ký tài khoản!", 409);
		}

		const hashedPassword = await bcrypt.hash(password, 10);
		const [result] = await pool.execute(
			"INSERT INTO users (name, email, password, phone, status) VALUES (?, ?, ?, ?, 1)",
			[name, email, hashedPassword, phone],
		);

		return {
			id: result.insertId,
			name,
			email,
			phone: phone,
		};
	}

	async login({ email, password }) {
		const [rows] = await pool.execute(
			"SELECT id, name, email, password, status FROM users WHERE email = ?",
			[email],
		);

		if (rows.length === 0) {
			throw new AppError("Email hoặc mật khẩu không chính xác!", 401);
		}

		const user = rows[0];

		if (user.status === 0) {
			throw new AppError("Tài khoản của bạn đã bị khóa!", 403);
		}

		if (!user.password) {
			throw new AppError(
				"Tài khoản này được đăng ký bằng Google. Vui lòng đăng nhập bằng Google!",
				400,
			);
		}

		const isPasswordMatch = await bcrypt.compare(password, user.password);
		if (!isPasswordMatch) {
			throw new AppError("Email hoặc mật khẩu không chính xác!", 401);
		}

		const token = jwt.sign(
			{ userId: user.id, email: user.email },
			env.jwt.secret,
			{ expiresIn: env.jwt.expiresIn },
		);

		return {
			token,
			user: {
				id: user.id,
				name: user.name,
				email: user.email,
			},
		};
	}

	async googleAuth(idToken) {
		const client = new OAuth2Client(env.google.clientId);

		let ticket;
		try {
			ticket = await client.verifyIdToken({
				idToken,
				audience: env.google.clientId,
			});
		} catch (error) {
			throw new AppError(
				"Phiên đăng nhập Google đã hết hạn hoặc không hợp lệ. Vui lòng thử lại!",
				401,
			);
		}

		const payload = ticket.getPayload();

		if (!payload.email_verified) {
			throw new AppError("Email Google chưa được xác minh!", 400);
		}

		const { sub: googleId, name, email } = payload;

		const [rows] = await pool.execute(
			"SELECT id, name, email, provider, provider_id, status FROM users WHERE email = ?",
			[email],
		);

		let user;

		if (rows.length > 0) {
			user = rows[0];

			if (user.status === 0) {
				throw new AppError("Tài khoản của bạn đã bị khóa!", 403);
			}

			if (user.provider !== "google" || user.provider_id !== googleId) {
				throw new AppError(
					"Email này đã được liên kết với một phương thức đăng nhập khác!",
					409,
				);
			}
		} else {
			const [result] = await pool.execute(
				"INSERT INTO users (name, email, provider, provider_id, status) VALUES (?, ?, 'google', ?, 1)",
				[name, email, googleId],
			);

			user = { id: result.insertId, name, email };
		}

		const token = jwt.sign(
			{ userId: user.id, email: user.email },
			env.jwt.secret,
			{ expiresIn: env.jwt.expiresIn },
		);

		return {
			token,
			user,
		};
	}
}

export default new AuthService();
