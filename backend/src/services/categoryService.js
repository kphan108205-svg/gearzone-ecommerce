import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import { slugify } from "../utils/slugify.js";

class CategoryService {
	async createCategory({ name, status = 1 }) {
		const slug = slugify(name);

		const [rows] = await pool.execute(
			"SELECT id FROM categories WHERE slug = ?",
			[slug],
		);

		if (rows.length > 0) {
			throw new AppError("Danh mục này đã tồn tại!", 409);
		}

		const [result] = await pool.execute(
			"INSERT INTO categories (name, slug, status) VALUES (?, ?, ?)",
			[name, slug, status],
		);

		return {
			id: result.insertId,
			name,
			slug,
			status,
		};
	}

	async updateCategory(id, { name, status }) {
		const [existingCategories] = await pool.execute(
			"SELECT id, name, slug, status FROM categories WHERE id = ?",
			[id],
		);

		if (existingCategories.length === 0) {
			throw new AppError("Không tìm thấy danh mục!", 404);
		}

		const existingCategory = existingCategories[0];

		let updatedName = existingCategory.name;
		let updatedSlug = existingCategory.slug;

		if (name && name != existingCategory.name) {
			updatedName = name;
			updatedSlug = slugify(name);

			const [duplicateCategories] = await pool.execute(
				"SELECT id FROM categories WHERE slug = ? AND id != ?",
				[updatedSlug, id],
			);

			if (duplicateCategories.length > 0) {
				throw new AppError("Tên danh mục này đã tồn tại!", 409);
			}
		}

		const updatedStatus =
			status !== undefined ? status : existingCategory.status;

		await pool.execute(
			"UPDATE categories SET name = ?, slug = ?, status = ? WHERE id = ?",
			[updatedName, updatedSlug, updatedStatus, id],
		);

		return {
			id: id,
			name: updatedName,
			slug: updatedSlug,
			status: updatedStatus,
		};
	}

	async deleteCategory(id) {
		const [rows] = await pool.execute(
			"SELECT id FROM categories WHERE id = ?",
			[id],
		);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy danh mục!", 404);
		}

		await pool.execute("UPDATE categories SET status = 0 WHERE id = ?", [id]);

		return true;
	}

	async getAllCategories() {
		const [rows] = await pool.execute(
			"SELECT id, name, slug, status, created_at FROM categories WHERE status = 1 ORDER BY id ASC",
		);

		return rows;
	}

	async getCategoryBySlug(slug) {
		const [rows] = await pool.execute(
			"SELECT id, name, slug, status, created_at FROM categories WHERE slug = ? AND status = 1",
			[slug],
		);

		if (rows.length === 0) {
			throw new AppError("Không tìm thấy danh mục!", 404);
		}
		return rows[0];
	}
}

export default new CategoryService();
