import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

class StaffService {
	async login({ email, password }) {
		const [[staff]] = await pool.execute(
			`
				SELECT s.id, s.role_id, s.full_name, s.email, s.password, s.status, r.name AS role_name
        FROM staffs s
        JOIN roles r ON s.role_id = r.id
        WHERE s.email = ?
			`,
			[email],
		);

		if (!staff) {
			throw new AppError("Email hoặc mật khẩu không chính xác!", 401);
		}

		if (staff.status === 0) {
			throw new AppError(
				"Tài khoản của bạn đã bị khóa! Vui lòng liên hệ quản trị viên!",
				403,
			);
		}

		const isPasswordMatch = await bcrypt.compare(password, staff.password);
		if (!isPasswordMatch) {
			throw new AppError("Email hoặc mật khẩu không chính xác!", 401);
		}

		const token = jwt.sign(
			{
				staffId: staff.id,
				email: staff.email,
				role: staff.role_name,
			},
			env.jwt.secret,
			{
				expiresIn: env.jwt.expiresIn,
			},
		);

		return {
			token,
			staff: {
				id: staff.id,
				role_id: staff.role_id,
				role_name: staff.role_name,
				full_name: staff.full_name,
				email: staff.email,
			},
		};
	}

	async createStaff({
		role_id,
		full_name,
		email,
		password,
		phone = null,
		gender = null,
		date_of_birth = null,
		address = null,
		status = 1,
	}) {
		const [[role]] = await pool.execute(
			"SELECT id FROM roles WHERE id = ? AND status = 1",
			[role_id],
		);

		if (!role) {
			throw new AppError("Vai trò không tồn tại hoặc đã bị ẩn!", 404);
		}

		const [[staff]] = await pool.execute(
			"SELECT id FROM staffs WHERE email = ?",
			[email],
		);

		if (staff) {
			throw new AppError("Email này đã được sử dụng!", 409);
		}

		const hashedPassword = await bcrypt.hash(password, 10);

		const [result] = await pool.execute(
			`
				INSERT INTO staffs (role_id, full_name, email, password, phone, gender, date_of_birth, address, status)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
			`,
			[
				role_id,
				full_name,
				email,
				hashedPassword,
				phone,
				gender,
				date_of_birth,
				address,
				status,
			],
		);

		return {
			id: result.insertId,
			role_id,
			full_name,
			email,
			phone,
			gender,
			date_of_birth,
			address,
			status,
		};
	}

	async updateStaff(
		id,
		{ role_id, full_name, phone, gender, date_of_birth, address, status },
	) {
		const [[staff]] = await pool.execute("SELECT * FROM staffs WHERE id = ?", [
			id,
		]);

		if (!staff) {
			throw new AppError("Không tìm thấy nhân viên!", 404);
		}

		if (role_id && role_id !== staff.role_id) {
			const [[role]] = await pool.execute(
				"SELECT id FROM roles WHERE id = ? AND status = 1",
				[role_id],
			);

			if (!role) {
				throw new AppError("Vai trò không tồn tại hoặc đã bị ẩn!", 404);
			}
		}

		const updatedRoleId = role_id ?? staff.role_id;
		const updatedFullName = full_name ?? staff.full_name;
		const updatedPhone = phone ?? staff.phone;
		const updatedGender = gender ?? staff.gender;
		const updatedDob = date_of_birth ?? staff.date_of_birth;
		const updatedAddress = address ?? staff.address;
		const updatedStatus = status ?? staff.status;

		await pool.execute(
			`
				UPDATE staffs
				SET role_id = ?, full_name = ?, phone = ?, gender = ?, date_of_birth = ?, address = ?, status = ?
				WHERE id = ?
			`,
			[
				updatedRoleId,
				updatedFullName,
				updatedPhone,
				updatedGender,
				updatedDob,
				updatedAddress,
				updatedStatus,
				id,
			],
		);

		return {
			id,
			role_id: updatedRoleId,
			full_name: updatedFullName,
			phone: updatedPhone,
			gender: updatedGender,
			date_of_birth: updatedDob,
			address: updatedAddress,
			status: updatedStatus,
		};
	}

	async deleteStaff(id) {
		const [[staff]] = await pool.execute("SELECT * FROM staffs WHERE id = ?", [
			id,
		]);

		if (!staff) {
			throw new AppError("Không tìm thấy nhân viên!", 404);
		}

		await pool.execute("UPDATE staffs SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllStaffs() {
		const [staffs] = await pool.execute(
			`
				SELECT s.id, s.role_id, r.name AS role_name, s.full_name, s.email, s.phone, s.gender, s.date_of_birth, s.address, s.status, s.created_at
        FROM staffs s
        JOIN roles r ON s.role_id = r.id
        ORDER BY s.id ASC
			`,
		);

		return staffs;
	}

	async getStaffById(id) {
		const [[staff]] = await pool.execute(
			`
				SELECT s.id, s.role_id, r.name AS role_name, s.full_name, s.email, s.phone, s.gender, s.date_of_birth, s.address, s.status, s.created_at
        FROM staffs s
        JOIN roles r ON s.role_id = r.id
        WHERE s.id = ?
			`,
			[id],
		);

		if (!staff) {
			throw new AppError("Không tìm thấy nhân viên!", 404);
		}

		return staff;
	}
}

export default new StaffService();
