import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

class UserService {
	async updateUser(id, { name, phone, gender, birthday, status }) {
		const [[user]] = await pool.execute("SELECT * FROM users WHERE id = ?", [
			id,
		]);

		if (!user) {
			throw new AppError("Không tìm thấy khách hàng!", 404);
		}

		const updatedName = name !== undefined ? name.trim() : user.name;
		const updatedPhone =
			phone !== undefined
				? phone && phone.trim()
					? phone.trim()
					: null
				: user.phone;
		const updatedGender = gender !== undefined ? gender || null : user.gender;
		const updatedBirthday =
			birthday !== undefined ? birthday || null : user.birthday;
		const updatedStatus = status !== undefined ? Number(status) : user.status;

		await pool.execute(
			`
				UPDATE users
				SET name = ?, phone = ?, gender = ?, birthday = ?, status = ?
				WHERE id = ?
			`,
			[
				updatedName,
				updatedPhone,
				updatedGender,
				updatedBirthday,
				updatedStatus,
				id,
			],
		);

		return {
			id,
			name: updatedName,
			phone: updatedPhone,
			gender: updatedGender,
			birthday: updatedBirthday,
			status: updatedStatus,
		};
	}

	async toggleUserStatus(id, status) {
		const [[user]] = await pool.execute(
			"SELECT id, name, status FROM users WHERE id = ?",
			[id],
		);

		if (!user) {
			throw new AppError("Không tìm thấy khách hàng!", 404);
		}

		const newStatus = Number(status);
		await pool.execute("UPDATE users SET status = ? WHERE id = ?", [
			newStatus,
			id,
		]);

		return {
			id,
			status: newStatus,
		};
	}

	async getAllUsers({ search, status, provider } = {}) {
		let query = `
			SELECT 
				u.id, 
				u.name, 
				u.email, 
				u.phone, 
				u.gender, 
				u.birthday, 
				u.provider, 
				u.status, 
				u.created_at,
				COUNT(o.id) AS total_orders,
				COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
			FROM users u
			LEFT JOIN orders o ON u.id = o.user_id
		`;

		const conditions = [];
		const params = [];

		if (search && search.trim()) {
			conditions.push("(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)");
			const searchTerm = `%${search.trim()}%`;
			params.push(searchTerm, searchTerm, searchTerm);
		}

		if (
			status !== undefined &&
			status !== null &&
			status !== "all" &&
			status !== ""
		) {
			conditions.push("u.status = ?");
			params.push(Number(status));
		}

		if (provider && provider !== "all" && provider.trim() !== "") {
			conditions.push("u.provider = ?");
			params.push(provider.trim());
		}

		if (conditions.length > 0) {
			query += " WHERE " + conditions.join(" AND ");
		}

		query += " GROUP BY u.id ORDER BY u.id DESC";

		const [users] = await pool.execute(query, params);
		return users;
	}

	async getUserById(id) {
		const [[user]] = await pool.execute(
			`
				SELECT 
					u.id, 
					u.name, 
					u.email, 
					u.phone, 
					u.gender, 
					u.birthday, 
					u.provider, 
					u.status, 
					u.created_at,
					u.updated_at
				FROM users u
				WHERE u.id = ?
			`,
			[id],
		);

		if (!user) {
			throw new AppError("Không tìm thấy khách hàng!", 404);
		}

		const [addresses] = await pool.execute(
			`
				SELECT id, recipient_name, phone, address_detail, is_default, created_at
				FROM user_addresses
				WHERE user_id = ?
				ORDER BY is_default DESC, id DESC
			`,
			[id],
		);

		const [[orderStats]] = await pool.execute(
			`
				SELECT 
					COUNT(id) AS total_orders,
					COUNT(CASE WHEN status = 'delivered' THEN 1 END) AS delivered_orders,
					COUNT(CASE WHEN status = 'cancelled' THEN 1 END) AS cancelled_orders,
					COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_spent
				FROM orders
				WHERE user_id = ?
			`,
			[id],
		);

		const [recentOrders] = await pool.execute(
			`
				SELECT id, total_amount, discount_amount, shipping_fee, shipping_address, status, order_date
				FROM orders
				WHERE user_id = ?
				ORDER BY id DESC
				LIMIT 10
			`,
			[id],
		);

		return {
			...user,
			addresses,
			stats: {
				total_orders: Number(orderStats?.total_orders || 0),
				delivered_orders: Number(orderStats?.delivered_orders || 0),
				cancelled_orders: Number(orderStats?.cancelled_orders || 0),
				total_spent: Number(orderStats?.total_spent || 0),
			},
			recent_orders: recentOrders,
		};
	}
}

export default new UserService();
