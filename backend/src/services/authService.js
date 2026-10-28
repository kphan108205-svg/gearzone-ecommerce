import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import emailService from "./emailService.js";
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

	async getProfile(userId) {
		const [[user]] = await pool.execute(
			`
				SELECT id, name, email, phone, gender, birthday, provider, status, created_at
				FROM users
				WHERE id = ?
			`,
			[userId],
		);

		if (!user) {
			throw new AppError("Không tìm thấy thông tin người dùng!", 404);
		}

		const [[orderStats]] = await pool.execute(
			`
				SELECT 
					COUNT(id) AS total_orders,
					COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered_orders,
					COALESCE(SUM(CASE WHEN status = 'delivered' THEN total_amount ELSE 0 END), 0) AS total_spent
				FROM orders
				WHERE user_id = ?
			`,
			[userId],
		);

		const [[wishlistStats]] = await pool.execute(
			"SELECT COUNT(id) AS wishlist_count FROM wishlists WHERE user_id = ?",
			[userId],
		);

		const [[addressStats]] = await pool.execute(
			"SELECT COUNT(id) AS address_count FROM user_addresses WHERE user_id = ?",
			[userId],
		);

		const totalSpent = Number(orderStats?.total_spent || 0);

		return {
			...user,
			stats: {
				total_orders: Number(orderStats?.total_orders || 0),
				delivered_orders: Number(orderStats?.delivered_orders || 0),
				total_spent: totalSpent,
				wishlist_count: Number(wishlistStats?.wishlist_count || 0),
				address_count: Number(addressStats?.address_count || 0),
			},
		};
	}

	async updateProfile(userId, { name, phone, gender, birthday }) {
		const [[user]] = await pool.execute("SELECT id FROM users WHERE id = ?", [
			userId,
		]);

		if (!user) {
			throw new AppError("Không tìm thấy thông tin người dùng!", 404);
		}

		await pool.execute(
			`
				UPDATE users
				SET name = COALESCE(?, name),
					phone = ?,
					gender = ?,
					birthday = ?
				WHERE id = ?
			`,
			[
				name ? name.trim() : null,
				phone ? phone.trim() : null,
				gender || null,
				birthday || null,
				userId,
			],
		);

		return this.getProfile(userId);
	}

	async changePassword(userId, { current_password, new_password }) {
		const [[user]] = await pool.execute(
			"SELECT id, password, provider FROM users WHERE id = ?",
			[userId],
		);

		if (!user) {
			throw new AppError("Không tìm thấy thông tin người dùng!", 404);
		}

		if (user.provider === "google" && !user.password) {
			throw new AppError(
				"Tài khoản của bạn đăng ký qua Google, không thể đổi mật khẩu cục bộ!",
				400,
			);
		}

		const isMatch = await bcrypt.compare(current_password, user.password);
		if (!isMatch) {
			throw new AppError("Mật khẩu hiện tại không chính xác!", 400);
		}

		const hashedPassword = await bcrypt.hash(new_password, 10);
		await pool.execute("UPDATE users SET password = ? WHERE id = ?", [
			hashedPassword,
			userId,
		]);

		return true;
	}

	async forgotPassword(email) {
		const [[user]] = await pool.execute(
			"SELECT id, name, email, password, provider, status FROM users WHERE email = ?",
			[email],
		);

		if (!user) {
			throw new AppError("Không tìm thấy tài khoản với email này!", 404);
		}

		if (user.status === 0) {
			throw new AppError(
				"Tài khoản của bạn đã bị khóa! Vui lòng liên hệ CSKH.",
				403,
			);
		}

		if (user.provider === "google" && !user.password) {
			throw new AppError(
				"Tài khoản này được đăng ký qua Google. Vui lòng đăng nhập bằng Google!",
				400,
			);
		}

		const otp = Math.floor(100000 + Math.random() * 900000).toString();
		const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

		await pool.execute(
			"UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?",
			[otp, expiresAt, user.id],
		);

		await emailService.sendResetPasswordOtp(user.email, user.name, otp);

		return {
			email: user.email,
			expiresInMinutes: 15,
		};
	}

	async resetPassword({ email, otp, password }) {
		const [[user]] = await pool.execute(
			"SELECT id, email, reset_token, reset_token_expires, status FROM users WHERE email = ?",
			[email],
		);

		if (!user) {
			throw new AppError("Không tìm thấy tài khoản hợp lệ!", 404);
		}

		if (user.status === 0) {
			throw new AppError("Tài khoản của bạn đã bị khóa!", 403);
		}

		if (!user.reset_token || !user.reset_token_expires) {
			throw new AppError(
				"Yêu cầu đặt lại mật khẩu không hợp lệ hoặc đã hết hạn!",
				400,
			);
		}

		const now = new Date();
		const expires = new Date(user.reset_token_expires);

		if (now > expires) {
			throw new AppError(
				"Mã OTP đã hết hạn! Vui lòng gửi lại yêu cầu mới.",
				400,
			);
		}

		if (user.reset_token !== otp.trim()) {
			throw new AppError("Mã xác thực OTP không chính xác!", 400);
		}

		const hashedPassword = await bcrypt.hash(password, 10);

		await pool.execute(
			"UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?",
			[hashedPassword, user.id],
		);

		return true;
	}
}

export default new AuthService();
