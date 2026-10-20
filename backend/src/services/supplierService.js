import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class SupplierService {
	async createSupplier({
		name,
		email = null,
		phone = null,
		address = null,
		status = 1,
	}) {
		const [[supplier]] = await pool.execute(
			"SELECT id FROM suppliers WHERE name = ?",
			[name],
		);

		if (supplier) {
			throw new AppError("Nhà cung cấp này đã tồn tại!", 409);
		}

		const [result] = await pool.execute(
			"INSERT INTO suppliers (name, email, phone, address, status) VALUES (?, ?, ?, ?, ?)",
			[name, email, phone, address, status],
		);

		return {
			id: result.insertId,
			name,
			email,
			phone,
			address,
			status,
		};
	}

	async updateSupplier(id, { name, email, phone, address, status }) {
		const [[supplier]] = await pool.execute(
			"SELECT * FROM suppliers WHERE id = ?",
			[id],
		);

		if (!supplier) {
			throw new AppError("Không tìm thấy nhà cung cấp!", 404);
		}

		let updatedName = supplier.name;

		if (name && name !== supplier.name) {
			updatedName = name;

			const [[duplicate]] = await pool.execute(
				"SELECT id FROM suppliers WHERE name = ? AND id != ?",
				[updatedName, id],
			);

			if (duplicate) {
				throw new AppError("Tên nhà cung cấp này đã tồn tại!", 409);
			}
		}

		const updatedEmail = email !== undefined ? email : supplier.email;
		const updatedPhone = phone !== undefined ? phone : supplier.phone;
		const updatedAddress = address !== undefined ? address : supplier.address;
		const updatedStatus = status !== undefined ? Number(status) : supplier.status;

		await pool.execute(
			`
				UPDATE suppliers
				SET name = ?, email = ?, phone = ?, address = ?, status = ?
				WHERE id = ?
			`,
			[
				updatedName,
				updatedEmail,
				updatedPhone,
				updatedAddress,
				updatedStatus,
				id,
			],
		);

		return {
			id,
			name: updatedName,
			email: updatedEmail,
			phone: updatedPhone,
			address: updatedAddress,
			status: updatedStatus,
		};
	}

	async deleteSupplier(id) {
		const [[supplier]] = await pool.execute(
			"SELECT id FROM suppliers WHERE id = ?",
			[id],
		);

		if (!supplier) {
			throw new AppError("Không tìm thấy nhà cung cấp!", 404);
		}

		await pool.execute("UPDATE suppliers SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllSuppliers() {
		const [suppliers] = await pool.execute(
			`
				SELECT id, name, email, phone, address, status, created_at
				FROM suppliers
				ORDER BY id ASC
			`,
		);

		return suppliers;
	}

	async getSupplierById(id) {
		const [[supplier]] = await pool.execute(
			`
				SELECT id, name, email, phone, address, status, created_at
				FROM suppliers
				WHERE id = ?
			`,
			[id],
		);

		if (!supplier) {
			throw new AppError("Không tìm thấy nhà cung cấp!", 404);
		}

		return supplier;
	}
}

export default new SupplierService();
