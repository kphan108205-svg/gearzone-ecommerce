import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class AddressService {
	async createAddress(
		userId,
		{ recipient_name, phone, address_detail, is_default = 0 },
	) {
		const [[{ total }]] = await pool.execute(
			"SELECT COUNT(*) as total FROM user_addresses WHERE user_id = ?",
			[userId],
		);

		is_default = total === 0 ? 1 : is_default;

		const [result] = await pool.execute(
			`
				INSERT INTO user_addresses 
				(user_id, recipient_name, phone, address_detail, is_default) 
				VALUES (?, ?, ?, ?, ?)
			`,
			[userId, recipient_name, phone, address_detail, is_default],
		);

		return {
			id: result.insertId,
			user_id: userId,
			recipient_name,
			phone,
			address_detail,
			is_default,
		};
	}

	async updateAddress(id, userId, { recipient_name, phone, address_detail }) {
		const [[address]] = await pool.execute(
			`
				SELECT id, user_id, recipient_name, phone, address_detail, is_default 
				FROM user_addresses WHERE id = ?
			`,
			[id],
		);

		if (!address) {
			throw new AppError("Không tìm thấy địa chỉ!", 404);
		}

		if (address.user_id !== userId) {
			throw new AppError("Bạn không thể sửa địa chỉ này!", 403);
		}

		const updatedName = recipient_name ?? address.recipient_name;
		const updatedPhone = phone ?? address.phone;
		const updatedDetail = address_detail ?? address.address_detail;

		await pool.execute(
			"UPDATE user_addresses SET recipient_name = ?, phone = ?, address_detail = ? WHERE id = ?",
			[updatedName, updatedPhone, updatedDetail, id],
		);

		return {
			id: Number(id),
			recipient_name: updatedName,
			phone: updatedPhone,
			address_detail: updatedDetail,
			is_default: address.is_default,
		};
	}

	async setDefaultAddress(id, userId) {
		const [[address]] = await pool.execute(
			`
				SELECT id, user_id, recipient_name, phone, address_detail, is_default 
				FROM user_addresses WHERE id = ?
			`,
			[id],
		);

		if (!address) {
			throw new AppError("Không tìm thấy địa chỉ!", 404);
		}

		if (address.user_id !== userId) {
			throw new AppError("Bạn không thể sửa địa chỉ này!", 403);
		}

		if (address.is_default === 1) {
			return address;
		}

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			await connection.execute(
				"UPDATE user_addresses SET is_default = 0 WHERE user_id = ?",
				[userId],
			);

			await connection.execute(
				"UPDATE user_addresses SET is_default = 1 WHERE id = ?",
				[id],
			);

			await connection.commit();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}

		return {
			id: Number(id),
			is_default: 1,
		};
	}

	async deleteAddress(id, userId) {
		const [[address]] = await pool.execute(
			`
				SELECT id, user_id, recipient_name, phone, address_detail, is_default 
				FROM user_addresses WHERE id = ?
			`,
			[id],
		);

		if (!address) {
			throw new AppError("Không tìm thấy địa chỉ!", 404);
		}

		if (address.user_id !== userId) {
			throw new AppError("Bạn không thể sửa địa chỉ này!", 403);
		}

		await pool.execute("DELETE FROM user_addresses WHERE id = ?", [id]);

		if (address.is_default === 1) {
			const [[nextAddress]] = await pool.execute(
				"SELECT id FROM user_addresses WHERE user_id = ? ORDER BY id ASC LIMIT 1",
				[userId],
			);

			if (nextAddress) {
				await pool.execute(
					"UPDATE user_addresses SET is_default = 1 WHERE id = ?",
					[nextAddress.id],
				);
			}
		}

		return true;
	}

	async getAddresses(userId) {
		const [rows] = await pool.execute(
			`
				SELECT id, recipient_name, phone, address_detail, is_default, created_at
				FROM user_addresses
				WHERE user_id = ?
				ORDER BY is_default DESC, id ASC
			`,
			[userId],
		);

		return rows;
	}
}

export default new AddressService();
